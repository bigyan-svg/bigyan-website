import { createHmac, randomBytes, randomInt } from "node:crypto";
import { safeEqual } from "./admin-credentials.ts";
import { hashAdminPassword } from "./admin-password-core.ts";

export const RECOVERY_CODE_TTL_MS = 10 * 60 * 1000;
export const RECOVERY_RESET_TTL_MS = 10 * 60 * 1000;
export const RECOVERY_MAX_CODE_ATTEMPTS = 5;
export const RECOVERY_MAX_REQUESTS_PER_HOUR = 5;
export const RECOVERY_RESEND_COOLDOWN_MS = 60 * 1000;
export const RECOVERY_REQUEST_WINDOW_MS = 60 * 60 * 1000;

export interface AdminRecoveryStore {
  issueCode(
    email: string,
    codeHash: string,
    now: Date
  ): Promise<
    | { issued: true }
    | { issued: false; retryAfterSeconds: number }
    | { issued: false; collision: true }
  >;
  clearIssuedCode(email: string, codeHash: string): Promise<void>;
  consumeCode(
    email: string,
    codeHash: string,
    resetTokenHash: string,
    now: Date
  ): Promise<boolean>;
  hasValidResetToken(email: string, resetTokenHash: string, now: Date): Promise<boolean>;
  completePasswordReset(
    email: string,
    resetTokenHash: string,
    passwordHash: string,
    now: Date
  ): Promise<boolean>;
}

export class AdminRecoveryConfigurationError extends Error {
  readonly code = "ADMIN_RECOVERY_CONFIGURATION";

  constructor(message: string) {
    super(message);
    this.name = "AdminRecoveryConfigurationError";
  }
}

export class AdminRecoveryDeliveryError extends Error {
  readonly code = "ADMIN_RECOVERY_DELIVERY";

  constructor(message: string) {
    super(message);
    this.name = "AdminRecoveryDeliveryError";
  }
}

function getRecoveryIdentity(): { email: string; secret: string } {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !secret) {
    throw new AdminRecoveryConfigurationError("Password recovery is not configured.");
  }
  return { email, secret };
}

function hashRecoveryValue(
  purpose: "otp" | "reset",
  email: string,
  value: string,
  secret: string
): string {
  return createHmac("sha256", secret)
    .update(`admin-password-recovery:${purpose}:${email}:${value}`)
    .digest("hex");
}

export async function requestAdminRecoveryCode(
  store: AdminRecoveryStore,
  sendEmail: (code: string, expiresAt: Date) => Promise<void>,
  now = Date.now(),
  generateCode = () => randomInt(0, 1_000_000).toString().padStart(6, "0")
): Promise<{ sent: true } | { sent: false; retryAfterSeconds: number }> {
  const { email, secret } = getRecoveryIdentity();
  let code = "";
  let codeHash = "";
  let issued = false;
  for (let attempt = 0; attempt < 16; attempt += 1) {
    code = generateCode();
    if (!/^\d{6}$/.test(code)) {
      throw new Error("Recovery code generator returned an invalid code.");
    }

    codeHash = hashRecoveryValue("otp", email, code, secret);
    const result = await store.issueCode(email, codeHash, new Date(now));
    if (result.issued) {
      issued = true;
      break;
    }
    if (!("collision" in result)) {
      return { sent: false, retryAfterSeconds: result.retryAfterSeconds };
    }
  }
  if (!issued) {
    throw new Error("A unique recovery code could not be generated.");
  }

  const expiresAt = new Date(now + RECOVERY_CODE_TTL_MS);
  try {
    await sendEmail(code, expiresAt);
  } catch {
    await store.clearIssuedCode(email, codeHash);
    throw new AdminRecoveryDeliveryError("The recovery email could not be delivered.");
  }

  return { sent: true };
}

export async function verifyAdminRecoveryCode(
  store: AdminRecoveryStore,
  code: string,
  now = Date.now()
): Promise<string | null> {
  if (!/^\d{6}$/.test(code)) return null;

  const { email, secret } = getRecoveryIdentity();
  const resetToken = randomBytes(32).toString("base64url");
  const codeHash = hashRecoveryValue("otp", email, code, secret);
  const resetTokenHash = hashRecoveryValue("reset", email, resetToken, secret);
  const consumed = await store.consumeCode(
    email,
    codeHash,
    resetTokenHash,
    new Date(now)
  );

  return consumed ? resetToken : null;
}

export async function completeAdminPasswordRecovery(
  store: AdminRecoveryStore,
  resetToken: string,
  newPassword: string,
  now = Date.now()
): Promise<boolean> {
  if (!/^[A-Za-z0-9_-]{43}$/.test(resetToken)) return false;

  const { email, secret } = getRecoveryIdentity();
  const resetTokenHash = hashRecoveryValue("reset", email, resetToken, secret);
  const at = new Date(now);
  if (!(await store.hasValidResetToken(email, resetTokenHash, at))) {
    return false;
  }

  const passwordHash = await hashAdminPassword(newPassword);
  return store.completePasswordReset(email, resetTokenHash, passwordHash, at);
}

export function recoveryHashMatches(storedHash: string, candidateHash: string): boolean {
  return safeEqual(storedHash, candidateHash);
}

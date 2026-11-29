import crypto from "node:crypto";

export const ADMIN_COOKIE_NAME = "portfolio_admin_session";
export const ADMIN_SESSION_INACTIVITY_MS = 1000 * 60 * 15;

function getSessionSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) {
    throw new Error("ADMIN_SESSION_SECRET is missing in .env");
  }
  return secret;
}

export function safeEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a).digest();
  const hashB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function verifyAdminCredentials(email: string, password: string): boolean {
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) {
    return false;
  }

  return (
    safeEqual(email.trim().toLowerCase(), adminEmail.trim().toLowerCase()) &&
    safeEqual(password, adminPassword)
  );
}

export function createSessionToken(
  email: string,
  sessionVersion = 0,
  lastActivity = Date.now()
): string {
  const payload = Buffer.from(
    JSON.stringify({
      email,
      exp: lastActivity + ADMIN_SESSION_INACTIVITY_MS,
      lastActivity,
      sessionVersion,
    })
  ).toString("base64url");

  const signature = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");

  return `${payload}.${signature}`;
}

export function verifySessionToken(
  token: string | undefined
): { email: string; sessionVersion: number } | null {
  if (!token) return null;

  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [payload, signature] = parts;
  const expectedSignature = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");

  if (!safeEqual(signature, expectedSignature)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as {
      email?: string;
      exp?: number;
      lastActivity?: number;
      sessionVersion?: number;
    };

    if (
      !decoded.email
      || !decoded.exp
      || !Number.isSafeInteger(decoded.lastActivity)
      || decoded.lastActivity! > Date.now()
      || Date.now() - decoded.lastActivity! > ADMIN_SESSION_INACTIVITY_MS
      || Date.now() > decoded.exp
    ) {
      return null;
    }

    const sessionVersion = decoded.sessionVersion ?? 0;
    if (!Number.isSafeInteger(sessionVersion) || sessionVersion < 0) {
      return null;
    }

    return {
      email: decoded.email,
      sessionVersion,
    };
  } catch {
    return null;
  }
}

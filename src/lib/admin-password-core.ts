import bcrypt from "bcryptjs";
import { safeEqual, verifyAdminCredentials } from "./admin-credentials.ts";

export interface AdminCredentialStore {
  findCredential(email: string): Promise<{ passwordHash: string; sessionVersion: number } | null>;
  savePasswordHash(email: string, passwordHash: string): Promise<void>;
}

export function hashAdminPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function getAdminLoginSessionVersion(
  email: string,
  password: string,
  store: AdminCredentialStore
): Promise<number | null> {
  const configuredEmail = process.env.ADMIN_EMAIL;
  if (!configuredEmail || !safeEqual(normalizeEmail(email), normalizeEmail(configuredEmail))) {
    return null;
  }

  const normalizedEmail = normalizeEmail(configuredEmail);
  const credential = await store.findCredential(normalizedEmail);
  if (credential) {
    return (await bcrypt.compare(password, credential.passwordHash))
      ? credential.sessionVersion
      : null;
  }

  return verifyAdminCredentials(normalizedEmail, password) ? 0 : null;
}

export async function verifyAdminLoginCredentials(
  email: string,
  password: string,
  store: AdminCredentialStore
): Promise<boolean> {
  return (await getAdminLoginSessionVersion(email, password, store)) !== null;
}

export async function changeAdminPassword(
  currentPassword: string,
  newPassword: string,
  store: AdminCredentialStore
): Promise<boolean> {
  const configuredEmail = process.env.ADMIN_EMAIL;
  if (!configuredEmail) return false;

  const email = normalizeEmail(configuredEmail);
  if (!(await verifyAdminLoginCredentials(email, currentPassword, store))) {
    return false;
  }

  const passwordHash = await hashAdminPassword(newPassword);
  await store.savePasswordHash(email, passwordHash);
  return true;
}

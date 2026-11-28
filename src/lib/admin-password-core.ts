import bcrypt from "bcryptjs";
import { safeEqual, verifyAdminCredentials } from "./admin-credentials.ts";

export interface AdminCredentialStore {
  findPasswordHash(email: string): Promise<string | null>;
  savePasswordHash(email: string, passwordHash: string): Promise<void>;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function verifyAdminLoginCredentials(
  email: string,
  password: string,
  store: AdminCredentialStore
): Promise<boolean> {
  const configuredEmail = process.env.ADMIN_EMAIL;
  if (!configuredEmail || !safeEqual(normalizeEmail(email), normalizeEmail(configuredEmail))) {
    return false;
  }

  const normalizedEmail = normalizeEmail(configuredEmail);
  const passwordHash = await store.findPasswordHash(normalizedEmail);
  if (passwordHash) {
    return bcrypt.compare(password, passwordHash);
  }

  return verifyAdminCredentials(normalizedEmail, password);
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

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await store.savePasswordHash(email, passwordHash);
  return true;
}

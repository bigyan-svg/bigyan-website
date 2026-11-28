import { db } from "@/prisma/db";
import {
  changeAdminPassword as changeAdminPasswordWithStore,
  verifyAdminLoginCredentials as verifyWithStore,
  type AdminCredentialStore,
} from "./admin-password-core";

const credentialStore: AdminCredentialStore = {
  async findPasswordHash(email) {
    const credential = await db.orm.public.AdminCredential
      .select("passwordHash")
      .where({ email })
      .first();
    return credential?.passwordHash ?? null;
  },
  async savePasswordHash(email, passwordHash) {
    await db.orm.public.AdminCredential.select("email").upsert({
      create: { email, passwordHash },
      update: { passwordHash },
    });
  },
};

export function verifyAdminLoginCredentials(
  email: string,
  password: string
): Promise<boolean> {
  return verifyWithStore(email, password, credentialStore);
}

export function changeConfiguredAdminPassword(
  currentPassword: string,
  newPassword: string
): Promise<boolean> {
  return changeAdminPasswordWithStore(currentPassword, newPassword, credentialStore);
}

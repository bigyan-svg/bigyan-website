import { db } from "@/prisma/db";
import {
  changeAdminPassword as changeAdminPasswordWithStore,
  getAdminLoginSessionVersion as sessionVersionWithStore,
  verifyAdminLoginCredentials as verifyWithStore,
  type AdminCredentialStore,
} from "./admin-password-core";

const credentialStore: AdminCredentialStore = {
  async findCredential(email) {
    const credential = await db.orm.public.AdminCredential
      .select("passwordHash", "sessionVersion")
      .where({ email })
      .first();
    return credential;
  },
  async savePasswordHash(email, passwordHash) {
    await db.transaction(async (transaction) => {
      const credential = await transaction.orm.public.AdminCredential
        .select("sessionVersion")
        .where({ email })
        .forUpdate()
        .first();

      if (credential) {
        await transaction.orm.public.AdminCredential.where({ email }).update({
          passwordHash,
          sessionVersion: credential.sessionVersion + 1,
        });
        return;
      }

      await transaction.orm.public.AdminCredential.create({
        email,
        passwordHash,
        sessionVersion: 1,
      });
    });
  },
};

export function verifyAdminLoginCredentials(
  email: string,
  password: string
): Promise<boolean> {
  return verifyWithStore(email, password, credentialStore);
}

export function getAdminLoginSessionVersion(
  email: string,
  password: string
): Promise<number | null> {
  return sessionVersionWithStore(email, password, credentialStore);
}

export function changeConfiguredAdminPassword(
  currentPassword: string,
  newPassword: string
): Promise<boolean> {
  return changeAdminPasswordWithStore(currentPassword, newPassword, credentialStore);
}

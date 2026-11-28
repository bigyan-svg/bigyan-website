import { db } from "@/prisma/db";
import {
  RECOVERY_CODE_TTL_MS,
  RECOVERY_MAX_CODE_ATTEMPTS,
  RECOVERY_MAX_REQUESTS_PER_HOUR,
  RECOVERY_REQUEST_WINDOW_MS,
  RECOVERY_RESEND_COOLDOWN_MS,
  RECOVERY_RESET_TTL_MS,
  recoveryHashMatches,
  type AdminRecoveryStore,
} from "./admin-recovery-core";

export const adminRecoveryStore: AdminRecoveryStore = {
  async issueCode(email, codeHash, now) {
    return db.transaction(async (transaction) => {
      await transaction.orm.public.AdminRecovery.select("email").upsert({
        create: { email },
        update: { email },
      });

      const current = await transaction.orm.public.AdminRecovery
        .select(
          "requestCount",
          "requestWindowStartedAt",
          "lastRequestedAt"
        )
        .where({ email })
        .forUpdate()
        .first();
      if (!current) throw new Error("Admin recovery state could not be loaded.");

      let requestCount = current.requestCount;
      let requestWindowStartedAt = current.requestWindowStartedAt;
      if (now.getTime() - requestWindowStartedAt.getTime() >= RECOVERY_REQUEST_WINDOW_MS) {
        requestCount = 0;
        requestWindowStartedAt = now;
      }

      const cooldownUntil = current.lastRequestedAt
        ? current.lastRequestedAt.getTime() + RECOVERY_RESEND_COOLDOWN_MS
        : 0;
      const windowEndsAt = requestWindowStartedAt.getTime() + RECOVERY_REQUEST_WINDOW_MS;
      if (requestCount >= RECOVERY_MAX_REQUESTS_PER_HOUR || now.getTime() < cooldownUntil) {
        const retryAt =
          requestCount >= RECOVERY_MAX_REQUESTS_PER_HOUR
            ? windowEndsAt
            : cooldownUntil;
        return {
          issued: false as const,
          retryAfterSeconds: Math.max(1, Math.ceil((retryAt - now.getTime()) / 1000)),
        };
      }
      const currentCode = await transaction.orm.public.AdminRecovery
        .select("otpHash")
        .where({ email })
        .forUpdate()
        .first();
      if (currentCode?.otpHash === codeHash) {
        return { issued: false as const, collision: true as const };
      }

      await transaction.orm.public.AdminRecovery.where({ email }).update({
        otpHash: codeHash,
        otpExpiresAt: new Date(now.getTime() + RECOVERY_CODE_TTL_MS),
        otpAttempts: 0,
        requestCount: requestCount + 1,
        requestWindowStartedAt,
        lastRequestedAt: now,
        resetTokenHash: null,
        resetExpiresAt: null,
      });

      return { issued: true as const };
    });
  },

  async clearIssuedCode(email, codeHash) {
    await db.transaction(async (transaction) => {
      const current = await transaction.orm.public.AdminRecovery
        .select("otpHash")
        .where({ email })
        .forUpdate()
        .first();
      if (current?.otpHash !== codeHash) return;

      await transaction.orm.public.AdminRecovery.where({ email }).update({
        otpHash: null,
        otpExpiresAt: null,
        otpAttempts: 0,
      });
    });
  },

  async consumeCode(email, codeHash, resetTokenHash, now) {
    return db.transaction(async (transaction) => {
      const current = await transaction.orm.public.AdminRecovery
        .select("otpHash", "otpExpiresAt", "otpAttempts")
        .where({ email })
        .forUpdate()
        .first();
      if (!current) return false;

      if (
        !current.otpHash ||
        !current.otpExpiresAt ||
        current.otpExpiresAt.getTime() <= now.getTime() ||
        current.otpAttempts >= RECOVERY_MAX_CODE_ATTEMPTS
      ) {
        if (current.otpHash) {
          await transaction.orm.public.AdminRecovery.where({ email }).update({
            otpHash: null,
            otpExpiresAt: null,
            otpAttempts: 0,
          });
        }
        return false;
      }

      if (!recoveryHashMatches(current.otpHash, codeHash)) {
        const nextAttempts = current.otpAttempts + 1;
        await transaction.orm.public.AdminRecovery.where({ email }).update(
          nextAttempts >= RECOVERY_MAX_CODE_ATTEMPTS
            ? { otpHash: null, otpExpiresAt: null, otpAttempts: nextAttempts }
            : { otpAttempts: nextAttempts }
        );
        return false;
      }

      await transaction.orm.public.AdminRecovery.where({ email }).update({
        otpHash: null,
        otpExpiresAt: null,
        otpAttempts: 0,
        resetTokenHash,
        resetExpiresAt: new Date(now.getTime() + RECOVERY_RESET_TTL_MS),
      });
      return true;
    });
  },

  async hasValidResetToken(email, resetTokenHash, now) {
    const recovery = await db.orm.public.AdminRecovery
      .select("resetTokenHash", "resetExpiresAt")
      .where({ email })
      .first();
    return Boolean(
      recovery?.resetTokenHash &&
      recovery.resetExpiresAt &&
      recovery.resetExpiresAt.getTime() > now.getTime() &&
      recoveryHashMatches(recovery.resetTokenHash, resetTokenHash)
    );
  },

  async completePasswordReset(email, resetTokenHash, passwordHash, now) {
    return db.transaction(async (transaction) => {
      const recovery = await transaction.orm.public.AdminRecovery
        .select("resetTokenHash", "resetExpiresAt")
        .where({ email })
        .forUpdate()
        .first();
      if (
        !recovery?.resetTokenHash ||
        !recovery.resetExpiresAt ||
        recovery.resetExpiresAt.getTime() <= now.getTime() ||
        !recoveryHashMatches(recovery.resetTokenHash, resetTokenHash)
      ) {
        return false;
      }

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
      } else {
        await transaction.orm.public.AdminCredential.create({
          email,
          passwordHash,
          sessionVersion: 1,
        });
      }

      await transaction.orm.public.AdminRecovery.where({ email }).update({
        otpHash: null,
        otpExpiresAt: null,
        otpAttempts: 0,
        resetTokenHash: null,
        resetExpiresAt: null,
      });
      return true;
    });
  },
};

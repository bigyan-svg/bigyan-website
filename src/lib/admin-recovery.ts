import {
  AdminRecoveryConfigurationError,
  completeAdminPasswordRecovery,
  requestAdminRecoveryCode,
  verifyAdminRecoveryCode,
} from "./admin-recovery-core";
import {
  resolveAdminRecoveryEmailConfig,
  sendAdminRecoveryEmail,
} from "./contact-notification-core";
import { isValidRecoveryDatabaseUrl } from "./admin-recovery-diagnostics";
import { adminRecoveryStore } from "./admin-recovery-store";

export {
  AdminRecoveryConfigurationError,
  AdminRecoveryDeliveryError,
  RECOVERY_CODE_TTL_MS,
} from "./admin-recovery-core";

export async function requestAdminPasswordRecoveryCode(): Promise<
  { sent: true } | { sent: false; retryAfterSeconds: number }
> {
  if (!isValidRecoveryDatabaseUrl(process.env.DATABASE_URL)) {
    throw new AdminRecoveryConfigurationError(
      "Password recovery database is not configured."
    );
  }

  let emailConfig;
  try {
    emailConfig = resolveAdminRecoveryEmailConfig(process.env);
  } catch {
    throw new AdminRecoveryConfigurationError("Password recovery email is not configured.");
  }

  if (!process.env.ADMIN_EMAIL?.trim() || !process.env.ADMIN_SESSION_SECRET) {
    throw new AdminRecoveryConfigurationError("Password recovery is not configured.");
  }

  return requestAdminRecoveryCode(
    adminRecoveryStore,
    (code, expiresAt) => sendAdminRecoveryEmail(code, expiresAt, emailConfig)
  );
}

export function verifyAdminRecoveryCodeValue(code: string): Promise<string | null> {
  return verifyAdminRecoveryCode(adminRecoveryStore, code);
}

export function resetAdminPasswordWithRecovery(
  resetToken: string,
  newPassword: string
): Promise<boolean> {
  return completeAdminPasswordRecovery(adminRecoveryStore, resetToken, newPassword);
}

import { noStoreJson, readJsonBody, validateSameOriginRequest } from "@/lib/admin-api";
import { resetAdminPasswordWithRecovery } from "@/lib/admin-recovery";
import { passwordRecoveryResetSchema } from "@/lib/admin-password-policy";

const MAX_REQUEST_BYTES = 2048;

export async function POST(request: Request) {
  const originError = validateSameOriginRequest(request);
  if (originError) return originError;

  const body = await readJsonBody(request, MAX_REQUEST_BYTES);
  if (!body.ok) return body.response;

  const parsed = passwordRecoveryResetSchema.safeParse(body.value);
  if (!parsed.success) {
    return noStoreJson(
      {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "The password reset request is invalid.",
      },
      { status: 400 }
    );
  }

  try {
    const reset = await resetAdminPasswordWithRecovery(
      parsed.data.resetToken,
      parsed.data.newPassword
    );
    if (!reset) {
      return noStoreJson(
        { ok: false, error: "The reset authorization is invalid or expired." },
        { status: 400 }
      );
    }

    return noStoreJson(
      { ok: true, message: "Password reset successfully. Please sign in with your new password." },
      { status: 200 }
    );
  } catch {
    console.error("[admin/password-recovery/reset] Password reset failed.");
    return noStoreJson(
      { ok: false, error: "Password could not be reset. Please try again." },
      { status: 500 }
    );
  }
}

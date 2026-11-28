import { noStoreJson, readJsonBody, validateSameOriginRequest } from "@/lib/admin-api";
import { verifyAdminRecoveryCodeValue } from "@/lib/admin-recovery";
import { recoveryCodeSchema } from "@/lib/admin-recovery-policy";

const MAX_REQUEST_BYTES = 512;

export async function POST(request: Request) {
  const originError = validateSameOriginRequest(request);
  if (originError) return originError;

  const body = await readJsonBody(request, MAX_REQUEST_BYTES);
  if (!body.ok) return body.response;

  const parsed = recoveryCodeSchema.safeParse(body.value);
  if (!parsed.success) {
    return noStoreJson(
      { ok: false, error: parsed.error.issues[0]?.message ?? "The verification code is invalid." },
      { status: 400 }
    );
  }

  try {
    const resetToken = await verifyAdminRecoveryCodeValue(parsed.data.code);
    if (!resetToken) {
      return noStoreJson(
        { ok: false, error: "The verification code is invalid or expired." },
        { status: 400 }
      );
    }

    return noStoreJson({ ok: true, resetToken }, { status: 200 });
  } catch {
    console.error("[admin/password-recovery/verify] Code verification failed.");
    return noStoreJson(
      { ok: false, error: "The verification code could not be checked. Please try again." },
      { status: 500 }
    );
  }
}

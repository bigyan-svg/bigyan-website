import {
  AdminRecoveryConfigurationError,
  AdminRecoveryDeliveryError,
  requestAdminPasswordRecoveryCode,
} from "@/lib/admin-recovery";
import { noStoreJson, readJsonBody, validateSameOriginRequest } from "@/lib/admin-api";
import { recoveryRequestSchema } from "@/lib/admin-recovery-policy";
import { getSafeErrorDiagnostic } from "@/lib/admin-recovery-diagnostics";

const MAX_REQUEST_BYTES = 512;
const GENERIC_MESSAGE =
  "If recovery is available, a verification code will be sent to the configured admin recovery inbox.";

export async function POST(request: Request) {
  const originError = validateSameOriginRequest(request);
  if (originError) return originError;

  const body = await readJsonBody(request, MAX_REQUEST_BYTES);
  if (!body.ok) return body.response;

  const parsed = recoveryRequestSchema.safeParse(body.value);
  if (!parsed.success) {
    return noStoreJson(
      { ok: false, error: "The recovery request is invalid." },
      { status: 400 }
    );
  }

  try {
    const result = await requestAdminPasswordRecoveryCode();
    if (!result.sent) {
      return noStoreJson(
        { ok: false, error: "Too many recovery requests. Please wait before trying again." },
        {
          status: 429,
          headers: { "Retry-After": String(result.retryAfterSeconds) },
        }
      );
    }

    return noStoreJson({ ok: true, message: GENERIC_MESSAGE }, { status: 202 });
  } catch (error) {
    if (error instanceof AdminRecoveryConfigurationError) {
      console.error(
        "[admin/password-recovery/request] Recovery configuration failed.",
        getSafeErrorDiagnostic(error)
      );
      return noStoreJson(
        { ok: false, error: "Password recovery is not available right now." },
        { status: 503 }
      );
    }
    if (error instanceof AdminRecoveryDeliveryError) {
      console.error(
        "[admin/password-recovery/request] Email delivery failed.",
        getSafeErrorDiagnostic(error)
      );
      return noStoreJson(
        { ok: false, error: "The verification email could not be sent. Please try again later." },
        { status: 502 }
      );
    }

    console.error(
      "[admin/password-recovery/request] Recovery request failed.",
      getSafeErrorDiagnostic(error)
    );
    return noStoreJson(
      { ok: false, error: "Password recovery could not be started. Please try again." },
      { status: 500 }
    );
  }
}

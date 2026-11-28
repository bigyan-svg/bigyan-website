import { authorizeAdminRequest, noStoreJson, readJsonBody } from "@/lib/admin-api";
import { changeConfiguredAdminPassword } from "@/lib/admin-password";
import { passwordChangeSchema } from "@/lib/admin-password-policy";

const MAX_PASSWORD_CHANGE_BODY_BYTES = 2048;

export async function POST(request: Request) {
  const denied = await authorizeAdminRequest(request, true);
  if (denied) return denied;

  const body = await readJsonBody(request, MAX_PASSWORD_CHANGE_BODY_BYTES);
  if (!body.ok) return body.response;

  const parsed = passwordChangeSchema.safeParse(body.value);
  if (!parsed.success) {
    return noStoreJson(
      {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "The password change request is invalid.",
      },
      { status: 400 }
    );
  }

  try {
    const changed = await changeConfiguredAdminPassword(
      parsed.data.currentPassword,
      parsed.data.newPassword
    );
    if (!changed) {
      return noStoreJson(
        { ok: false, error: "Current password is incorrect." },
        { status: 400 }
      );
    }

    return noStoreJson({ ok: true, message: "Password changed successfully." });
  } catch {
    console.error("[admin/settings/password] Password update failed.");
    return noStoreJson(
      { ok: false, error: "Password could not be changed. Please try again." },
      { status: 500 }
    );
  }
}

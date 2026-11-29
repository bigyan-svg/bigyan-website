import { NextResponse } from "next/server";
import { getAdminSessionStatus, invalidateAdminSession } from "@/lib/auth";
import { isAllowedAdminLogoutOrigin } from "@/lib/admin-logout-origin";

function noStoreJson<T>(body: T, init?: ResponseInit): NextResponse<T> {
  const headers = new Headers(init?.headers);
  headers.set("Cache-Control", "no-store, max-age=0");

  return NextResponse.json(body, {
    ...init,
    headers,
  });
}

function isAllowedOrigin(request: Request): boolean {
  return isAllowedAdminLogoutOrigin(
    request.url,
    request.headers.get("origin"),
    request.headers.get("sec-fetch-site"),
    request.headers.get("host"),
    request.headers.get("x-forwarded-host"),
    request.headers.get("x-forwarded-proto")
  );
}

export async function POST(request: Request) {
  if (!isAllowedOrigin(request)) {
    return noStoreJson(
      { ok: false, error: "Invalid request origin." },
      { status: 403 }
    );
  }

  try {
    if (!(await getAdminSessionStatus())) {
      await invalidateAdminSession();
      return noStoreJson(
        { ok: false, error: "Authentication required." },
        { status: 401 }
      );
    }
    await invalidateAdminSession();
    return noStoreJson({ ok: true }, { status: 200 });
  } catch (error) {
    console.error("[admin/logout] Failed to clear session cookie:", error);
    return noStoreJson(
      { ok: false, error: "Failed to sign out. Please try again." },
      { status: 500 }
    );
  }
}
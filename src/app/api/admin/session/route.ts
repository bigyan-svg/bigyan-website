import { connection, NextResponse } from "next/server";
import { clearAdminSessionCookie, isAdminAuthenticated } from "@/lib/auth";

type AdminSessionResponse =
  | { ok: true; authenticated: boolean }
  | { ok: false; authenticated: false; error: string };

function noStoreJson(
  body: AdminSessionResponse,
  init?: ResponseInit
): NextResponse<AdminSessionResponse> {
  const headers = new Headers(init?.headers);
  headers.set("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
  headers.set("Pragma", "no-cache");
  headers.set("Vary", "Cookie");

  return NextResponse.json(body, {
    ...init,
    headers,
  });
}

export async function GET() {
  // Opt out of static prerendering safely under Next.js 16 cacheComponents.
  // Keep outside try/catch so internal Next.js bailout errors propagate normally.
  await connection();

  try {
    const authenticated = Boolean(
      await Promise.resolve(isAdminAuthenticated())
    );
    if (!authenticated) {
      await clearAdminSessionCookie();
    }

    return noStoreJson({ ok: true, authenticated }, { status: 200 });
  } catch (error) {
    console.error("[admin/session] Failed to verify admin session:", error);

    // Fail closed so clients always receive valid JSON and never assume auth succeeded.
    return noStoreJson(
      {
        ok: false,
        authenticated: false,
        error: "Unable to verify session status.",
      },
      { status: 500 }
    );
  }
}
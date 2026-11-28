import { NextResponse } from "next/server";
import { clearAdminSessionCookie } from "@/lib/auth";

function noStoreJson<T>(body: T, init?: ResponseInit): NextResponse<T> {
  const headers = new Headers(init?.headers);
  headers.set("Cache-Control", "no-store, max-age=0");

  return NextResponse.json(body, {
    ...init,
    headers,
  });
}

function isAllowedOrigin(request: Request): boolean {
  const secFetchSite = request.headers.get("sec-fetch-site");
  if (
    secFetchSite &&
    secFetchSite !== "same-origin" &&
    secFetchSite !== "same-site" &&
    secFetchSite !== "none"
  ) {
    return false;
  }

  const origin = request.headers.get("origin");
  if (!origin) {
    return true;
  }

  try {
    const originUrl = new URL(origin);
    const requestUrl = new URL(request.url);
    const allowedHosts = new Set<string>([requestUrl.host.toLowerCase()]);

    const hostHeader = request.headers.get("host")?.trim().toLowerCase();
    if (hostHeader) {
      allowedHosts.add(hostHeader);
    }

    const forwardedHost = request.headers
      .get("x-forwarded-host")
      ?.split(",")[0]
      ?.trim()
      .toLowerCase();
    if (forwardedHost) {
      allowedHosts.add(forwardedHost);
    }

    return allowedHosts.has(originUrl.host.toLowerCase());
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!isAllowedOrigin(request)) {
    return noStoreJson(
      { ok: false, error: "Invalid request origin." },
      { status: 403 }
    );
  }

  try {
    await clearAdminSessionCookie();
    return noStoreJson({ ok: true }, { status: 200 });
  } catch (error) {
    console.error("[admin/logout] Failed to clear session cookie:", error);
    return noStoreJson(
      { ok: false, error: "Failed to sign out. Please try again." },
      { status: 500 }
    );
  }
}
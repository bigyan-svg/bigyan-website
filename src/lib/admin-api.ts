import { NextResponse } from "next/server";
import { renewAdminSessionCookie } from "@/lib/auth";

export function noStoreJson<T>(body: T, init?: ResponseInit): NextResponse<T> {
  const headers = new Headers(init?.headers);
  headers.set("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
  headers.set("Pragma", "no-cache");
  headers.set("Vary", "Cookie");

  return NextResponse.json(body, { ...init, headers });
}

function isAllowedOrigin(request: Request): boolean {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && !["same-origin", "same-site", "none"].includes(fetchSite)) {
    return false;
  }

  const origin = request.headers.get("origin");
  if (!origin) return true;

  try {
    const originHost = new URL(origin).host.toLowerCase();
    const requestUrlHost = new URL(request.url).host.toLowerCase();
    const hostHeader = request.headers.get("host")?.trim().toLowerCase();
    const forwardedHost = request.headers
      .get("x-forwarded-host")
      ?.split(",")[0]
      ?.trim()
      .toLowerCase();

    return [requestUrlHost, hostHeader, forwardedHost]
      .filter((host): host is string => Boolean(host))
      .includes(originHost);
  } catch {
    return false;
  }
}

export function isSameOriginRequest(request: Request): boolean {
  return request.headers.has("origin") && isAllowedOrigin(request);
}

export function validateSameOriginRequest(request: Request): NextResponse | null {
  if (!isSameOriginRequest(request)) {
    return noStoreJson({ ok: false, error: "Invalid request origin." }, { status: 403 });
  }

  const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";
  if (!contentType.startsWith("application/json")) {
    return noStoreJson(
      { ok: false, error: "Requests must use JSON." },
      { status: 415 }
    );
  }

  return null;
}

export async function authorizeAdminRequest(
  request: Request,
  requireSameOrigin = false
): Promise<NextResponse | null> {
  if (requireSameOrigin && !isAllowedOrigin(request)) {
    return noStoreJson({ ok: false, error: "Invalid request origin." }, { status: 403 });
  }

  try {
    if (!(await renewAdminSessionCookie())) {
      return noStoreJson({ ok: false, error: "Authentication required." }, { status: 401 });
    }
  } catch (error) {
    console.error("[admin/api] Failed to verify administrator session:", error);
    return noStoreJson(
      { ok: false, error: "Unable to verify administrator session." },
      { status: 500 }
    );
  }

  return null;
}

export async function readJsonBody(
  request: Request,
  maxBytes: number
): Promise<{ ok: true; value: unknown } | { ok: false; response: NextResponse }> {
  const body = await readRequestBytes(request, maxBytes);
  if (!body.ok) {
    return { ok: false, response: body.response };
  }

  try {
    const value: unknown = JSON.parse(new TextDecoder().decode(body.bytes));
    return { ok: true, value };
  } catch {
    return {
      ok: false,
      response: noStoreJson(
        { ok: false, error: "Malformed JSON request payload." },
        { status: 400 }
      ),
    };
  }
}

export async function readRequestBytes(
  request: Request,
  maxBytes: number
): Promise<{ ok: true; bytes: Uint8Array } | { ok: false; response: NextResponse }> {
  const lengthHeader = request.headers.get("content-length");
  if (lengthHeader !== null) {
    const contentLength = Number(lengthHeader);
    if (!Number.isSafeInteger(contentLength) || contentLength < 0) {
      return {
        ok: false,
        response: noStoreJson(
          { ok: false, error: "Invalid request body size." },
          { status: 400 }
        ),
      };
    }
    if (contentLength > maxBytes) {
      return {
        ok: false,
        response: noStoreJson(
          { ok: false, error: "Request body is too large." },
          { status: 413 }
        ),
      };
    }
  }

  if (!request.body) return { ok: true, bytes: new Uint8Array() };

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel();
        return {
          ok: false,
          response: noStoreJson(
            { ok: false, error: "Request body is too large." },
            { status: 413 }
          ),
        };
      }
      chunks.push(value);
    }
  } catch {
    return {
      ok: false,
      response: noStoreJson(
        { ok: false, error: "Request body could not be read." },
        { status: 400 }
      ),
    };
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return { ok: true, bytes };
}

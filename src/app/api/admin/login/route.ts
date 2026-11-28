import { NextResponse } from "next/server";
import { z } from "zod";
import { setAdminSessionCookie } from "@/lib/auth";
import { getAdminLoginSessionVersion } from "@/lib/admin-password";

const MAX_FAILED_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const BLOCK_DURATION_MS = 15 * 60 * 1000; // 15 minutes
const MAX_TRACKED_KEYS = 1000;
const FAILED_LOGIN_DELAY_MS = 250;

interface AttemptRecord {
  count: number;
  firstAttemptAt: number;
  blockedUntil: number | null;
}

const failedAttempts = new Map<string, AttemptRecord>();

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email is required.")
    .max(254, "Email address is too long.")
    .email("Please enter a valid email address.")
    .transform((value) => value.toLowerCase()),
  password: z
    .string()
    .min(1, "Password is required.")
    .max(256, "Password exceeds maximum allowed length."),
});

function noStoreJson<T>(body: T, init?: ResponseInit): NextResponse<T> {
  const headers = new Headers(init?.headers);
  headers.set("Cache-Control", "no-store, max-age=0");

  return NextResponse.json(body, {
    ...init,
    headers,
  });
}

function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0]?.trim();
    if (firstIp) return firstIp;
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  return "unknown";
}

function getRateLimitStatus(key: string): {
  blocked: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  const record = failedAttempts.get(key);

  if (!record) {
    return { blocked: false, retryAfterSeconds: 0 };
  }

  if (record.blockedUntil && record.blockedUntil > now) {
    return {
      blocked: true,
      retryAfterSeconds: Math.ceil((record.blockedUntil - now) / 1000),
    };
  }

  if (now - record.firstAttemptAt > WINDOW_MS) {
    failedAttempts.delete(key);
  }

  return { blocked: false, retryAfterSeconds: 0 };
}

function recordFailedAttempt(key: string): void {
  const now = Date.now();
  const existing = failedAttempts.get(key);

  if (!existing || now - existing.firstAttemptAt > WINDOW_MS) {
    if (failedAttempts.size >= MAX_TRACKED_KEYS) {
      const oldestKey = failedAttempts.keys().next().value;
      if (oldestKey) {
        failedAttempts.delete(oldestKey);
      }
    }

    failedAttempts.set(key, {
      count: 1,
      firstAttemptAt: now,
      blockedUntil: null,
    });
    return;
  }

  const nextCount = existing.count + 1;
  failedAttempts.set(key, {
    count: nextCount,
    firstAttemptAt: existing.firstAttemptAt,
    blockedUntil:
      nextCount >= MAX_FAILED_ATTEMPTS ? now + BLOCK_DURATION_MS : null,
  });
}

function clearFailedAttempts(key: string): void {
  failedAttempts.delete(key);
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function POST(request: Request) {
  // 1. Parse JSON body safely
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return noStoreJson(
      { ok: false, error: "Malformed JSON request payload." },
      { status: 400 }
    );
  }

  if (!rawBody || typeof rawBody !== "object" || Array.isArray(rawBody)) {
    return noStoreJson(
      { ok: false, error: "Request body must be a JSON object." },
      { status: 400 }
    );
  }

  // 2. Validate credentials payload with Zod
  const parsed = loginSchema.safeParse(rawBody);
  if (!parsed.success) {
    const message =
      parsed.error.issues[0]?.message ??
      "Please enter both your email and password.";
    return noStoreJson({ ok: false, error: message }, { status: 400 });
  }

  const { email, password } = parsed.data;
  const clientIp = getClientIp(request);
  const rateLimitKey = `${clientIp}:${email}`;

  // 3. Enforce rate limiting before verifying credentials
  const rateLimit = getRateLimitStatus(rateLimitKey);
  if (rateLimit.blocked) {
    return noStoreJson(
      {
        ok: false,
        error: "Too many failed login attempts. Please try again later.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateLimit.retryAfterSeconds),
        },
      }
    );
  }

  // 4. Verify credentials and issue signed HTTP-only session cookie
  try {
    const sessionVersion = await getAdminLoginSessionVersion(email, password);

    if (sessionVersion === null) {
      recordFailedAttempt(rateLimitKey);
      await delay(FAILED_LOGIN_DELAY_MS);
      return noStoreJson(
        { ok: false, error: "Invalid email or password." },
        { status: 401 }
      );
    }

    clearFailedAttempts(rateLimitKey);
    await setAdminSessionCookie(email, sessionVersion);

    return noStoreJson({ ok: true }, { status: 200 });
  } catch (error) {
    console.error("[admin/login] Authentication error:", error);
    return noStoreJson(
      {
        ok: false,
        error: "Authentication service error. Please verify server configuration.",
      },
      { status: 500 }
    );
  }
}
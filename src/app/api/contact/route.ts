import { NextResponse } from "next/server";
import { z } from "zod";
import { sendContactNotification } from "@/lib/contact-notification";
import { db } from "@/prisma/db";

const MAX_SUBMISSIONS_PER_WINDOW = 5;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_TRACKED_IPS = 1000;

interface RateLimitEntry {
  count: number;
  windowStart: number;
}

const submissionLog = new Map<string, RateLimitEntry>();

const INQUIRY_TOPICS = [
  "Computer Engineering Internship",
  "Web Development Opportunity",
  "Academic Project Collaboration",
  "Other Inquiry",
] as const;

const contactInquirySchema = z.object({
  topic: z.enum(INQUIRY_TOPICS, {
    message: "Please select a valid inquiry category.",
  }),
  name: z
    .string()
    .trim()
    .min(2, "Please enter your full name (at least 2 characters).")
    .max(120, "Full name must be 120 characters or fewer."),
  email: z
    .string()
    .trim()
    .min(1, "Please enter your email address.")
    .max(254, "Email address is too long.")
    .email("Please enter a valid email address.")
    .transform((value) => value.toLowerCase()),
  organization: z
    .string()
    .trim()
    .max(160, "Company or lab name must be 160 characters or fewer.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
  subject: z
    .string()
    .trim()
    .min(4, "Please provide a brief subject line (at least 4 characters).")
    .max(200, "Subject must be 200 characters or fewer."),
  message: z
    .string()
    .trim()
    .min(
      20,
      "Please include at least 20 characters describing your role, project, or question."
    )
    .max(2000, "Message must be 2000 characters or fewer."),
  website: z.string().max(200).optional(),
});

type ContactFieldErrorKey = "name" | "email" | "subject" | "message";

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

function checkAndRecordRateLimit(ip: string): {
  limited: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  const existing = submissionLog.get(ip);

  if (!existing || now - existing.windowStart >= WINDOW_MS) {
    if (submissionLog.size >= MAX_TRACKED_IPS) {
      const oldestKey = submissionLog.keys().next().value;
      if (oldestKey) {
        submissionLog.delete(oldestKey);
      }
    }

    submissionLog.set(ip, { count: 1, windowStart: now });
    return { limited: false, retryAfterSeconds: 0 };
  }

  if (existing.count >= MAX_SUBMISSIONS_PER_WINDOW) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((existing.windowStart + WINDOW_MS - now) / 1000)
    );
    return { limited: true, retryAfterSeconds };
  }

  submissionLog.set(ip, {
    count: existing.count + 1,
    windowStart: existing.windowStart,
  });
  return { limited: false, retryAfterSeconds: 0 };
}

export async function POST(request: Request) {
  // 1. Reject cross-site form submissions
  if (!isAllowedOrigin(request)) {
    return noStoreJson(
      { ok: false, error: "Invalid request origin." },
      { status: 403 }
    );
  }

  // 2. Parse JSON body safely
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

  // 3. Silently discard automated spam caught by the honeypot field
  const rawHoneypot = (rawBody as Record<string, unknown>).website;
  if (typeof rawHoneypot === "string" && rawHoneypot.trim().length > 0) {
    return noStoreJson({ ok: true }, { status: 200 });
  }

  // 4. Enforce per-IP submission rate limit
  const clientIp = getClientIp(request);
  const rateLimit = checkAndRecordRateLimit(clientIp);
  if (rateLimit.limited) {
    return noStoreJson(
      {
        ok: false,
        error: "Too many messages sent recently. Please try again in a few minutes.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateLimit.retryAfterSeconds),
        },
      }
    );
  }

  // 5. Validate payload with Zod
  const parsed = contactInquirySchema.safeParse(rawBody);
  if (!parsed.success) {
    const fieldErrors: Partial<Record<ContactFieldErrorKey, string>> = {};

    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (
        (key === "name" ||
          key === "email" ||
          key === "subject" ||
          key === "message") &&
        !fieldErrors[key]
      ) {
        fieldErrors[key] = issue.message;
      }
    }

    const firstMessage =
      parsed.error.issues[0]?.message ??
      "Please check the highlighted fields and try again.";

    return noStoreJson(
      {
        ok: false,
        error: firstMessage,
        fieldErrors,
      },
      { status: 400 }
    );
  }

  // 6. Persist inquiry to PostgreSQL
  try {
    const inquiry = {
      topic: parsed.data.topic,
      name: parsed.data.name,
      email: parsed.data.email,
      organization: parsed.data.organization,
      subject: parsed.data.subject,
      message: parsed.data.message,
    };
    await db.orm.public.ContactInquiry.create(inquiry);

    let notificationSent = false;
    try {
      notificationSent = await sendContactNotification(inquiry);
    } catch (error) {
      console.error(
        "[api/contact] Inquiry was saved, but its email notification failed:",
        error
      );
    }

    return noStoreJson({ ok: true, notificationSent }, { status: 201 });
  } catch (error) {
    console.error("[api/contact] Failed to save ContactInquiry:", error);
    return noStoreJson(
      {
        ok: false,
        error: "Unable to save your message right now. Please try again later.",
      },
      { status: 500 }
    );
  }
}
export interface ContactNotification {
  topic: string;
  name: string;
  email: string;
  organization: string | null;
  subject: string;
  message: string;
}

export interface ContactEmailConfig {
  apiKey: string;
  from: string;
  to: string;
}

export interface AdminRecoveryEmailConfig {
  apiKey: string;
  from: string;
  to: string;
}

export interface ResendMessage {
  to: string[];
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
}

export interface ResendTransportConfig {
  apiKey: string;
  from: string;
}

export function resolveContactEmailConfig(
  env: Record<string, string | undefined>
): ContactEmailConfig | null {
  const apiKey = env.RESEND_API_KEY?.trim();
  const from = env.CONTACT_FROM_EMAIL?.trim();

  if (!apiKey && !from) return null;

  const to = env.ADMIN_EMAIL?.trim();
  if (!apiKey || !from || !to) {
    throw new Error(
      "Contact notifications require RESEND_API_KEY, CONTACT_FROM_EMAIL, and ADMIN_EMAIL."
    );
  }

  return { apiKey, from, to };
}

export function resolveAdminRecoveryEmailConfig(
  env: Record<string, string | undefined>
): AdminRecoveryEmailConfig {
  const apiKey = env.RESEND_API_KEY?.trim();
  const from = env.CONTACT_FROM_EMAIL?.trim();
  const to = env.ADMIN_RECOVERY_EMAIL?.trim();

  if (!apiKey || !from || !to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    throw new Error(
      "Admin recovery email requires RESEND_API_KEY, CONTACT_FROM_EMAIL, and a valid ADMIN_RECOVERY_EMAIL."
    );
  }

  return { apiKey, from, to };
}

export async function sendResendEmail(
  config: ResendTransportConfig,
  message: ResendMessage,
  fetcher: typeof fetch = fetch
): Promise<void> {
  const { replyTo, ...payload } = message;
  const response = await fetcher("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: config.from,
      ...payload,
      ...(replyTo ? { reply_to: replyTo } : {}),
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    throw new Error(`Email provider returned ${response.status}.`);
  }
}

export async function sendContactEmail(
  inquiry: ContactNotification,
  config: ContactEmailConfig,
  fetcher: typeof fetch = fetch
): Promise<void> {
  const text = [
    "A new contact inquiry was submitted.",
    `Topic: ${inquiry.topic}`,
    `Name: ${inquiry.name}`,
    `Email: ${inquiry.email}`,
    `Organization: ${inquiry.organization || "Not provided"}`,
    `Subject: ${inquiry.subject}`,
    "",
    inquiry.message,
  ].join("\n");

  await sendResendEmail(
    config,
    {
      to: [config.to],
      replyTo: inquiry.email,
      subject: "New portfolio contact inquiry",
      text,
    },
    fetcher
  );
}

export async function sendAdminRecoveryEmail(
  code: string,
  expiresAt: Date,
  config: AdminRecoveryEmailConfig,
  fetcher: typeof fetch = fetch
): Promise<void> {
  const expiry = expiresAt.toUTCString();
  const text = [
    "A password recovery code was requested for the portfolio admin account.",
    "",
    `Verification code: ${code}`,
    `Expires: ${expiry}`,
    "",
    "If you did not request this code, ignore this email and do not share the code with anyone.",
  ].join("\n");
  const html = [
    "<!doctype html>",
    '<html lang="en"><body style="margin:0;padding:32px;background:#f4f7fb;font-family:Arial,sans-serif;color:#172338;">',
    '<main style="max-width:520px;margin:auto;padding:32px;border:1px solid #e1e8f0;border-radius:16px;background:#fff;">',
    '<p style="color:#287d78;font-size:12px;font-weight:bold;letter-spacing:2px;">ADMIN ACCOUNT SECURITY</p>',
    '<h1 style="font-size:22px;">Password recovery code</h1>',
    '<p>A password recovery code was requested for the portfolio admin account.</p>',
    `<p style="margin:24px 0;padding:18px;border-radius:10px;background:#f1f7f7;text-align:center;font-size:32px;font-weight:bold;letter-spacing:8px;">${code}</p>`,
    `<p>This code expires at <strong>${expiry}</strong> (UTC).</p>`,
    '<p style="padding-top:16px;border-top:1px solid #e8edf2;color:#59677a;">If you did not request this code, ignore this email. Never share the code with anyone.</p>',
    "</main></body></html>",
  ].join("");

  await sendResendEmail(
    config,
    {
      to: [config.to],
      subject: "Your portfolio admin password recovery code",
      text,
      html,
    },
    fetcher
  );
}

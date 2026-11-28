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

  const response = await fetcher("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: config.from,
      to: [config.to],
      reply_to: inquiry.email,
      subject: "New portfolio contact inquiry",
      text,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    throw new Error(`Contact email provider returned ${response.status}.`);
  }
}

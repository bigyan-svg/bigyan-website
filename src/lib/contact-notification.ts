import "server-only";
import {
  resolveContactEmailConfig,
  sendContactEmail,
  type ContactNotification,
} from "./contact-notification-core";

export async function sendContactNotification(
  inquiry: ContactNotification
): Promise<boolean> {
  const config = resolveContactEmailConfig(process.env);
  if (!config) return false;
  await sendContactEmail(inquiry, config);
  return true;
}

export type { ContactNotification } from "./contact-notification-core";

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  resolveContactEmailConfig,
  sendContactEmail,
} from "../src/lib/contact-notification-core.ts";

const inquiry = {
  topic: "Web Development Opportunity",
  name: "Alex Rivera",
  email: "alex@example.com",
  organization: "Example Labs",
  subject: "Portfolio contact",
  message: "I would like to discuss a web development opportunity.",
};

function createFetch(implementation) {
  const calls = [];
  const fetcher = async (...args) => {
    calls.push(args);
    return implementation(...args);
  };
  return { calls, fetcher };
}

test("contact notifications are optional when no provider is configured", () => {
  assert.equal(resolveContactEmailConfig({
    ADMIN_EMAIL: "admin@example.com",
    RESEND_API_KEY: "",
    CONTACT_FROM_EMAIL: "",
  }), null);
});

test("sends a plain-text notice to the configured admin", async () => {
  const { calls, fetcher } = createFetch(() => new Response(null, { status: 200 }));

  await sendContactEmail(
    inquiry,
    {
      apiKey: "test-api-key",
      from: "Portfolio <notify@example.com>",
      to: "admin@example.com",
    },
    fetcher
  );
  assert.equal(calls.length, 1);

  const [url, options] = calls[0];
  assert.equal(url, "https://api.resend.com/emails");
  assert.equal(options.headers.Authorization, "Bearer test-api-key");
  assert.deepEqual(JSON.parse(options.body), {
    from: "Portfolio <notify@example.com>",
    to: ["admin@example.com"],
    reply_to: "alex@example.com",
    subject: "New portfolio contact inquiry",
    text: [
      "A new contact inquiry was submitted.",
      `Topic: ${inquiry.topic}`,
      `Name: ${inquiry.name}`,
      `Email: ${inquiry.email}`,
      `Organization: ${inquiry.organization}`,
      `Subject: ${inquiry.subject}`,
      "",
      inquiry.message,
    ].join("\n"),
  });
});

test("surfaces incomplete email configuration and provider failures", async () => {
  assert.throws(() => resolveContactEmailConfig({
    ADMIN_EMAIL: "admin@example.com",
    RESEND_API_KEY: "test-api-key",
    CONTACT_FROM_EMAIL: "",
  }), /Contact notifications require/);

  const { fetcher } = createFetch(() => new Response(null, { status: 503 }));
  await assert.rejects(
    sendContactEmail(
      inquiry,
      {
        apiKey: "test-api-key",
        from: "Portfolio <notify@example.com>",
        to: "admin@example.com",
      },
      fetcher
    ),
    /provider returned 503/
  );
});

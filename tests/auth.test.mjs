import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import {
  createSessionToken,
  verifyAdminCredentials,
  verifySessionToken,
} from "../src/lib/admin-credentials.ts";

function stubEnvironment(t, values) {
  const previous = new Map(
    Object.keys(values).map((key) => [key, process.env[key]])
  );
  Object.assign(process.env, values);
  t.after(() => {
    for (const [key, value] of previous) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
}

test("admin login normalizes email but compares passwords exactly", (t) => {
  stubEnvironment(t, {
    ADMIN_EMAIL: "admin@example.com",
    ADMIN_PASSWORD: "test-password",
    ADMIN_SESSION_SECRET: "test-only-session-secret",
  });

  assert.equal(verifyAdminCredentials(" Admin@Example.com ", "test-password"), true);
  assert.equal(verifyAdminCredentials("admin@example.com", " Test-password"), false);
});

test("signed sessions reject malformed, tampered, and expired tokens", (t) => {
  stubEnvironment(t, {
    ADMIN_SESSION_SECRET: "test-only-session-secret",
  });

  const token = createSessionToken("admin@example.com");
  const [payload, signature] = token.split(".");
  assert.deepEqual(verifySessionToken(token), {
    email: "admin@example.com",
    sessionVersion: 0,
  });
  assert.equal(verifySessionToken("not-a-token"), null);
  assert.equal(verifySessionToken(`${payload}x.${signature}`), null);

  const expiredPayload = Buffer.from(
    JSON.stringify({ email: "admin@example.com", exp: Date.now() - 1 })
  ).toString("base64url");
  const expiredSignature = createHmac(
    "sha256",
    process.env.ADMIN_SESSION_SECRET
  ).update(expiredPayload).digest("base64url");
  const expiringToken = `${expiredPayload}.${expiredSignature}`;
  assert.equal(verifySessionToken(expiringToken), null);
});

test("session tokens preserve a credential version and reject invalid versions", (t) => {
  stubEnvironment(t, {
    ADMIN_SESSION_SECRET: "test-only-session-secret",
  });

  const token = createSessionToken("admin@example.com", 3);
  assert.deepEqual(verifySessionToken(token), {
    email: "admin@example.com",
    sessionVersion: 3,
  });

  const invalidPayload = Buffer.from(
    JSON.stringify({
      email: "admin@example.com",
      exp: Date.now() + 60_000,
      sessionVersion: -1,
    })
  ).toString("base64url");
  const invalidSignature = createHmac(
    "sha256",
    process.env.ADMIN_SESSION_SECRET
  ).update(invalidPayload).digest("base64url");
  assert.equal(verifySessionToken(`${invalidPayload}.${invalidSignature}`), null);
});

import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import {
  createSessionToken,
  verifyAdminCredentials,
  verifySessionToken,
} from "../src/lib/admin-credentials.ts";
import {
  createAdminNavigationMarker,
  parseAdminNavigationMarker,
  shouldClearAdminNavigationMarker,
} from "../src/lib/admin-navigation-marker.ts";
import { isAllowedAdminLogoutOrigin } from "../src/lib/admin-logout-origin.ts";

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

test("session tokens expire after fifteen minutes of inactivity", (t) => {
  stubEnvironment(t, {
    ADMIN_SESSION_SECRET: "test-only-session-secret",
  });

  const staleActivity = Date.now() - (15 * 60 * 1000) - 1;
  const stalePayload = Buffer.from(
    JSON.stringify({
      email: "admin@example.com",
      exp: staleActivity + (15 * 60 * 1000),
      lastActivity: staleActivity,
      sessionVersion: 0,
    })
  ).toString("base64url");
  const staleSignature = createHmac(
    "sha256",
    process.env.ADMIN_SESSION_SECRET
  ).update(stalePayload).digest("base64url");

  assert.equal(verifySessionToken(`${stalePayload}.${staleSignature}`), null);

  const renewedToken = createSessionToken("admin@example.com", 0, Date.now());
  assert.deepEqual(verifySessionToken(renewedToken), {
    email: "admin@example.com",
    sessionVersion: 0,
  });
});

test("Admin navigation markers clear for destination mount and expiry", () => {
  const now = 2_000_000;
  const marker = createAdminNavigationMarker(
    "https://example.com/admin",
    "https://example.com/admin/blog?draft=1",
    now,
    10_000
  );
  assert.ok(marker);
  assert.equal(marker.destinationRoute, "/admin/blog?draft=1");
  assert.equal(
    shouldClearAdminNavigationMarker(marker, "/admin/blog?draft=1", now),
    true
  );
  assert.equal(
    shouldClearAdminNavigationMarker(marker, "/admin/projects", now),
    false
  );
  assert.equal(
    shouldClearAdminNavigationMarker(marker, "/admin/projects", now + 10_001),
    true
  );
});

test("same-page Admin navigation does not create a stale marker", () => {
  assert.equal(
    createAdminNavigationMarker(
      "https://example.com/admin/projects?tab=all",
      "https://example.com/admin/projects?tab=all",
      1_000
    ),
    null
  );
});

test("malformed Admin navigation markers are rejected", () => {
  assert.equal(parseAdminNavigationMarker("{bad"), null);
  assert.equal(parseAdminNavigationMarker(JSON.stringify({ destinationRoute: "/admin" })), null);
});

test("Admin logout requires a valid same-origin Origin header", () => {
  const requestUrl = "https://admin.example.com/api/admin/logout";

  assert.equal(
    isAllowedAdminLogoutOrigin(requestUrl, null, "same-origin", "admin.example.com", null),
    false
  );
  assert.equal(
    isAllowedAdminLogoutOrigin(requestUrl, "not-an-origin", "same-origin", "admin.example.com", null),
    false
  );
  assert.equal(
    isAllowedAdminLogoutOrigin(requestUrl, "https://evil.example/", "same-origin", "admin.example.com", null),
    false
  );
  assert.equal(
    isAllowedAdminLogoutOrigin(requestUrl, "https://admin.example.com", "same-origin", "admin.example.com", null),
    true
  );
  assert.equal(
    isAllowedAdminLogoutOrigin(requestUrl, "https://admin.example.com", "cross-site", "admin.example.com", null),
    false
  );
});

test("Admin logout origin rejects protocol and forwarded-host mismatches", () => {
  const requestUrl = "https://admin.example.com/api/admin/logout";

  assert.equal(
    isAllowedAdminLogoutOrigin(requestUrl, "http://admin.example.com", "same-origin", "admin.example.com", null, "https"),
    false
  );
  assert.equal(
    isAllowedAdminLogoutOrigin(requestUrl, "https://evil.example.com", "same-origin", "admin.example.com", "evil.example.com", "https"),
    false
  );
  assert.equal(
    isAllowedAdminLogoutOrigin(requestUrl, "https://admin.example.com", "same-origin", "admin.example.com", "evil.example.com", "https"),
    false
  );
  assert.equal(
    isAllowedAdminLogoutOrigin(requestUrl, "https://admin.example.com", "same-origin", "admin.example.com", "admin.example.com", "https"),
    true
  );
});

test("Admin logout origin normalizes default ports", () => {
  const requestUrl = "https://admin.example.com/api/admin/logout";

  assert.equal(
    isAllowedAdminLogoutOrigin(requestUrl, "https://admin.example.com:443", "same-origin", "admin.example.com:443", null, "https"),
    true
  );
  assert.equal(
    isAllowedAdminLogoutOrigin("http://admin.example.com/api/admin/logout", "http://admin.example.com:80", "same-origin", "admin.example.com:80", null, "http"),
    true
  );
});

test("Admin logout origin rejects malformed forwarded hosts", () => {
  const requestUrl = "https://admin.example.com/api/admin/logout";

  assert.equal(
    isAllowedAdminLogoutOrigin(requestUrl, "https://admin.example.com", "same-origin", "admin.example.com", "admin.example.com, evil.example.com", "https"),
    false
  );
  assert.equal(
    isAllowedAdminLogoutOrigin(requestUrl, "https://admin.example.com", "same-origin", "admin.example.com", "http://admin.example.com", "https"),
    false
  );
  assert.equal(
    isAllowedAdminLogoutOrigin(requestUrl, "https://admin.example.com", "same-origin", "bad host", null, "https"),
    false
  );
  assert.equal(
    isAllowedAdminLogoutOrigin(requestUrl, "https://admin.example.com", "same-origin", "admin.example.com", "bad host", "https"),
    false
  );
});

import assert from "node:assert/strict";
import { test } from "node:test";
import bcrypt from "bcryptjs";
import {
  changeAdminPassword,
  getAdminLoginSessionVersion,
  verifyAdminLoginCredentials,
} from "../src/lib/admin-password-core.ts";
import { passwordChangeSchema } from "../src/lib/admin-password-policy.ts";
import {
  createSessionToken,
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

function createCredentialStore(initialHash = null, initialSessionVersion = 0) {
  let passwordHash = initialHash;
  let sessionVersion = initialSessionVersion;

  return {
    async findCredential() {
      return passwordHash
        ? { passwordHash, sessionVersion }
        : null;
    },
    async savePasswordHash(_email, nextHash) {
      passwordHash = nextHash;
      sessionVersion += 1;
    },
    get passwordHash() {
      return passwordHash;
    },
    get sessionVersion() {
      return sessionVersion;
    },
  };
}

test("password change schema requires valid, distinct matching passwords", () => {
  assert.equal(
    passwordChangeSchema.safeParse({
      currentPassword: "current-password",
      newPassword: "A strong new passphrase 2026!",
      confirmPassword: "A strong new passphrase 2026!",
    }).success,
    true
  );
  assert.equal(
    passwordChangeSchema.safeParse({
      currentPassword: "",
      newPassword: "short",
      confirmPassword: "different",
    }).success,
    false
  );
  assert.equal(
    passwordChangeSchema.safeParse({
      currentPassword: "same-password",
      newPassword: "same-password",
      confirmPassword: "same-password",
    }).success,
    false
  );
  assert.equal(
    passwordChangeSchema.safeParse({
      currentPassword: "current-password",
      newPassword: "A strong new passphrase 2026!",
      confirmPassword: "A different new passphrase!",
    }).success,
    false
  );
  assert.equal(
    passwordChangeSchema.safeParse({
      currentPassword: "current-password",
      newPassword: "😀".repeat(20),
      confirmPassword: "😀".repeat(20),
    }).success,
    false
  );
});

test("password change verifies the bootstrap password and persists only a bcrypt hash", async (t) => {
  stubEnvironment(t, {
    ADMIN_EMAIL: "admin@example.com",
    ADMIN_PASSWORD: "bootstrap-password",
    ADMIN_SESSION_SECRET: "test-only-session-secret",
  });
  const store = createCredentialStore();
  const nextPassword = "A strong new passphrase 2026!";
  const existingSession = verifySessionToken(
    createSessionToken("admin@example.com", store.sessionVersion)
  );

  assert.equal(
    await changeAdminPassword("wrong-password", nextPassword, store),
    false
  );
  assert.equal(store.passwordHash, null);
  assert.equal(
    await changeAdminPassword("bootstrap-password", nextPassword, store),
    true
  );
  assert.equal(store.sessionVersion, 1);
  assert.notEqual(existingSession.sessionVersion, store.sessionVersion);
  assert.match(store.passwordHash, /^\$2[aby]\$12\$/);
  assert.notEqual(store.passwordHash, nextPassword);
  assert.equal(
    await getAdminLoginSessionVersion("admin@example.com", nextPassword, store),
    1
  );
  assert.equal(
    await verifyAdminLoginCredentials("admin@example.com", nextPassword, store),
    true
  );
  assert.equal(
    await verifyAdminLoginCredentials("admin@example.com", "bootstrap-password", store),
    false
  );
});

test("a stored password hash takes precedence over the environment bootstrap password", async (t) => {
  stubEnvironment(t, {
    ADMIN_EMAIL: "admin@example.com",
    ADMIN_PASSWORD: "bootstrap-password",
  });
  const storedHash = await bcrypt.hash("database-password", 12);
  const store = createCredentialStore(storedHash);

  assert.equal(
    await verifyAdminLoginCredentials("admin@example.com", "database-password", store),
    true
  );
  assert.equal(
    await verifyAdminLoginCredentials("admin@example.com", "bootstrap-password", store),
    false
  );
  assert.equal(
    await verifyAdminLoginCredentials("other@example.com", "database-password", store),
    false
  );
});

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  getSafeErrorDiagnostic,
  isValidRecoveryDatabaseUrl,
} from "../src/lib/admin-recovery-diagnostics.ts";

test("recovery database URL validation rejects non-Postgres and malformed values", () => {
  assert.equal(isValidRecoveryDatabaseUrl(undefined), false);
  assert.equal(isValidRecoveryDatabaseUrl(""), false);
  assert.equal(isValidRecoveryDatabaseUrl("invalid-database-config"), false);
  assert.equal(isValidRecoveryDatabaseUrl("mysql://db.example.test/app"), false);
  assert.equal(isValidRecoveryDatabaseUrl("postgresql://"), false);
  assert.equal(
    isValidRecoveryDatabaseUrl(
      "postgresql://user:password@ep-preview.example.test/neondb?sslmode=require"
    ),
    true
  );
});

test("database error diagnostics retain safe SQLSTATE while redacting sensitive data", () => {
  const secretToken = "abcdefghijklmnopqrstuvwx0123456789";
  const error = Object.assign(
    new Error(
      "relation \"AdminRecovery\" missing for admin@example.com; " +
        "password=hunter2 token=" +
        secretToken +
        " otp=123456 postgresql://user:pass@db.example.test/neondb"
    ),
    { code: "42P01" }
  );

  const diagnostic = getSafeErrorDiagnostic(error);
  assert.equal(diagnostic.name, "Error");
  assert.equal(diagnostic.code, "42P01");
  assert.match(diagnostic.message, /relation "AdminRecovery" missing/);
  assert.deepEqual(Object.keys(diagnostic), ["name", "code", "message"]);
  assert.doesNotMatch(
    JSON.stringify(diagnostic),
    /admin@example\.com|hunter2|abcdefghijklmnopqrstuvwx|123456|user:pass|db\.example\.test/
  );
});

test("unexpected credential formats fall back without exposing their contents", () => {
  const apiKey = "sk_live_1234567890abcdefghijk";
  const bearer = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTYifQ.signature";
  const opaqueSecret = "aB3dE5fG7hJ9kL2mN4pQ";
  const error = Object.assign(
    new Error(
      `API-Key: ${apiKey}; Authorization: Basic dXNlcjpwYXNz; ` +
        `Bearer ${bearer}; inline credential ${opaqueSecret}`
    ),
    { code: "ADMIN_RECOVERY_CONFIGURATION" }
  );

  const diagnostic = getSafeErrorDiagnostic(error);
  assert.equal(diagnostic.code, "ADMIN_RECOVERY_CONFIGURATION");
  assert.equal(diagnostic.message, "Database operation failed.");
  assert.doesNotMatch(
    JSON.stringify(diagnostic),
    /sk_live_|eyJhbGci|dXNlcjpwYXNz|aB3dE5fG7hJ9kL2mN4pQ/
  );
});

test("diagnostics use the generic message when sensitive fields are ambiguous", () => {
  const error = Object.assign(
    new Error("Unusual provider failure includes a secret in an unknown format."),
    { code: "P1001" }
  );

  const diagnostic = getSafeErrorDiagnostic(error);
  assert.equal(diagnostic.code, "P1001");
  assert.equal(diagnostic.message, "Database operation failed.");
});

test("diagnostics omit unsafe error codes and cap message length", () => {
  const diagnostic = getSafeErrorDiagnostic({
    name: "Bad Error Name!",
    code: "email@example.com",
    message: "ordinary error message ".repeat(30),
  });

  assert.equal(diagnostic.name, "UnknownError");
  assert.equal(diagnostic.code, undefined);
  assert.equal(diagnostic.message.length, 180);
});

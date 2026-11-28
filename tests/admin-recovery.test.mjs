import assert from "node:assert/strict";
import { test } from "node:test";
import bcrypt from "bcryptjs";
import {
  RECOVERY_CODE_TTL_MS,
  RECOVERY_MAX_CODE_ATTEMPTS,
  RECOVERY_MAX_REQUESTS_PER_HOUR,
  RECOVERY_REQUEST_WINDOW_MS,
  RECOVERY_RESEND_COOLDOWN_MS,
  RECOVERY_RESET_TTL_MS,
  completeAdminPasswordRecovery,
  recoveryHashMatches,
  requestAdminRecoveryCode,
  verifyAdminRecoveryCode,
} from "../src/lib/admin-recovery-core.ts";
import {
  createSessionToken,
  verifySessionToken,
} from "../src/lib/admin-credentials.ts";
import {
  recoveryCodeSchema,
  recoveryRequestSchema,
} from "../src/lib/admin-recovery-policy.ts";
import { newAdminPasswordSchema } from "../src/lib/admin-password-policy.ts";

const NOW = Date.parse("2026-11-28T12:00:00.000Z");
const ADMIN_EMAIL = "admin@example.com";
const SESSION_SECRET = "test-only-session-secret";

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

class MemoryRecoveryStore {
  recovery = null;
  credential = null;

  async issueCode(email, codeHash, now) {
    const state = this.recovery;
    let requestCount = state?.requestCount ?? 0;
    let requestWindowStartedAt = state?.requestWindowStartedAt ?? now;
    if (now.getTime() - requestWindowStartedAt.getTime() >= RECOVERY_REQUEST_WINDOW_MS) {
      requestCount = 0;
      requestWindowStartedAt = now;
    }

    const cooldownUntil = state?.lastRequestedAt
      ? state.lastRequestedAt.getTime() + RECOVERY_RESEND_COOLDOWN_MS
      : 0;
    const windowEndsAt = requestWindowStartedAt.getTime() + RECOVERY_REQUEST_WINDOW_MS;
    if (requestCount >= RECOVERY_MAX_REQUESTS_PER_HOUR || now.getTime() < cooldownUntil) {
      const retryAt =
        requestCount >= RECOVERY_MAX_REQUESTS_PER_HOUR
          ? windowEndsAt
          : cooldownUntil;
      return {
        issued: false,
        retryAfterSeconds: Math.max(1, Math.ceil((retryAt - now.getTime()) / 1000)),
      };
    }
    if (state?.otpHash === codeHash) return { issued: false, collision: true };

    this.recovery = {
      email,
      otpHash: codeHash,
      otpExpiresAt: new Date(now.getTime() + RECOVERY_CODE_TTL_MS),
      otpAttempts: 0,
      requestCount: requestCount + 1,
      requestWindowStartedAt,
      lastRequestedAt: now,
      resetTokenHash: null,
      resetExpiresAt: null,
    };
    return { issued: true };
  }

  async clearIssuedCode(_email, codeHash) {
    if (this.recovery?.otpHash !== codeHash) return;
    this.recovery.otpHash = null;
    this.recovery.otpExpiresAt = null;
    this.recovery.otpAttempts = 0;
  }

  async consumeCode(_email, codeHash, resetTokenHash, now) {
    const state = this.recovery;
    if (
      !state?.otpHash ||
      !state.otpExpiresAt ||
      state.otpExpiresAt.getTime() <= now.getTime() ||
      state.otpAttempts >= RECOVERY_MAX_CODE_ATTEMPTS
    ) {
      if (state?.otpHash) {
        state.otpHash = null;
        state.otpExpiresAt = null;
        state.otpAttempts = 0;
      }
      return false;
    }

    if (!recoveryHashMatches(state.otpHash, codeHash)) {
      state.otpAttempts += 1;
      if (state.otpAttempts >= RECOVERY_MAX_CODE_ATTEMPTS) {
        state.otpHash = null;
        state.otpExpiresAt = null;
      }
      return false;
    }

    state.otpHash = null;
    state.otpExpiresAt = null;
    state.otpAttempts = 0;
    state.resetTokenHash = resetTokenHash;
    state.resetExpiresAt = new Date(now.getTime() + RECOVERY_RESET_TTL_MS);
    return true;
  }

  async hasValidResetToken(_email, resetTokenHash, now) {
    const state = this.recovery;
    return Boolean(
      state?.resetTokenHash &&
      state.resetExpiresAt &&
      state.resetExpiresAt.getTime() > now.getTime() &&
      recoveryHashMatches(state.resetTokenHash, resetTokenHash)
    );
  }

  async completePasswordReset(_email, resetTokenHash, passwordHash, now) {
    if (!(await this.hasValidResetToken(_email, resetTokenHash, now))) return false;
    this.credential = {
      passwordHash,
      sessionVersion: (this.credential?.sessionVersion ?? 0) + 1,
    };
    this.recovery.otpHash = null;
    this.recovery.otpExpiresAt = null;
    this.recovery.otpAttempts = 0;
    this.recovery.resetTokenHash = null;
    this.recovery.resetExpiresAt = null;
    return true;
  }
}

function recoveryEnvironment(t) {
  stubEnvironment(t, {
    ADMIN_EMAIL,
    ADMIN_SESSION_SECRET: SESSION_SECRET,
  });
}

async function issueCode(store, now = NOW, generator) {
  let email;
  const result = await requestAdminRecoveryCode(
    store,
    async (code, expiresAt) => {
      email = { code, expiresAt };
    },
    now,
    generator
  );
  return { result, email };
}

test("recovery accepts only the fixed-account request and six-digit code shapes", () => {
  assert.equal(recoveryRequestSchema.safeParse({}).success, true);
  assert.equal(recoveryRequestSchema.safeParse({ email: ADMIN_EMAIL }).success, false);
  assert.equal(recoveryCodeSchema.safeParse({ code: "004201" }).success, true);
  assert.equal(recoveryCodeSchema.safeParse({ code: "42" }).success, false);
  assert.equal(recoveryCodeSchema.safeParse({ code: "12345x" }).success, false);
});

test("a valid recovery request sends a cryptographic six-digit code without persisting it", async (t) => {
  recoveryEnvironment(t);
  const store = new MemoryRecoveryStore();
  const { result, email } = await issueCode(store);

  assert.deepEqual(result, { sent: true });
  assert.match(email.code, /^\d{6}$/);
  assert.equal(email.expiresAt.getTime(), NOW + RECOVERY_CODE_TTL_MS);
  assert.notEqual(store.recovery.otpHash, email.code);
  assert.equal(JSON.stringify(store.recovery).includes(email.code), false);
});

test("missing configured admin identity fails closed", async (t) => {
  stubEnvironment(t, {
    ADMIN_EMAIL: "not-an-email",
    ADMIN_SESSION_SECRET: SESSION_SECRET,
  });
  const store = new MemoryRecoveryStore();

  await assert.rejects(
    requestAdminRecoveryCode(store, async () => {}, NOW),
    /not configured/
  );
  assert.equal(store.recovery, null);
});

test("expired codes cannot be verified", async (t) => {
  recoveryEnvironment(t);
  const store = new MemoryRecoveryStore();
  const { email } = await issueCode(store);

  assert.equal(
    await verifyAdminRecoveryCode(
      store,
      email.code,
      NOW + RECOVERY_CODE_TTL_MS
    ),
    null
  );
  assert.equal(store.recovery.otpHash, null);
});

test("incorrect verification attempts are counted and invalidate the code at the limit", async (t) => {
  recoveryEnvironment(t);
  const store = new MemoryRecoveryStore();
  const { email } = await issueCode(store);
  const wrongCode = email.code === "000000" ? "000001" : "000000";

  for (let attempt = 0; attempt < RECOVERY_MAX_CODE_ATTEMPTS; attempt += 1) {
    assert.equal(await verifyAdminRecoveryCode(store, wrongCode, NOW + attempt), null);
  }
  assert.equal(store.recovery.otpAttempts, RECOVERY_MAX_CODE_ATTEMPTS);
  assert.equal(store.recovery.otpHash, null);
  assert.equal(await verifyAdminRecoveryCode(store, email.code, NOW + 10), null);
});

test("resending invalidates the previous code, including a generated-code collision", async (t) => {
  recoveryEnvironment(t);
  const store = new MemoryRecoveryStore();
  const first = await issueCode(store, NOW, () => "123456");
  const generated = ["123456", "654321"];
  const second = await issueCode(
    store,
    NOW + RECOVERY_RESEND_COOLDOWN_MS,
    () => generated.shift()
  );

  assert.equal(second.email.code, "654321");
  assert.equal(await verifyAdminRecoveryCode(store, first.email.code, NOW + 61_000), null);
  assert.equal(
    typeof await verifyAdminRecoveryCode(store, second.email.code, NOW + 61_000),
    "string"
  );
});

test("verification is single-use and reset authorization can only reset once", async (t) => {
  recoveryEnvironment(t);
  const store = new MemoryRecoveryStore();
  const { email } = await issueCode(store);
  const oldSession = createSessionToken(ADMIN_EMAIL, 0);
  const resetToken = await verifyAdminRecoveryCode(store, email.code, NOW + 1);

  assert.ok(resetToken);
  assert.equal(await verifyAdminRecoveryCode(store, email.code, NOW + 2), null);
  assert.equal(
    await completeAdminPasswordRecovery(
      store,
      resetToken,
      "A secure replacement passphrase 2026!",
      NOW + 3
    ),
    true
  );
  assert.equal(store.credential.sessionVersion, 1);
  assert.equal(verifySessionToken(oldSession).sessionVersion, 0);
  assert.notEqual(
    verifySessionToken(oldSession).sessionVersion,
    store.credential.sessionVersion
  );
  assert.equal(
    await bcrypt.compare("A secure replacement passphrase 2026!", store.credential.passwordHash),
    true
  );
  assert.equal(
    await completeAdminPasswordRecovery(
      store,
      resetToken,
      "Another secure passphrase 2026!",
      NOW + 4
    ),
    false
  );
});

test("recovery request cooldown and hourly limits are enforced", async (t) => {
  recoveryEnvironment(t);
  const store = new MemoryRecoveryStore();
  let deliveries = 0;
  const send = async () => { deliveries += 1; };

  assert.deepEqual(
    await requestAdminRecoveryCode(store, send, NOW, () => "100001"),
    { sent: true }
  );
  assert.deepEqual(
    await requestAdminRecoveryCode(store, send, NOW + 1_000, () => "100002"),
    { sent: false, retryAfterSeconds: 59 }
  );

  for (let request = 1; request < RECOVERY_MAX_REQUESTS_PER_HOUR; request += 1) {
    await requestAdminRecoveryCode(
      store,
      send,
      NOW + request * RECOVERY_RESEND_COOLDOWN_MS,
      () => String(100001 + request).padStart(6, "0")
    );
  }
  const limited = await requestAdminRecoveryCode(
    store,
    send,
    NOW + RECOVERY_MAX_REQUESTS_PER_HOUR * RECOVERY_RESEND_COOLDOWN_MS,
    () => "999999"
  );
  assert.equal(limited.sent, false);
  assert.equal(deliveries, RECOVERY_MAX_REQUESTS_PER_HOUR);
});

test("email delivery failure clears the issued code", async (t) => {
  recoveryEnvironment(t);
  const store = new MemoryRecoveryStore();

  await assert.rejects(
    requestAdminRecoveryCode(
      store,
      async () => {
        throw new Error("provider details must not escape");
      },
      NOW
    ),
    /could not be delivered/
  );
  assert.equal(store.recovery.otpHash, null);
});

test("recovery uses the same password length and bcrypt-byte policy as settings", () => {
  assert.equal(newAdminPasswordSchema.safeParse("A secure replacement passphrase 2026!").success, true);
  assert.equal(newAdminPasswordSchema.safeParse("too-short").success, false);
  assert.equal(newAdminPasswordSchema.safeParse("😀".repeat(20)).success, false);
});

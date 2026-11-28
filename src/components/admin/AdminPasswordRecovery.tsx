"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from "lucide-react";
import "@/app/admin/login/login.css";

type RecoveryStage = "request" | "verify" | "reset" | "complete";

interface RecoveryResponse {
  ok?: boolean;
  error?: string;
  message?: string;
  resetToken?: string;
}

async function postRecoveryJson(
  endpoint: string,
  body: Record<string, string>
): Promise<RecoveryResponse> {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = (await response.json().catch(() => null)) as RecoveryResponse | null;
  if (!response.ok || !result?.ok) {
    throw new Error(result?.error ?? "Password recovery could not be completed.");
  }
  return result;
}

export default function AdminPasswordRecovery() {
  const [stage, setStage] = useState<RecoveryStage>("request");
  const [code, setCode] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function requestCode(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    setIsLoading(true);
    setMessage("");
    setError("");

    try {
      const result = await postRecoveryJson(
        "/api/admin/password-recovery/request",
        {}
      );
      setCode("");
      setResetToken("");
      setStage("verify");
      setMessage(result.message ?? "Check the configured admin recovery inbox for your code.");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "The verification email could not be sent. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function verifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setMessage("");
    setError("");

    try {
      const result = await postRecoveryJson(
        "/api/admin/password-recovery/verify",
        { code }
      );
      if (!result.resetToken) {
        throw new Error("Reset authorization could not be created. Request a new code.");
      }

      setResetToken(result.resetToken);
      setCode("");
      setStage("reset");
      setMessage("Code verified. Choose a new password.");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "The verification code could not be checked. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function resetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setMessage("");
    setError("");

    try {
      const result = await postRecoveryJson(
        "/api/admin/password-recovery/reset",
        { resetToken, newPassword, confirmPassword }
      );
      setResetToken("");
      setNewPassword("");
      setConfirmPassword("");
      setShowNewPassword(false);
      setShowConfirmPassword(false);
      setStage("complete");
      setMessage(result.message ?? "Password reset successfully. Please sign in.");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Password could not be reset. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }

  const activeStep = stage === "request" ? 1 : stage === "verify" ? 2 : 3;

  return (
    <div className="admin-login-theme">
      <div className="admin-login-backdrop" aria-hidden="true">
        <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
          <g className="admin-network-lines">
            <path d="M0 620 180 500 350 580 520 420 710 515 885 350 1080 465 1260 320 1440 390" />
            <path d="M0 730 180 500 335 700 520 420 690 710 885 350 1090 700 1260 320 1440 610" />
            <path d="M180 500 350 330 520 420 710 280 885 350 1010 170 1260 320 1370 130" />
            <path d="M335 700 520 790 690 710 885 820 1090 700 1260 790 1440 610" />
          </g>
          <g className="admin-network-points">
            <circle cx="180" cy="500" r="3" />
            <circle cx="350" cy="580" r="2.5" />
            <circle cx="350" cy="330" r="2.5" />
            <circle cx="520" cy="420" r="3" />
            <circle cx="690" cy="710" r="2.5" />
            <circle cx="710" cy="280" r="2.5" />
            <circle cx="885" cy="350" r="3" />
            <circle cx="1010" cy="170" r="2.5" />
            <circle cx="1090" cy="700" r="2.5" />
            <circle cx="1260" cy="320" r="3" />
            <circle cx="1370" cy="130" r="2.5" />
          </g>
        </svg>
      </div>

      <div className="admin-login-main">
        <section className="admin-login-card" aria-labelledby="admin-recovery-title">
          <header className="admin-login-card-header">
            <div className="admin-login-brand-mark" aria-hidden="true">BS</div>
            <div className="admin-login-brand-copy">
              <p className="admin-login-name">Bigyan Sanjyal</p>
              <h1 id="admin-recovery-title">Admin password recovery</h1>
              <p className="admin-login-subtitle">Secure Account Recovery</p>
            </div>
            <span className="admin-login-shield" aria-hidden="true"><ShieldCheck /></span>
          </header>

          <div className="admin-login-content">
            {stage !== "complete" && (
              <ol className="admin-recovery-progress" aria-label="Recovery progress">
                {["Request code", "Verify code", "New password"].map((label, index) => (
                  <li
                    key={label}
                    aria-current={activeStep === index + 1 ? "step" : undefined}
                  >
                    {index + 1}. {label}
                  </li>
                ))}
              </ol>
            )}

            {message && <p className="admin-recovery-message" role="status">{message}</p>}
            {error && <p className="admin-login-error" role="alert">{error}</p>}

            {stage === "request" && (
              <>
                <p className="admin-login-intro">
                  Recover access using the recovery inbox configured for this admin account.
                </p>
                <div className="admin-recovery-info">
                  A six-digit, one-time code will be sent to the configured admin recovery email.
                  It expires after 10 minutes.
                </div>
                <form className="admin-login-form" onSubmit={(event) => void requestCode(event)}>
                  <button className="admin-login-submit" type="submit" disabled={isLoading}>
                    {isLoading ? (
                      <span className="admin-login-spinner" aria-hidden="true" />
                    ) : (
                      <Mail aria-hidden="true" />
                    )}
                    {isLoading ? "Sending code…" : "Send verification code"}
                  </button>
                </form>
              </>
            )}

            {stage === "verify" && (
              <>
                <p className="admin-login-intro">
                  Enter the six-digit code from the configured recovery inbox.
                </p>
                <form className="admin-login-form" onSubmit={(event) => void verifyCode(event)}>
                  <div className="admin-login-field">
                    <label htmlFor="admin-recovery-code">Verification code</label>
                    <div className="admin-login-input-wrap">
                      <KeyRound aria-hidden="true" />
                      <input
                        id="admin-recovery-code"
                        name="code"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        pattern="[0-9]{6}"
                        maxLength={6}
                        value={code}
                        onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                        placeholder="000000"
                        required
                        aria-describedby="admin-recovery-code-hint"
                        disabled={isLoading}
                      />
                    </div>
                    <p className="admin-login-note" id="admin-recovery-code-hint">
                      The code is single-use and expires after 10 minutes.
                    </p>
                  </div>
                  <button className="admin-login-submit" type="submit" disabled={isLoading}>
                    {isLoading ? (
                      <span className="admin-login-spinner" aria-hidden="true" />
                    ) : (
                      <ShieldCheck aria-hidden="true" />
                    )}
                    {isLoading ? "Verifying code…" : "Verify code"}
                  </button>
                  <div className="admin-recovery-actions">
                    <button
                      type="button"
                      className="admin-recovery-secondary"
                      onClick={() => void requestCode()}
                      disabled={isLoading}
                    >
                      Resend code
                    </button>
                    <Link href="/admin/login" className="admin-login-back-button">
                      <ArrowLeft aria-hidden="true" />Return to login
                    </Link>
                  </div>
                </form>
              </>
            )}

            {stage === "reset" && (
              <>
                <p className="admin-login-intro">Choose a strong password for your admin account.</p>
                <form className="admin-login-form" onSubmit={(event) => void resetPassword(event)}>
                  <div className="admin-login-field">
                    <label htmlFor="admin-recovery-new-password">New password</label>
                    <div className="admin-login-input-wrap">
                      <LockKeyhole aria-hidden="true" />
                      <input
                        id="admin-recovery-new-password"
                        name="newPassword"
                        type={showNewPassword ? "text" : "password"}
                        autoComplete="new-password"
                        minLength={12}
                        maxLength={72}
                        value={newPassword}
                        onChange={(event) => setNewPassword(event.target.value)}
                        required
                        aria-describedby="admin-recovery-password-hint"
                        disabled={isLoading}
                      />
                      <button
                        type="button"
                        className="admin-login-password-toggle"
                        aria-label={showNewPassword ? "Hide new password" : "Show new password"}
                        aria-pressed={showNewPassword}
                        onClick={() => setShowNewPassword((visible) => !visible)}
                        disabled={isLoading}
                      >
                        {showNewPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                      </button>
                    </div>
                  </div>

                  <div className="admin-login-field">
                    <label htmlFor="admin-recovery-confirm-password">Confirm new password</label>
                    <div className="admin-login-input-wrap">
                      <LockKeyhole aria-hidden="true" />
                      <input
                        id="admin-recovery-confirm-password"
                        name="confirmPassword"
                        type={showConfirmPassword ? "text" : "password"}
                        autoComplete="new-password"
                        maxLength={256}
                        value={confirmPassword}
                        onChange={(event) => setConfirmPassword(event.target.value)}
                        required
                        disabled={isLoading}
                      />
                      <button
                        type="button"
                        className="admin-login-password-toggle"
                        aria-label={
                          showConfirmPassword
                            ? "Hide confirmation password"
                            : "Show confirmation password"
                        }
                        aria-pressed={showConfirmPassword}
                        onClick={() => setShowConfirmPassword((visible) => !visible)}
                        disabled={isLoading}
                      >
                        {showConfirmPassword ? (
                          <EyeOff aria-hidden="true" />
                        ) : (
                          <Eye aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>
                  <p className="admin-login-note" id="admin-recovery-password-hint">
                    Use at least 12 characters and no more than 72 UTF-8 bytes.
                  </p>
                  <button className="admin-login-submit" type="submit" disabled={isLoading}>
                    {isLoading ? (
                      <span className="admin-login-spinner" aria-hidden="true" />
                    ) : (
                      <ShieldCheck aria-hidden="true" />
                    )}
                    {isLoading ? "Resetting password…" : "Set new password"}
                  </button>
                  <Link href="/admin/login" className="admin-login-back-button">
                    <ArrowLeft aria-hidden="true" />Return to login
                  </Link>
                </form>
              </>
            )}

            {stage === "complete" && (
              <div className="admin-login-success" role="status" aria-live="polite">
                <span className="admin-login-success-icon"><ShieldCheck aria-hidden="true" /></span>
                <h2>Password reset complete</h2>
                <p>{message || "Your password was reset. Existing admin sessions have been signed out."}</p>
                <Link href="/admin/login" className="admin-login-back-button">
                  <ArrowLeft aria-hidden="true" />Return to login
                </Link>
              </div>
            )}

            {stage !== "complete" && stage !== "verify" && stage !== "reset" && (
              <Link href="/admin/login" className="admin-login-back-button">
                <ArrowLeft aria-hidden="true" />Return to login
              </Link>
            )}
          </div>

          <footer className="admin-login-card-footer">
            <LockKeyhole aria-hidden="true" />
            <div>
              <p>Protected admin recovery</p>
              <span>Verification codes are one-time and never shown on this page.</span>
            </div>
          </footer>
        </section>
      </div>
    </div>
  );
}

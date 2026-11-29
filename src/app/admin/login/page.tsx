"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  LockKeyhole,
  LogIn,
  Mail,
  ShieldCheck,
} from "lucide-react";
import "./login.css";

interface LoginResponse {
  ok?: boolean;
  error?: string;
}

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      const reason = new URLSearchParams(window.location.search).get("reason");
      if (reason === "inactive") {
        setError("Your admin session expired after 15 minutes of inactivity. Sign in again.");
      } else if (reason === "closed") {
        setError("Your admin session has ended. Sign in again.");
      }
      void fetch("/api/admin/session", { cache: "no-store" }).catch(() => undefined);
    });
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const result = (await response.json().catch(() => null)) as LoginResponse | null;

      if (!response.ok || !result?.ok) {
        setError(
          result?.error ??
            "Unable to sign in right now. Please try again."
        );
        return;
      }

      setAuthenticated(true);
      setPassword("");
      router.replace("/admin");
      router.refresh();
    } catch {
      setError(
        "A network error prevented sign-in. Check your connection and try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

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
        <section className="admin-login-card" aria-labelledby="admin-login-title">
          <header className="admin-login-card-header">
            <div className="admin-login-brand-mark" aria-hidden="true">
              BS
            </div>
            <div className="admin-login-brand-copy">
              <p className="admin-login-name">Bigyan Sanjyal</p>
              <h1 id="admin-login-title">Admin Control Center</h1>
              <p className="admin-login-subtitle">Secure Authentication Gate</p>
            </div>
            <span className="admin-login-shield" aria-hidden="true">
              <ShieldCheck />
            </span>
          </header>

          <div className="admin-login-content">
            {authenticated ? (
              <div className="admin-login-success" role="status" aria-live="polite">
                <span className="admin-login-success-icon">
                  <ShieldCheck aria-hidden="true" />
                </span>
                <h2>Sign-in successful</h2>
                <p>Your admin session is active.</p>
                <Link href="/" className="admin-login-back-button">
                  <ArrowLeft aria-hidden="true" />
                  Return to portfolio
                </Link>
              </div>
            ) : (
              <>
                <p className="admin-login-intro">
                  Enter your credentials to access the portfolio workspace.
                  Only authorized sessions are permitted.
                </p>

                <form className="admin-login-form" onSubmit={handleSubmit}>
                  <div className="admin-login-field">
                    <label htmlFor="admin-email">Email Address</label>
                    <div className="admin-login-input-wrap">
                      <Mail aria-hidden="true" />
                      <input
                        id="admin-email"
                        name="email"
                        type="email"
                        autoComplete="username"
                        inputMode="email"
                        placeholder="Email address"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        required
                        maxLength={254}
                        disabled={isSubmitting}
                        aria-describedby={error ? "admin-login-error" : undefined}
                      />
                    </div>
                  </div>

                  <div className="admin-login-field">
                    <label htmlFor="admin-password">Password</label>
                    <div className="admin-login-input-wrap">
                      <LockKeyhole aria-hidden="true" />
                      <input
                        id="admin-password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        placeholder="Enter your password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        required
                        maxLength={256}
                        disabled={isSubmitting}
                        aria-describedby={error ? "admin-login-error" : undefined}
                      />
                      <button
                        type="button"
                        className="admin-login-password-toggle"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        aria-pressed={showPassword}
                        onClick={() => setShowPassword((visible) => !visible)}
                        disabled={isSubmitting}
                      >
                        {showPassword ? (
                          <EyeOff aria-hidden="true" />
                        ) : (
                          <Eye aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  <Link href="/admin/forgot-password" className="admin-login-forgot">
                    Forgot password?
                  </Link>

                  {error && (
                    <p
                      id="admin-login-error"
                      className="admin-login-error"
                      role="alert"
                    >
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="admin-login-submit"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <span className="admin-login-spinner" aria-hidden="true" />
                    ) : (
                      <LogIn aria-hidden="true" />
                    )}
                    {isSubmitting ? "Authenticating..." : "Authenticate & Log In"}
                  </button>

                  <p className="admin-login-note">
                    Failed sign-in attempts are rate-limited.
                  </p>
                </form>
              </>
            )}
          </div>

          <footer className="admin-login-card-footer">
            <LockKeyhole aria-hidden="true" />
            <div>
              <p>Protected admin sign-in</p>
              <span>Unauthorized access is not permitted.</span>
            </div>
          </footer>
        </section>

        <footer className="admin-login-page-footer">
          <span>Bigyan Sanjyal</span>
          <span aria-hidden="true">·</span>
          <span>Admin access</span>
          <span aria-hidden="true">·</span>
          <Link href="/">Back to portfolio</Link>
        </footer>
      </div>
    </div>
  );
}

"use client";

import { useState, type FormEvent } from "react";
import { ChevronRight, KeyRound, ShieldCheck } from "lucide-react";
import AdminWorkspaceSidebar from "@/components/admin/AdminWorkspaceSidebar";
import "@/app/admin/dashboard.css";

interface PasswordChangeResponse {
  ok?: boolean;
  error?: string;
  message?: string;
}

export default function AdminSettings() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch("/api/admin/settings/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
      const result = (await response.json().catch(() => null)) as PasswordChangeResponse | null;
      if (!response.ok || !result?.ok) {
        throw new Error(result?.error ?? "Password could not be changed.");
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setMessage(result.message ?? "Password changed successfully.");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Password could not be changed. Please try again."
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="admin-dashboard-theme">
      <AdminWorkspaceSidebar activeItem="settings" />
      <main className="admin-main">
        <header className="admin-topbar">
          <div className="admin-breadcrumb">
            <span>Admin Control Center</span>
            <ChevronRight aria-hidden="true" />
            <strong>Settings</strong>
          </div>
          <div className="admin-live-indicator"><i />Security settings</div>
        </header>

        <section className="admin-content">
          <div className="admin-page-heading">
            <div>
              <p className="admin-eyebrow">ACCOUNT SECURITY</p>
              <h1>Settings</h1>
              <p className="admin-page-subtitle">
                Manage your administrator sign-in credentials.
              </p>
            </div>
          </div>

          <div className="admin-stack">
            <section className="admin-card">
              <div className="admin-card-heading">
                <span className="admin-stat-icon is-blue"><KeyRound aria-hidden="true" /></span>
                <div>
                  <h2>Change password</h2>
                  <p>Your new password will be securely hashed before it is saved.</p>
                </div>
              </div>

              {message && <div className="admin-alert is-success" role="status">{message}</div>}
              {error && <div className="admin-alert is-error" role="alert">{error}</div>}

              <form className="admin-stack" onSubmit={changePassword}>
                <div className="admin-form-grid">
                  <label className="admin-field admin-field-wide">
                    <span>Current password</span>
                    <input
                      type="password"
                      name="currentPassword"
                      autoComplete="current-password"
                      required
                      maxLength={256}
                      value={currentPassword}
                      onChange={(event) => setCurrentPassword(event.target.value)}
                    />
                  </label>
                  <label className="admin-field">
                    <span>New password</span>
                    <input
                      type="password"
                      name="newPassword"
                      autoComplete="new-password"
                      required
                      minLength={12}
                      maxLength={72}
                      value={newPassword}
                      onChange={(event) => setNewPassword(event.target.value)}
                      aria-describedby="admin-password-guidance"
                    />
                  </label>
                  <label className="admin-field">
                    <span>Confirm new password</span>
                    <input
                      type="password"
                      name="confirmPassword"
                      autoComplete="new-password"
                      required
                      maxLength={256}
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                    />
                  </label>
                </div>

                <p className="admin-field-help" id="admin-password-guidance">
                  Use at least 12 characters. Passwords are limited to 72 UTF-8 bytes.
                </p>

                <div className="admin-form-actions">
                  <button className="admin-button admin-button-primary" type="submit" disabled={isSaving}>
                    <ShieldCheck aria-hidden="true" />
                    {isSaving ? "Changing password…" : "Update password"}
                  </button>
                </div>
              </form>
            </section>
          </div>
        </section>
      </main>
    </div>
  );
}

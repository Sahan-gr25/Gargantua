"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Logo from "@/components/Logo";
import styles from "@/app/admin/admin.module.css";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

interface VerifiedInvite {
  name: string;
  email: string;
  expiresAt: string;
}

export default function AdminInviteAcceptForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() ?? "";

  const [invite, setInvite] = useState<VerifiedInvite | null>(null);
  const [verifying, setVerifying] = useState(true);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    if (!token) {
      setVerifyError(
        "This invitation link is missing or invalid. Please request a new invitation from an administrator."
      );
      setVerifying(false);
      return;
    }

    fetch(`${BASE_PATH}/api/admin/invite/verify?token=${encodeURIComponent(token)}`, {
      cache: "no-store",
    })
      .then(async (res) => {
        const data = (await res.json().catch(() => null)) as
          | { ok?: boolean; invite?: VerifiedInvite; error?: string }
          | null;

        if (!active) return;

        if (res.ok && data?.ok && data.invite) {
          setInvite(data.invite);
          setName(data.invite.name || "");
        } else {
          setVerifyError(
            data?.error ??
              "This invitation link is invalid, has already been used, or has expired."
          );
        }
      })
      .catch(() => {
        if (active) {
          setVerifyError("Unable to verify your invitation right now. Please try again.");
        }
      })
      .finally(() => {
        if (active) setVerifying(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/invite/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          token,
          name: name.trim(),
          password,
          confirmPassword,
        }),
      });

      const data = (await res.json().catch(() => null)) as
        | { ok?: boolean; error?: string }
        | null;

      if (!res.ok || !data?.ok) {
        setError(data?.error ?? "Unable to activate your account. Please try again.");
        setSubmitting(false);
        return;
      }

      router.replace("/admin/dashboard");
      router.refresh();
    } catch {
      setError("Network error while activating your account. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <main className={styles.page}>
      <section className={styles.card} aria-labelledby="admin-invite-heading">
        <div className={styles.brandRow}>
          <div className={styles.logoWrap}>
            <Logo variant="compact" />
          </div>
          <span className={styles.badge}>Admin Invite</span>
        </div>

        {verifying ? (
          <>
            <h1 id="admin-invite-heading" className={styles.heading}>
              Verifying Invitation
            </h1>
            <p className={styles.subheading}>
              Checking your one-time administrator invitation...
            </p>
          </>
        ) : verifyError || !invite ? (
          <>
            <h1 id="admin-invite-heading" className={styles.heading}>
              Invitation Unavailable
            </h1>
            <div
              className={styles.errorBox}
              role="alert"
              style={{ marginTop: "1.25rem" }}
            >
              {verifyError ??
                "This invitation link is invalid, has already been used, or has expired."}
            </div>
            <div className={styles.footerRow}>
              <Link href="/admin/login" className={styles.backLink}>
                &larr; Go to Admin Sign In
              </Link>
              <span className="mono">One-Time Link</span>
            </div>
          </>
        ) : (
          <>
            <h1 id="admin-invite-heading" className={styles.heading}>
              Activate Admin Account
            </h1>
            <p className={styles.subheading}>
              Create your password to finish setting up your administrator access.
            </p>

            <form className={styles.form} onSubmit={handleSubmit} noValidate>
              {error ? (
                <div className={styles.errorBox} role="alert">
                  {error}
                </div>
              ) : null}

              <div className={styles.field}>
                <label htmlFor="invite-email" className={styles.label}>
                  Invited Email
                </label>
                <input
                  id="invite-email"
                  type="email"
                  value={invite.email}
                  readOnly
                  disabled
                  className={styles.input}
                  style={{ opacity: 0.78 }}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="invite-name" className={styles.label}>
                  Full Name
                </label>
                <input
                  id="invite-name"
                  type="text"
                  required
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={submitting}
                  className={styles.input}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="invite-password" className={styles.label}>
                  Create Password
                </label>
                <div className={styles.inputWrap}>
                  <input
                    id="invite-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    placeholder="At least 8 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={submitting}
                    className={`${styles.input} ${styles.inputWithAction}`}
                  />
                  <button
                    type="button"
                    className={styles.toggleBtn}
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    disabled={submitting}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              <div className={styles.field}>
                <label htmlFor="invite-confirm" className={styles.label}>
                  Confirm Password
                </label>
                <input
                  id="invite-confirm"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={submitting}
                  className={styles.input}
                />
              </div>

              <button
                type="submit"
                className={styles.submitBtn}
                disabled={submitting}
              >
                {submitting ? "Activating account..." : "Create Password & Sign In"}
              </button>
            </form>

            <div className={styles.footerRow}>
              <Link href="/admin/login" className={styles.backLink}>
                &larr; Admin Sign In
              </Link>
              <span className="mono" style={{ fontSize: "0.75rem" }}>
                Expires {new Date(invite.expiresAt).toLocaleDateString()}
              </span>
            </div>
          </>
        )}
      </section>
    </main>
  );
}

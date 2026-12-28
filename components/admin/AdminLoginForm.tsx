"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Logo from "@/components/Logo";
import styles from "@/app/admin/admin.module.css";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export default function AdminLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    let active = true;
    fetch(`${BASE_PATH}/api/admin/me`, {
      method: "GET",
      credentials: "same-origin",
    })
      .then((res) => {
        if (active && res.ok) {
          router.replace("/admin/dashboard");
        }
      })
      .catch(() => {
        // Ignore network/config errors during initial session check
      })
      .finally(() => {
        if (active) {
          setCheckingSession(false);
        }
      });

    return () => {
      active = false;
    };
  }, [router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError("Please enter both your email and password.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(`${BASE_PATH}/api/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ email: trimmedEmail, password }),
      });

      const data = (await response.json().catch(() => null)) as
        | { ok?: boolean; error?: string }
        | null;

      if (!response.ok || !data?.ok) {
        setError(data?.error ?? "Login failed. Please check your credentials.");
        setSubmitting(false);
        return;
      }

      router.replace("/admin/dashboard");
      router.refresh();
    } catch {
      setError("Network error while contacting the server. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <main className={styles.page}>
      <section className={styles.card} aria-labelledby="admin-login-heading">
        <div className={styles.brandRow}>
          <div className={styles.logoWrap}>
            <Logo variant="compact" />
          </div>
          <span className={styles.badge}>Admin</span>
        </div>

        <h1 id="admin-login-heading" className={styles.heading}>
          Admin Sign In
        </h1>
        <p className={styles.subheading}>
          Authenticate with your administrator email and password.
        </p>

        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          {error ? (
            <div className={styles.errorBox} role="alert">
              {error}
            </div>
          ) : null}

          <div className={styles.field}>
            <label htmlFor="admin-email" className={styles.label}>
              Email address
            </label>
            <input
              id="admin-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="admin@gargantua.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={submitting || checkingSession}
              className={styles.input}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="admin-password" className={styles.label}>
              Password
            </label>
            <div className={styles.inputWrap}>
              <input
                id="admin-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting || checkingSession}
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

          <button
            type="submit"
            className={styles.submitBtn}
            disabled={submitting || checkingSession}
          >
            {checkingSession
              ? "Checking session..."
              : submitting
                ? "Signing in..."
                : "Sign In to Admin"}
          </button>
        </form>

        <div className={styles.footerRow}>
          <Link href="/" className={styles.backLink}>
            &larr; Back to website
          </Link>
          <span className="mono">Authorized Access</span>
        </div>
      </section>
    </main>
  );
}

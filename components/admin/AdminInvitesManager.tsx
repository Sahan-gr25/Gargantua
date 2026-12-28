"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import styles from "./TeamManager.module.css";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

interface AdminAccountItem {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string | null;
}

interface AdminInviteItem {
  id: string;
  name: string;
  email: string;
  invitedByEmail: string;
  status: "pending" | "accepted" | "expired" | "revoked";
  expiresAt: string;
  usedAt: string | null;
  revokedAt: string | null;
  createdAt: string | null;
}

export default function AdminInvitesManager() {
  const [admins, setAdmins] = useState<AdminAccountItem[]>([]);
  const [invites, setInvites] = useState<AdminInviteItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [latestInviteUrl, setLatestInviteUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/invites`, {
        credentials: "same-origin",
        cache: "no-store",
      });
      const data = (await res.json()) as {
        ok?: boolean;
        admins?: AdminAccountItem[];
        invites?: AdminInviteItem[];
        error?: string;
      };
      if (res.ok && data.ok) {
        setAdmins(Array.isArray(data.admins) ? data.admins : []);
        setInvites(Array.isArray(data.invites) ? data.invites : []);
      } else {
        setError(data.error ?? "Unable to load admin invitations.");
      }
    } catch {
      setError("Network error while loading admin invitations.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSendInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setLatestInviteUrl(null);
    setCopied(false);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError("Please enter the email address of the administrator to invite.");
      return;
    }

    setSending(true);
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/invites`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ name: name.trim(), email: trimmedEmail }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        emailSent?: boolean;
        inviteUrl?: string;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setError(data.error ?? "Unable to create invitation.");
        return;
      }

      if (data.emailSent) {
        setSuccess(
          `Welcome email sent to ${trimmedEmail}. The one-time link is valid for 2 days.`
        );
      } else {
        setSuccess(
          `One-time invitation created for ${trimmedEmail} (valid for 2 days). Email delivery is not configured yet — copy and share the link below.`
        );
      }

      if (data.inviteUrl) {
        setLatestInviteUrl(data.inviteUrl);
      }

      setName("");
      setEmail("");
      await loadData();
    } catch {
      setError("Network error while sending invitation.");
    } finally {
      setSending(false);
    }
  }

  async function handleCopyLink() {
    if (!latestInviteUrl) return;
    try {
      await navigator.clipboard.writeText(latestInviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setError("Unable to copy link automatically. Please select and copy it manually.");
    }
  }

  async function handleRevoke(invite: AdminInviteItem) {
    const confirmed = window.confirm(
      `Revoke the pending invitation for ${invite.email}? The link will stop working immediately.`
    );
    if (!confirmed) return;

    setError(null);
    setSuccess(null);
    setRevokingId(invite.id);
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/invites/${invite.id}`, {
        method: "DELETE",
        credentials: "same-origin",
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Unable to revoke invitation.");
        return;
      }
      setSuccess(`Revoked invitation for ${invite.email}.`);
      await loadData();
    } catch {
      setError("Network error while revoking invitation.");
    } finally {
      setRevokingId(null);
    }
  }

  return (
    <section
      className={styles.section}
      aria-labelledby="admin-invites-heading"
    >
      <div className={styles.sectionHeader}>
        <div>
          <h2 id="admin-invites-heading" className={styles.sectionTitle}>
            Admin Invitations
          </h2>
          <p className={styles.sectionLead}>
            Invite another administrator with a one-time welcome link valid for
            2 days. Once they create their password, they can sign in as an
            admin.
          </p>
        </div>
        <span
          className="mono"
          style={{ fontSize: "0.8rem", color: "var(--muted)" }}
        >
          {admins.length} admins &middot;{" "}
          {invites.filter((i) => i.status === "pending").length} pending
        </span>
      </div>

      {/* Invite Form */}
      <div className={styles.panel}>
        <div className={styles.panelHeader}>
          <h3 className={styles.panelTitle}>Invite New Administrator</h3>
          <span className={styles.hint}>One-time link &middot; Valid 2 days</span>
        </div>

        {error ? (
          <div className={styles.alertError} role="alert">
            {error}
          </div>
        ) : null}
        {success ? (
          <div className={styles.alertSuccess} role="status">
            {success}
          </div>
        ) : null}

        {latestInviteUrl ? (
          <div
            className={styles.uploadRow}
            style={{ marginBottom: "1.15rem", alignItems: "stretch" }}
          >
            <div className={styles.uploadControls}>
              <span className={styles.label}>
                One-Time Welcome Link (expires in 2 days)
              </span>
              <input
                type="text"
                readOnly
                value={latestInviteUrl}
                className={styles.input}
                onFocus={(e) => e.currentTarget.select()}
              />
            </div>
            <div style={{ display: "flex", alignItems: "flex-end" }}>
              <button
                type="button"
                className={styles.primaryBtn}
                onClick={handleCopyLink}
              >
                {copied ? "Copied!" : "Copy Link"}
              </button>
            </div>
          </div>
        ) : null}

        <form className={styles.formGrid} onSubmit={handleSendInvite}>
          <div className={styles.field}>
            <label htmlFor="inv-name" className={styles.label}>
              Full Name
            </label>
            <input
              id="inv-name"
              type="text"
              placeholder="Sahan Perera"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={sending}
              className={styles.input}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="inv-email" className={styles.label}>
              Email Address *
            </label>
            <input
              id="inv-email"
              type="email"
              required
              placeholder="newadmin@gargantua.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={sending}
              className={styles.input}
            />
          </div>

          <div className={`${styles.actionsRow} ${styles.fullSpan}`}>
            <button
              type="submit"
              className={styles.primaryBtn}
              disabled={sending}
            >
              {sending ? "Sending invitation..." : "Send Welcome Invite"}
            </button>
          </div>
        </form>
      </div>

      {/* Sent Invitations */}
      <div className={styles.panel}>
        <div className={styles.panelHeader}>
          <h3 className={styles.panelTitle}>Sent Invitations</h3>
        </div>

        {loading ? (
          <p className={styles.sectionLead}>Loading invitations...</p>
        ) : invites.length === 0 ? (
          <p className={styles.sectionLead}>
            No invitations sent yet. Use the form above to invite another
            administrator.
          </p>
        ) : (
          <div className={styles.memberList}>
            {invites.map((invite) => (
              <article key={invite.id} className={styles.memberItem}>
                <div>
                  <div className={styles.memberName}>
                    {invite.name || invite.email}
                  </div>
                  <div className={styles.memberRole}>{invite.email}</div>
                </div>

                <div className={styles.badgeRow}>
                  <span
                    className={`${styles.miniBadge} ${
                      invite.status === "accepted" || invite.status === "pending"
                        ? styles.badgeActive
                        : styles.badgeHidden
                    }`}
                  >
                    {invite.status.toUpperCase()}
                  </span>
                  <span className={styles.miniBadge}>
                    {invite.status === "accepted" && invite.usedAt
                      ? `Activated ${new Date(invite.usedAt).toLocaleDateString()}`
                      : `Expires ${new Date(invite.expiresAt).toLocaleString()}`}
                  </span>
                </div>

                {invite.status === "pending" ? (
                  <div className={styles.itemActions}>
                    <button
                      type="button"
                      className={`${styles.smallBtn} ${styles.dangerBtn}`}
                      onClick={() => handleRevoke(invite)}
                      disabled={revokingId === invite.id}
                    >
                      {revokingId === invite.id ? "Revoking..." : "Revoke Link"}
                    </button>
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Active Administrators */}
      <div className={styles.panel}>
        <div className={styles.panelHeader}>
          <h3 className={styles.panelTitle}>Administrators</h3>
        </div>

        {loading ? (
          <p className={styles.sectionLead}>Loading administrators...</p>
        ) : (
          <div className={styles.memberList}>
            {admins.map((admin) => (
              <article key={admin.id} className={styles.memberItem}>
                <div>
                  <div className={styles.memberName}>{admin.name}</div>
                  <div className={styles.memberRole}>{admin.email}</div>
                </div>

                <div className={styles.badgeRow}>
                  <span
                    className={`${styles.miniBadge} ${
                      admin.isActive ? styles.badgeActive : styles.badgeHidden
                    }`}
                  >
                    {admin.isActive ? "Active Admin" : "Inactive"}
                  </span>
                  <span className={styles.miniBadge}>
                    {admin.lastLoginAt
                      ? `Last login ${new Date(admin.lastLoginAt).toLocaleDateString()}`
                      : "No logins yet"}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

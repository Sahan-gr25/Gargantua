"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Logo from "@/components/Logo";
import ActivityLogViewer from "@/components/admin/ActivityLogViewer";
import AdminInvitesManager from "@/components/admin/AdminInvitesManager";
import ProductsManager from "@/components/admin/ProductsManager";
import ServicesManager from "@/components/admin/ServicesManager";
import TeamManager from "@/components/admin/TeamManager";
import styles from "@/app/admin/admin.module.css";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: string;
  lastLoginAt: string | null;
}

export default function AdminDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [signingOut, setSigningOut] = useState(false);
  const [activeTab, setActiveTab] = useState<
    "team" | "services" | "products" | "invites" | "activity"
  >("team");

  useEffect(() => {
    let active = true;

    fetch(`${BASE_PATH}/api/admin/me`, {
      method: "GET",
      credentials: "same-origin",
    })
      .then(async (res) => {
        if (!res.ok) {
          if (active) {
            router.replace("/admin/login");
          }
          return;
        }
        const data = (await res.json()) as {
          ok?: boolean;
          user?: AdminUser;
        };
        if (active && data.ok && data.user) {
          setUser(data.user);
        } else if (active) {
          router.replace("/admin/login");
        }
      })
      .catch(() => {
        if (active) {
          router.replace("/admin/login");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [router]);

  async function handleLogout() {
    setSigningOut(true);
    try {
      await fetch(`${BASE_PATH}/api/admin/logout`, {
        method: "POST",
        credentials: "same-origin",
      });
    } finally {
      router.replace("/admin/login");
      router.refresh();
    }
  }

  if (loading || !user) {
    return (
      <main className={styles.page}>
        <section className={styles.card}>
          <p className={styles.subheading}>Verifying administrator session...</p>
        </section>
      </main>
    );
  }

  const formattedLastLogin = user.lastLoginAt
    ? new Date(user.lastLoginAt).toLocaleString()
    : "Current session";

  return (
    <div className={styles.dashboardShell}>
      <header className={styles.topbar}>
        <div className={styles.topbarInner}>
          <div className={styles.logoWrap}>
            <Logo variant="compact" />
          </div>

          <div className={styles.topbarRight}>
            <span className={styles.userChip}>{user.email}</span>
            <Link href="/" className={styles.ghostBtn}>
              View Site
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              disabled={signingOut}
              className={styles.ghostBtn}
            >
              {signingOut ? "Signing out..." : "Sign Out"}
            </button>
          </div>
        </div>
      </header>

      <main className={styles.dashboardMain}>
        <div className={styles.welcomeBlock}>
          <span className={styles.badge}>Admin Console</span>
          <h1 className={styles.heading} style={{ marginTop: "0.75rem" }}>
            Welcome, {user.name}
          </h1>
          <p className={styles.subheading}>
            Manage your website team members and official services.
          </p>
        </div>

        <div className={styles.grid}>
          <article className={styles.statCard}>
            <div className={styles.statLabel}>Signed-In Account</div>
            <div className={styles.statValue}>{user.email}</div>
            <p className={styles.statMeta}>Role: {user.role.toUpperCase()}</p>
          </article>

          <article className={styles.statCard}>
            <div className={styles.statLabel}>Last Login</div>
            <div className={styles.statValue}>{formattedLastLogin}</div>
            <p className={styles.statMeta}>User ID: {user.id}</p>
          </article>
        </div>

        <div className={styles.tabBar} role="tablist" aria-label="Admin sections">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "team"}
            className={`${styles.tabBtn} ${
              activeTab === "team" ? styles.tabBtnActive : ""
            }`}
            onClick={() => setActiveTab("team")}
          >
            Team Members
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "services"}
            className={`${styles.tabBtn} ${
              activeTab === "services" ? styles.tabBtnActive : ""
            }`}
            onClick={() => setActiveTab("services")}
          >
            Official Services
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "products"}
            className={`${styles.tabBtn} ${
              activeTab === "products" ? styles.tabBtnActive : ""
            }`}
            onClick={() => setActiveTab("products")}
          >
            Products
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "invites"}
            className={`${styles.tabBtn} ${
              activeTab === "invites" ? styles.tabBtnActive : ""
            }`}
            onClick={() => setActiveTab("invites")}
          >
            Admin Invites
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "activity"}
            className={`${styles.tabBtn} ${
              activeTab === "activity" ? styles.tabBtnActive : ""
            }`}
            onClick={() => setActiveTab("activity")}
          >
            Activity Log
          </button>
        </div>

        {activeTab === "team" ? (
          <TeamManager />
        ) : activeTab === "services" ? (
          <ServicesManager />
        ) : activeTab === "products" ? (
          <ProductsManager />
        ) : activeTab === "invites" ? (
          <AdminInvitesManager />
        ) : (
          <ActivityLogViewer />
        )}
      </main>
    </div>
  );
}

"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  ACTIVITY_CATEGORIES,
  ACTIVITY_CATEGORY_LABELS,
  type ActivityFilterCategory,
  type AdminActivityDTO,
} from "@/lib/admin-activity-types";
import styles from "./TeamManager.module.css";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export default function ActivityLogViewer() {
  const [activities, setActivities] = useState<AdminActivityDTO[]>([]);
  const [total, setTotal] = useState(0);
  const [category, setCategory] = useState<ActivityFilterCategory>("all");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadActivities = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (category !== "all") params.set("category", category);
      if (searchQuery) params.set("search", searchQuery);
      params.set("limit", "100");

      const res = await fetch(
        `${BASE_PATH}/api/admin/activities?${params.toString()}`,
        {
          credentials: "same-origin",
          cache: "no-store",
        }
      );
      const data = (await res.json()) as {
        ok?: boolean;
        total?: number;
        activities?: AdminActivityDTO[];
        error?: string;
      };

      if (res.ok && data.ok && Array.isArray(data.activities)) {
        setActivities(data.activities);
        setTotal(typeof data.total === "number" ? data.total : data.activities.length);
      } else {
        setError(data.error ?? "Unable to load activity log.");
      }
    } catch {
      setError("Network error while loading activity log.");
    } finally {
      setLoading(false);
    }
  }, [category, searchQuery]);

  useEffect(() => {
    loadActivities();
  }, [loadActivities]);

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearchQuery(searchInput.trim());
  }

  return (
    <section
      className={styles.section}
      aria-labelledby="activity-log-heading"
    >
      <div className={styles.sectionHeader}>
        <div>
          <h2 id="activity-log-heading" className={styles.sectionTitle}>
            Admin Activity Log
          </h2>
          <p className={styles.sectionLead}>
            Complete audit record of administrator sign-ins, invitations, and
            content changes with administrator details.
          </p>
        </div>
        <span
          className="mono"
          style={{ fontSize: "0.8rem", color: "var(--muted)" }}
        >
          {total} recorded {total === 1 ? "activity" : "activities"}
        </span>
      </div>

      <div className={styles.panel}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "1rem",
            marginBottom: "1.25rem",
          }}
        >
          {/* Category Filters */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
            {ACTIVITY_CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={styles.smallBtn}
                  style={
                    active
                      ? {
                          background:
                            "linear-gradient(120deg, #e4e5e7 0%, #c0c0c0 100%)",
                          color: "#090a0c",
                          borderColor: "rgba(228, 229, 231, 0.4)",
                          fontWeight: 600,
                        }
                      : undefined
                  }
                >
                  {ACTIVITY_CATEGORY_LABELS[cat]}
                </button>
              );
            })}
          </div>

          {/* Search & Refresh */}
          <form
            onSubmit={handleSearchSubmit}
            style={{
              display: "flex",
              gap: "0.65rem",
              flexWrap: "wrap",
              alignItems: "center",
            }}
          >
            <input
              type="search"
              placeholder="Search by admin name, email, or action..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className={styles.input}
              style={{ flex: 1, minWidth: 220 }}
            />
            <button type="submit" className={styles.primaryBtn}>
              Search
            </button>
            {searchQuery ? (
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={() => {
                  setSearchInput("");
                  setSearchQuery("");
                }}
              >
                Clear
              </button>
            ) : null}
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={loadActivities}
              disabled={loading}
            >
              {loading ? "Refreshing..." : "Refresh"}
            </button>
          </form>
        </div>

        {error ? (
          <div className={styles.alertError} role="alert">
            {error}
          </div>
        ) : null}

        {loading ? (
          <p className={styles.sectionLead}>Loading activity records...</p>
        ) : activities.length === 0 ? (
          <p className={styles.sectionLead}>
            No activities found for the selected filter yet. Actions performed
            by administrators will appear here automatically.
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {activities.map((item) => (
              <article
                key={item.id}
                className={styles.memberItem}
                style={{ gap: "0.6rem" }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    gap: "0.75rem",
                    flexWrap: "wrap",
                  }}
                >
                  <div>
                    <div className={styles.memberName}>{item.summary}</div>
                    <div className={styles.memberRole} style={{ marginTop: "0.2rem" }}>
                      By <strong style={{ color: "var(--polished)" }}>{item.adminName}</strong>{" "}
                      ({item.adminEmail})
                    </div>
                  </div>
                  <span
                    className="mono"
                    style={{ fontSize: "0.75rem", color: "var(--muted)" }}
                  >
                    {new Date(item.createdAt).toLocaleString()}
                  </span>
                </div>

                <div className={styles.badgeRow}>
                  <span className={`${styles.miniBadge} ${styles.badgeActive}`}>
                    {ACTIVITY_CATEGORY_LABELS[item.category] ?? item.category}
                  </span>
                  <span className={styles.miniBadge}>{item.action}</span>
                  {item.targetLabel ? (
                    <span className={styles.miniBadge}>
                      Target: {item.targetLabel}
                    </span>
                  ) : null}
                  {item.ipAddress ? (
                    <span className={styles.miniBadge}>
                      IP: {item.ipAddress}
                    </span>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

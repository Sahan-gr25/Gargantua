"use client";

import { useEffect, useMemo, useState } from "react";
import Reveal from "@/components/Reveal";
import TeamMemberCard from "@/components/TeamMemberCard";
import type { TeamMemberDTO } from "@/lib/team-member";
import styles from "./Team.module.css";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export default function Team() {
  const [members, setMembers] = useState<TeamMemberDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDepartment, setSelectedDepartment] = useState<string>("All");

  useEffect(() => {
    let active = true;
    fetch(`${BASE_PATH}/api/team`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return;
        const data = (await res.json()) as {
          ok?: boolean;
          members?: TeamMemberDTO[];
        };
        if (active && data.ok && Array.isArray(data.members)) {
          setMembers(data.members);
        }
      })
      .catch(() => {
        // Gracefully handle offline / static export mode
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const departments = useMemo(() => {
    const unique = Array.from(new Set(members.map((m) => m.department)));
    return unique.length > 1 ? ["All", ...unique] : [];
  }, [members]);

  const filtered = useMemo(() => {
    if (selectedDepartment === "All") return members;
    return members.filter((m) => m.department === selectedDepartment);
  }, [members, selectedDepartment]);

  return (
    <section id="team" className="section">
      <div className="container">
        <div className={styles.header}>
          <div className={styles.intro}>
            <Reveal>
              <span className="eyebrow">07 — Our Team</span>
              <h2 className="section-title">
                The minds engineering{" "}
                <span className="grad">Gargantua</span>
              </h2>
              <p className="section-lead">
                FinTech engineers, architects, designers, and strategists building
                dependable financial software with precision.
              </p>
            </Reveal>
          </div>

          {departments.length > 0 ? (
            <div
              className={styles.filters}
              role="group"
              aria-label="Filter team by department"
            >
              {departments.map((dept) => {
                const isActive = selectedDepartment === dept;
                return (
                  <button
                    key={dept}
                    type="button"
                    aria-pressed={isActive}
                    className={`${styles.filterBtn} ${
                      isActive ? styles.filterBtnActive : ""
                    }`}
                    onClick={() => setSelectedDepartment(dept)}
                  >
                    {dept}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>

        <p className="sr-only" role="status" aria-live="polite">
          {loading
            ? "Loading team profiles"
            : `${filtered.length} team ${
                filtered.length === 1 ? "member" : "members"
              } shown`}
        </p>

        {loading ? (
          <div className={styles.stateBox} aria-hidden="true">
            <span className={styles.statePulse} />
            Loading team profiles...
          </div>
        ) : filtered.length === 0 ? (
          <div className={styles.stateBox}>
            Our team profiles are coming soon.
          </div>
        ) : (
          <div className={styles.grid}>
            {filtered.map((member) => (
              <TeamMemberCard key={member.id} member={member} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

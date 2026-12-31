"use client";

import { useEffect, useMemo, useState } from "react";
import Reveal from "@/components/Reveal";
import TeamMemberCard from "@/components/TeamMemberCard";
import type { TeamMemberDTO } from "@/lib/team-member";
import { TEAM_STATUS_EVENT, type TeamStatusDetail } from "@/lib/team-status";
import styles from "./Team.module.css";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

function reportTeamStatus(hasTeam: boolean) {
  window.dispatchEvent(
    new CustomEvent<TeamStatusDetail>(TEAM_STATUS_EVENT, { detail: { hasTeam } })
  );
}

export default function Team() {
  const [members, setMembers] = useState<TeamMemberDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDepartment, setSelectedDepartment] = useState<string>("All");

  useEffect(() => {
    let active = true;
    let reported = false;
    const report = (hasTeam: boolean) => {
      if (!active || reported) return;
      reported = true;
      reportTeamStatus(hasTeam);
    };

    fetch(`${BASE_PATH}/api/team`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return;
        const data = (await res.json()) as {
          ok?: boolean;
          members?: TeamMemberDTO[];
        };
        if (active && data.ok && Array.isArray(data.members)) {
          setMembers(data.members);
          report(data.members.length > 0);
        }
      })
      .catch(() => {
        report(false);
      })
      .finally(() => {
        if (active) {
          setLoading(false);
          report(false);
        }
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

  // Don't publish an empty "coming soon" placeholder: hide the whole section
  // (and its nav links via TEAM_STATUS_EVENT) until real team members exist.
  if (loading || members.length === 0) return null;

  return (
    <section id="team" className="section">
      <div className="container">
        <div className={styles.header}>
          <div className={styles.intro}>
            <Reveal>
              <span className="eyebrow">05 — Our Team</span>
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
          {`${filtered.length} team ${
            filtered.length === 1 ? "member" : "members"
          } shown`}
        </p>

        <div className={styles.grid}>
          {filtered.map((member) => (
            <TeamMemberCard key={member.id} member={member} />
          ))}
        </div>
      </div>
    </section>
  );
}

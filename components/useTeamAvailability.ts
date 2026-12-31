"use client";

import { useEffect, useState } from "react";
import { TEAM_STATUS_EVENT, type TeamStatusDetail } from "@/lib/team-status";

/**
 * Tracks whether the public Team section has any real members to show.
 * Defaults to false so empty placeholders never appear in the navigation.
 */
export function useTeamAvailability(): boolean {
  const [hasTeam, setHasTeam] = useState(false);

  useEffect(() => {
    const onStatus = (event: Event) => {
      const detail = (event as CustomEvent<TeamStatusDetail>).detail;
      setHasTeam(Boolean(detail?.hasTeam));
    };
    window.addEventListener(TEAM_STATUS_EVENT, onStatus);
    return () => window.removeEventListener(TEAM_STATUS_EVENT, onStatus);
  }, []);

  return hasTeam;
}

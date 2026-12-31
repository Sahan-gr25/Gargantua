"use client";

import { navLinks } from "@/lib/content";
import { useTeamAvailability } from "./useTeamAvailability";

export default function FooterExploreLinks() {
  const hasTeam = useTeamAvailability();
  const links = hasTeam ? navLinks : navLinks.filter((link) => link.href !== "#team");

  return (
    <ul>
      {links.map((link) => (
        <li key={link.href}>
          <a href={link.href}>{link.label}</a>
        </li>
      ))}
    </ul>
  );
}

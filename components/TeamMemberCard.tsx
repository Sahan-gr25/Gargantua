"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { TeamMemberDTO } from "@/lib/team-member";
import styles from "./TeamMemberCard.module.css";

interface TeamMemberCardProps {
  member: TeamMemberDTO;
}

function LinkedInIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M19 3A2 2 0 0 1 21 5V19A2 2 0 0 1 19 21H5A2 2 0 0 1 3 19V5A2 2 0 0 1 5 3H19M18.5 18.5V13.2A3.26 3.26 0 0 0 15.24 9.94C14.39 9.94 13.4 10.46 12.92 11.24V10.13H10.13V18.5H12.92V13.57C12.92 12.8 13.54 12.17 14.31 12.17A1.4 1.4 0 0 1 15.71 13.57V18.5H18.5M6.88 8.56A1.68 1.68 0 0 0 8.56 6.88C8.56 5.95 7.81 5.19 6.88 5.19A1.69 1.69 0 0 0 5.19 6.88C5.19 7.81 5.95 8.56 6.88 8.56M8.27 18.5V10.13H5.5V18.5H8.27Z" />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2A10 10 0 0 0 2 12C2 16.42 4.87 20.17 8.84 21.5C9.34 21.58 9.5 21.27 9.5 21C9.5 20.77 9.5 20.14 9.5 19.31C6.73 19.91 6.14 17.97 6.14 17.97C5.68 16.81 5.03 16.5 5.03 16.5C4.12 15.88 5.1 15.9 5.1 15.9C6.1 15.97 6.63 16.93 6.63 16.93C7.5 18.45 8.97 18 9.54 17.76C9.63 17.11 9.89 16.67 10.17 16.42C7.95 16.17 5.62 15.31 5.62 11.5C5.62 10.39 6 9.5 6.65 8.79C6.55 8.54 6.2 7.5 6.75 6.15C6.75 6.15 7.59 5.88 9.5 7.17C10.29 6.95 11.15 6.84 12 6.84C12.85 6.84 13.71 6.95 14.5 7.17C16.41 5.88 17.25 6.15 17.25 6.15C17.8 7.5 17.45 8.54 17.35 8.79C18 9.5 18.38 10.39 18.38 11.5C18.38 15.32 16.04 16.16 13.81 16.41C14.17 16.72 14.5 17.33 14.5 18.26C14.5 19.6 14.5 20.68 14.5 21C14.5 21.27 14.66 21.59 15.17 21.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2Z" />
    </svg>
  );
}

function GlobeIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" />
      <path d="M2.5 12h19M12 2.5a15 15 0 0 1 0 19M12 2.5a15 15 0 0 0 0 19" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  );
}

export default function TeamMemberCard({ member }: TeamMemberCardProps) {
  const [open, setOpen] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);
  const titleId = `member-modal-${member.slug}`;

  useEffect(() => {
    if (!open) return;
    const modal = modalRef.current;
    const trigger =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    modal?.focus({ preventScroll: true });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        return;
      }
      if (e.key !== "Tab" || !modal) return;
      const focusables = Array.from(
        modal.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.offsetParent !== null);
      if (focusables.length === 0) {
        e.preventDefault();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      if (e.shiftKey) {
        if (active === first || active === modal || !modal.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else if (active === last || !modal.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, [open]);

  const visibleExpertise = member.expertise.slice(0, 4);
  const extraCount = Math.max(0, member.expertise.length - visibleExpertise.length);

  return (
    <>
      <article
        className={`${styles.card} ${member.isFeatured ? styles.cardFeatured : ""}`}
      >
        <div className={styles.mediaWrap}>
          <img
            src={member.profileImage}
            alt={`${member.fullName} — ${member.jobTitle}`}
            className={styles.photo}
            loading="lazy"
            decoding="async"
          />
          <div className={styles.mediaOverlay} aria-hidden="true" />
          <div className={styles.badges}>
            <span className={styles.deptPill}>{member.department}</span>
            {member.isFeatured ? (
              <span className={styles.featuredPill}>Featured</span>
            ) : null}
          </div>
        </div>

        <div className={styles.body}>
          <h3 className={styles.name}>{member.fullName}</h3>
          <p className={styles.title}>{member.jobTitle}</p>
          <p className={styles.bio}>{member.shortBio}</p>

          {visibleExpertise.length > 0 ? (
            <div className={styles.tags} aria-label="Expertise">
              {visibleExpertise.map((skill) => (
                <span key={skill} className={styles.tag}>
                  {skill}
                </span>
              ))}
              {extraCount > 0 ? (
                <span className={styles.tag}>+{extraCount}</span>
              ) : null}
            </div>
          ) : null}

          <div className={styles.footer}>
            <div className={styles.socials}>
              {member.socialLinks.linkedin ? (
                <a
                  href={member.socialLinks.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.socialLink}
                  aria-label={`${member.fullName} on LinkedIn`}
                >
                  <LinkedInIcon />
                </a>
              ) : null}
              {member.socialLinks.github ? (
                <a
                  href={member.socialLinks.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.socialLink}
                  aria-label={`${member.fullName} on GitHub`}
                >
                  <GitHubIcon />
                </a>
              ) : null}
              {member.socialLinks.portfolio ? (
                <a
                  href={member.socialLinks.portfolio}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.socialLink}
                  aria-label={`${member.fullName}'s portfolio`}
                >
                  <GlobeIcon />
                </a>
              ) : null}
              {member.email ? (
                <a
                  href={`mailto:${member.email}`}
                  className={styles.socialLink}
                  aria-label={`Email ${member.fullName}`}
                >
                  <MailIcon />
                </a>
              ) : null}
            </div>

            <button
              type="button"
              className={styles.profileBtn}
              aria-haspopup="dialog"
              onClick={() => setOpen(true)}
            >
              Profile &rarr;
            </button>
          </div>
        </div>
      </article>

      {open
        ? createPortal(
            <div
              className={styles.modalBackdrop}
              onClick={(e) => {
                if (e.target === e.currentTarget) setOpen(false);
              }}
            >
          <div
            ref={modalRef}
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
          >
            <button
              type="button"
              className={styles.modalClose}
              onClick={() => setOpen(false)}
              aria-label="Close profile"
            >
              &times;
            </button>

            <div className={styles.modalHeader}>
              <img
                src={member.profileImage}
                alt={member.fullName}
                className={styles.modalAvatar}
              />
              <div>
                <span className={styles.deptPill}>{member.department}</span>
                <h3
                  id={titleId}
                  className={styles.name}
                  style={{ marginTop: "0.55rem", fontSize: "1.55rem" }}
                >
                  {member.fullName}
                </h3>
                <p className={styles.title}>{member.jobTitle}</p>
              </div>
            </div>

            {member.experience || member.education ? (
              <div className={styles.modalMetaRow}>
                {member.experience ? (
                  <div className={styles.metaBox}>
                    <div className={styles.metaLabel}>Experience</div>
                    <div className={styles.metaValue}>{member.experience}</div>
                  </div>
                ) : null}
                {member.education ? (
                  <div className={styles.metaBox}>
                    <div className={styles.metaLabel}>Education</div>
                    <div className={styles.metaValue}>{member.education}</div>
                  </div>
                ) : null}
              </div>
            ) : null}

            <div className={styles.modalSection}>
              <h4 className={styles.modalSectionTitle}>Biography</h4>
              <p className={styles.modalParagraph}>
                {member.biography || member.shortBio}
              </p>
            </div>

            {member.responsibilities.length > 0 ? (
              <div className={styles.modalSection}>
                <h4 className={styles.modalSectionTitle}>Key Responsibilities</h4>
                <ul className={styles.respList}>
                  {member.responsibilities.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            {member.expertise.length > 0 ? (
              <div className={styles.modalSection}>
                <h4 className={styles.modalSectionTitle}>Core Expertise</h4>
                <div className={styles.tags}>
                  {member.expertise.map((skill) => (
                    <span key={skill} className={styles.tag}>
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            <div className={styles.footer}>
              <div className={styles.socials}>
                {member.socialLinks.linkedin ? (
                  <a
                    href={member.socialLinks.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.socialLink}
                    aria-label={`${member.fullName} on LinkedIn`}
                  >
                    <LinkedInIcon />
                  </a>
                ) : null}
                {member.socialLinks.github ? (
                  <a
                    href={member.socialLinks.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.socialLink}
                    aria-label={`${member.fullName} on GitHub`}
                  >
                    <GitHubIcon />
                  </a>
                ) : null}
                {member.socialLinks.portfolio ? (
                  <a
                    href={member.socialLinks.portfolio}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.socialLink}
                    aria-label={`${member.fullName}'s portfolio`}
                  >
                    <GlobeIcon />
                  </a>
                ) : null}
                {member.email ? (
                  <a
                    href={`mailto:${member.email}`}
                    className={styles.socialLink}
                    aria-label={`Email ${member.fullName}`}
                  >
                    <MailIcon />
                  </a>
                ) : null}
              </div>
              {member.email ? (
                <a href={`mailto:${member.email}`} className={styles.modalEmail}>
                  {member.email}
                </a>
              ) : null}
            </div>
          </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}

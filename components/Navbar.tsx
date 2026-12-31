"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Logo from "./Logo";
import { navLinks, site } from "@/lib/content";
import { useTeamAvailability } from "./useTeamAvailability";

export default function Navbar() {
  const hasTeam = useTeamAvailability();
  const visibleLinks = useMemo(
    () => (hasTeam ? navLinks : navLinks.filter((link) => link.href !== "#team")),
    [hasTeam]
  );
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("");
  const [progress, setProgress] = useState(0);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => setOpen(false), []);

  /* Scrolled state + reading progress (single rAF-throttled listener) */
  useEffect(() => {
    let ticking = false;
    const update = () => {
      ticking = false;
      const y = window.scrollY;
      setScrolled(y > 24);
      if (y < 120) setActive("");
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(y / max, 1) : 0);
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    const onHeroReset = () => {
      setActive("");
      setScrolled(false);
      setProgress(0);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    window.addEventListener("gargantua:hero-reset", onHeroReset);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("gargantua:hero-reset", onHeroReset);
    };
  }, []);

  /* Scroll-spy: highlight the section currently in view */
  useEffect(() => {
    const sections = visibleLinks
      .map((link) => document.getElementById(link.href.replace("#", "")))
      .filter((el): el is HTMLElement => el !== null);
    if (sections.length === 0 || typeof IntersectionObserver === "undefined") return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      },
      { rootMargin: "-40% 0px -52% 0px", threshold: 0 }
    );
    sections.forEach((section) => io.observe(section));
    return () => io.disconnect();
  }, [visibleLinks]);

  /* Full-screen mobile menu: Escape closes + restores focus, body scroll locks,
     and the menu closes itself if the viewport grows to desktop size */
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    menuRef.current?.querySelector<HTMLAnchorElement>("a")?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
      if (event.key === "Tab") {
        const links = Array.from(menuRef.current?.querySelectorAll<HTMLElement>("a[href]") ?? []);
        const controls = [toggleRef.current, ...links].filter((el): el is HTMLElement => el !== null);
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    const onResize = () => {
      // Matches the `max-width: 1080px` breakpoint in globals.css where the
      // desktop nav links collapse into the mobile drawer.
      if (window.innerWidth > 1080) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  return (
    <header className={`nav ${scrolled ? "is-scrolled" : ""} ${open ? "is-open" : ""}`}>
      <div className="nav-progress" aria-hidden="true">
        <span style={{ transform: `scaleX(${progress})` }} />
      </div>

      <div className="container nav-inner">
        <a
          href="#top"
          className="nav-brand"
          aria-label="Gargantua Software Solutions — home"
          onClick={close}
        >
          <Logo id="nav-logo" />
        </a>

        <nav className="nav-links" aria-label="Primary">
          {visibleLinks.map((link) => {
            const id = link.href.replace("#", "");
            const isActive = active === id;
            return (
              <a
                key={link.href}
                href={link.href}
                className={isActive ? "is-active" : undefined}
                aria-current={isActive ? "true" : undefined}
                onClick={close}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        <div className="nav-actions">
          <a href="#contact" className="btn btn-primary btn-sm nav-cta" onClick={close}>
            Contact us
          </a>
          <button
            ref={toggleRef}
            type="button"
            className="nav-toggle"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((value) => !value)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </div>

      <div ref={menuRef} id="mobile-menu" className="nav-mobile" hidden={!open}>
        <nav className="nav-mobile-links" aria-label="Mobile primary">
          {visibleLinks.map((link, i) => {
            const id = link.href.replace("#", "");
            return (
              <a
                key={link.href}
                href={link.href}
                className={active === id ? "is-active" : undefined}
                aria-current={active === id ? "true" : undefined}
                style={{ "--i": i } as CSSProperties}
                onClick={close}
              >
                <span className="nav-mobile-idx mono" aria-hidden="true">
                  0{i + 1}
                </span>
                {link.label}
              </a>
            );
          })}
        </nav>

        <div className="nav-mobile-foot">
          <a
            href="#contact"
            className="btn btn-primary btn-block"
            style={{ "--i": visibleLinks.length } as CSSProperties}
            onClick={close}
          >
            Contact us
          </a>
          <div className="nav-mobile-meta">
            <a href={`mailto:${site.email}`}>{site.email}</a>
            <span>{site.location}</span>
          </div>
        </div>
      </div>
    </header>
  );
}

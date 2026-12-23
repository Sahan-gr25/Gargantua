"use client";

import { useEffect, useRef, useState } from "react";
import Icon from "../Icons";
import { pillars } from "@/lib/content";

const N = pillars.length;

const smooth = (x: number) => {
  const c = Math.min(Math.max(x, 0), 1);
  return c * c * (3 - 2 * c);
};

export default function About() {
  const sectionRef = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const [reduced, setReduced] = useState(false);

  /* Respect prefers-reduced-motion: fall back to a static stacked layout */
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduced(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  /* Pinned scroll chapters: drives --p (0..1) + per-chapter fades in rAF */
  useEffect(() => {
    const section = sectionRef.current;
    const pin = pinRef.current;
    if (!section || !pin) return;

    const chapters = Array.from(pin.querySelectorAll<HTMLElement>(".chapter"));
    const dots = Array.from(pin.querySelectorAll<HTMLElement>(".chapter-dot"));
    const counter = pin.querySelector<HTMLElement>(".chapter-count");
    const bar = pin.querySelector<HTMLElement>(".chapter-bar > span");

    if (reduced) {
      section.style.setProperty("--p", "0.35");
      section.style.setProperty("--wordy", "0px");
      section.style.setProperty("--wordx", "0px");
      section.style.setProperty("--ringa", "0.95");
      section.style.setProperty("--ringrot", "24deg");
      section.style.setProperty("--stary", "-55px");
      chapters.forEach((ch) => {
        ch.style.opacity = "1";
        ch.style.transform = "none";
      });
      return;
    }

    let raf = 0;
    let last = -1;
    let lastIdx = -1;
    let inView = false;

    const render = () => {
      raf = 0;
      const rect = section.getBoundingClientRect();
      const total = section.offsetHeight - window.innerHeight;
      const p = total > 0 ? Math.min(Math.max(-rect.top / total, 0), 1) : 0;
      if (Math.abs(p - last) < 0.0004) return;
      last = p;
      section.style.setProperty("--p", p.toFixed(4));
      section.style.setProperty("--wordy", `${((p - 0.35) * -180).toFixed(1)}px`);
      section.style.setProperty("--wordx", `${((p - 0.35) * -40).toFixed(1)}px`);
      section.style.setProperty("--ringa", (0.86 + p * 0.26).toFixed(3));
      section.style.setProperty("--ringrot", `${(p * 70).toFixed(1)}deg`);
      section.style.setProperty("--stary", `${(p * -150).toFixed(1)}px`);

      const pp = p * N;
      chapters.forEach((ch, i) => {
        const enter = i === 0 ? 1 : smooth((pp - (i - 0.06)) / 0.2);
        const exit = i === N - 1 ? 0 : smooth((pp - (i + 0.84)) / 0.2);
        const o = Math.max(0, Math.min(1, enter * (1 - exit)));
        const ty = (1 - enter) * 42 - exit * 42;
        ch.style.opacity = o.toFixed(3);
        ch.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0)`;
        ch.style.pointerEvents = o > 0.5 ? "auto" : "none";
      });

      const idx = Math.min(N - 1, Math.floor(pp));
      if (idx !== lastIdx) {
        lastIdx = idx;
        dots.forEach((dot, i) => dot.classList.toggle("is-active", i === idx));
        if (counter) counter.textContent = `0${idx + 1} / 0${N}`;
      }
      if (bar) bar.style.transform = `scaleX(${p.toFixed(4)})`;
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(render);
    };

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0].isIntersecting;
        if (inView) {
          last = -1;
          schedule();
        }
      },
      { rootMargin: "15% 0px 15% 0px" }
    );
    io.observe(section);

    const onScroll = () => {
      if (inView) schedule();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    render();

    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [reduced]);

  return (
    <section
      id="about"
      ref={sectionRef}
      className={`manifesto ${reduced ? "is-static" : ""}`}
      aria-label="Who we are"
    >
      <div className="manifesto-pin" ref={pinRef}>
        <div className="manifesto-stage">
          <div className="manifesto-bg" aria-hidden="true">
            <span className="manifesto-word">GARGANTUA</span>
            <span className="manifesto-ring manifesto-ring-a" />
            <span className="manifesto-ring manifesto-ring-b" />
            <span className="manifesto-star manifesto-star-a">✦</span>
            <span className="manifesto-star manifesto-star-b">✦</span>
          </div>
          <div className="manifesto-vignette" aria-hidden="true" />

          <div className="container manifesto-inner">
            <header className="manifesto-top">
              <span className="eyebrow">01 — Who we are</span>
              <p className="manifesto-note">
                A full-stack product studio turning ambitious ideas into fast,
                beautiful, reliable software. Named after the largest black hole
                we know — because the right product doesn&apos;t chase attention,
                it creates its own gravity.
              </p>
            </header>

            <div className="chapters">
              {pillars.map((pillar, i) => (
                <article className="chapter" key={pillar.number} data-chapter={i}>
                  <span className="chapter-num mono">
                    Chapter 0{i + 1} / 0{N}
                  </span>
                  <h2 className="chapter-title">{pillar.title}</h2>
                  <p className="chapter-sub">{pillar.subtitle}</p>
                  <p className="chapter-desc">{pillar.description}</p>
                </article>
              ))}
            </div>

            <footer className="manifesto-bottom">
              <a href="#process" className="text-link manifesto-link">
                See how we work
                <Icon name="arrowRight" size={18} />
              </a>
              <div className="chapter-rail" aria-hidden="true">
                {pillars.map((pillar, i) => (
                  <span
                    className={`chapter-dot ${i === 0 ? "is-active" : ""}`}
                    key={pillar.number}
                  />
                ))}
                <span className="chapter-count mono">
                  01 / 0{N}
                </span>
              </div>
              <span className="mono manifesto-scroll" aria-hidden="true">
                Keep scrolling
              </span>
            </footer>
          </div>

          <div className="chapter-bar" aria-hidden="true">
            <span />
          </div>
        </div>
      </div>
    </section>
  );
}

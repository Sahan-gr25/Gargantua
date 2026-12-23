"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  INTRO_DURATION,
  INTRO_HANDOFF_TIME,
  sceneControls,
} from "@/lib/sceneControls";

const LEAVE_DURATION_MS = 900;

type Phase = "active" | "leaving" | "done";

export default function IntroOverlay() {
  const [phase, setPhase] = useState<Phase>("active");
  const [isHandoff, setIsHandoff] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);

  const finishedRef = useRef(false);
  const handoffRef = useRef(false);
  const readyRef = useRef(false);
  const lastSecRef = useRef(5);

  const clockTimeRef = useRef<HTMLElement>(null);
  const clockWrapRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const progressFillRef = useRef<HTMLSpanElement>(null);
  const skipBtnRef = useRef<HTMLButtonElement>(null);

  const restoreScrollTarget = useCallback(() => {
    const hash = window.location.hash;
    if (hash && hash.length > 1) {
      // Preserve intentional deep-link navigation (e.g. /#lab, /#contact)
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: "smooth" });
        return;
      }
    }
    // Normal fresh visit: always land cleanly at the top Hero section (y = 0)
    window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
    requestAnimationFrame(() => {
      if (!window.location.hash) {
        window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
      }
    });
  }, []);

  const completeIntro = useCallback(
    (skipped: boolean) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      sceneControls.introSkipped = skipped;
      sceneControls.introElapsed = INTRO_DURATION;
      sceneControls.introProgress = 1;
      sceneControls.introActive = false;

      if (clockTimeRef.current) clockTimeRef.current.textContent = "00:00";
      if (progressFillRef.current) progressFillRef.current.style.width = "100%";
      if (progressBarRef.current) {
        progressBarRef.current.setAttribute("aria-valuenow", "100");
      }

      // Unlock scroll and guarantee fresh visits land at Hero (y = 0), never About
      document.documentElement.classList.remove("intro-locked");
      document.body.classList.remove("intro-active");
      document.body.style.overflow = "";
      restoreScrollTarget();

      setIsHandoff(true);
      setPhase("leaving");

      window.setTimeout(() => {
        setPhase("done");
      }, LEAVE_DURATION_MS);
    },
    [restoreScrollTarget]
  );

  useEffect(() => {
    // Respect prefers-reduced-motion immediately
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finishedRef.current = true;
      sceneControls.introSkipped = true;
      sceneControls.introElapsed = INTRO_DURATION;
      sceneControls.introProgress = 1;
      sceneControls.introActive = false;
      document.documentElement.classList.remove("intro-locked");
      document.body.classList.remove("intro-active");
      setPhase("done");
      return;
    }

    const hasDeepLink = window.location.hash.length > 1;
    if (!hasDeepLink) {
      // Prevent browser scroll restoration from jumping to #about on reload
      if ("scrollRestoration" in window.history) {
        window.history.scrollRestoration = "manual";
      }
      window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
    }

    finishedRef.current = false;
    handoffRef.current = false;
    readyRef.current = sceneControls.sceneReady;
    lastSecRef.current = 5;

    sceneControls.introActive = true;
    sceneControls.introElapsed = 0;
    sceneControls.introProgress = 0;
    sceneControls.introSkipped = false;

    document.documentElement.classList.add("intro-locked");
    document.body.classList.add("intro-active");
    document.body.style.overflow = "hidden";

    // Subscribe to BlackHoleScene's single authoritative rAF loop (zero duplicate rAF,
    // zero per-frame React re-renders)
    sceneControls.onIntroFrame = ({ elapsed, progress, ready, done }) => {
      if (finishedRef.current) return;

      if (ready && !readyRef.current) {
        readyRef.current = true;
        setSceneReady(true);
      }

      const remaining = Math.max(0, Math.ceil(INTRO_DURATION - elapsed));
      if (remaining !== lastSecRef.current) {
        lastSecRef.current = remaining;
        if (clockTimeRef.current) {
          clockTimeRef.current.textContent = `00:${String(remaining).padStart(2, "0")}`;
        }
        if (clockWrapRef.current) {
          clockWrapRef.current.setAttribute(
            "aria-label",
            `Intro ends in ${remaining} seconds`
          );
        }
      }

      const pct = Math.min(Math.max(progress * 100, 0), 100);
      if (progressFillRef.current) {
        progressFillRef.current.style.width = `${pct.toFixed(2)}%`;
      }
      if (progressBarRef.current) {
        progressBarRef.current.setAttribute("aria-valuenow", String(Math.round(pct)));
      }

      if (elapsed >= INTRO_HANDOFF_TIME && !handoffRef.current) {
        handoffRef.current = true;
        setIsHandoff(true);
      }

      if (done || elapsed >= INTRO_DURATION) {
        completeIntro(false);
      }
    };

    // Graceful fallback timer ONLY if WebGL failed to initialize
    let fallbackRaf = 0;
    const fallbackCheck = window.setTimeout(() => {
      if (finishedRef.current || sceneControls.sceneReady) return;
      // Either WebGL failed or context is severely delayed — drive fallback cleanly
      let lastT = performance.now();
      let acc = sceneControls.introElapsed;
      const step = (now: number) => {
        if (finishedRef.current || sceneControls.sceneReady) return;
        const dt = Math.min((now - lastT) / 1000, 0.05);
        lastT = now;
        acc = Math.min(acc + dt, INTRO_DURATION);
        sceneControls.introElapsed = acc;
        sceneControls.introProgress = acc / INTRO_DURATION;
        sceneControls.onIntroFrame?.({
          elapsed: acc,
          progress: acc / INTRO_DURATION,
          ready: false,
          done: acc >= INTRO_DURATION,
        });
        if (acc < INTRO_DURATION) fallbackRaf = requestAnimationFrame(step);
      };
      fallbackRaf = requestAnimationFrame(step);
    }, 1800);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        completeIntro(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      sceneControls.onIntroFrame = null;
      window.clearTimeout(fallbackCheck);
      if (fallbackRaf) cancelAnimationFrame(fallbackRaf);
      window.removeEventListener("keydown", onKeyDown);
      document.documentElement.classList.remove("intro-locked");
      document.body.classList.remove("intro-active");
      document.body.style.overflow = "";
    };
  }, [completeIntro]);

  if (phase === "done") return null;

  const isLeaving = phase === "leaving";

  const clockLabel = isHandoff
    ? sceneReady
      ? "READY"
      : "SCENE READYING"
    : "ENTERING IN";

  const statusText = isHandoff
    ? sceneReady
      ? "READY TO ENTER"
      : "CALIBRATING SCENE"
    : sceneReady
      ? "SCENE READY"
      : "LOADING EXPERIENCE";

  return (
    <div
      className={`intro-screen${isHandoff ? " is-handoff" : ""}${
        isLeaving ? " is-leaving" : ""
      }`}
      aria-label="Gargantua introduction"
      aria-hidden={isLeaving}
    >
      <div className="intro-shade" aria-hidden="true" />
      <div className="intro-gridlines" aria-hidden="true" />

      <div className="intro-topline">
        <span className="intro-brand">
          <img
            src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/brand/gargantua-logo-symbol.png`}
            alt=""
            aria-hidden="true"
            width={280}
            height={136}
            className="intro-brand-symbol"
            decoding="async"
            fetchPriority="high"
          />
          <span className="intro-wordmark">GARGANTUA</span>
        </span>
        <div
          ref={clockWrapRef}
          className="intro-clock"
          role="timer"
          aria-label="Intro ends in 5 seconds"
        >
          <span className="intro-clock-label mono">{clockLabel}</span>
          <strong ref={clockTimeRef} className="intro-clock-time mono" aria-hidden="true">
            00:05
          </strong>
        </div>
      </div>

      <div className="intro-caption">
        <span className="intro-kicker mono">
          <i aria-hidden="true" />{" "}
          {isHandoff
            ? "PREPARING YOUR EXPERIENCE"
            : "ENGINEERING THE FUTURE OF FINANCE"}
        </span>
        {isHandoff ? (
          <p className="intro-handoff-copy">
            A new universe
            <br />
            is coming online.
          </p>
        ) : (
          <p>Enter the unknown.</p>
        )}
      </div>

      <div className="intro-bottomline">
        <span className="intro-loading mono">
          <i aria-hidden="true" />
          {statusText}
        </span>
        <button
          ref={skipBtnRef}
          className="intro-skip mono"
          type="button"
          onClick={() => completeIntro(true)}
        >
          SKIP INTRO <span aria-hidden="true">↗</span>
        </button>
      </div>

      <div
        ref={progressBarRef}
        className="intro-progress"
        role="progressbar"
        aria-label="Intro sequence progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={0}
      >
        <span ref={progressFillRef} style={{ width: "0%" }} />
      </div>
    </div>
  );
}

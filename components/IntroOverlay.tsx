"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { sceneControls } from "@/lib/sceneControls";

const INTRO_DURATION = 5.0; // 5-second countdown matching the original live website
const HANDOFF_START = 4.05; // transition caption to "A new universe is coming online."
const LEAVE_DURATION_MS = 950;

type Phase = "active" | "leaving" | "done";

export default function IntroOverlay() {
  const [phase, setPhase] = useState<Phase>("active");
  const [elapsed, setElapsed] = useState(0);
  const [sceneReady, setSceneReady] = useState(false);
  const finishedRef = useRef(false);
  const skipBtnRef = useRef<HTMLButtonElement>(null);

  const completeIntro = useCallback((skipped: boolean) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    sceneControls.introSkipped = skipped;
    sceneControls.introProgress = 1;
    sceneControls.introActive = false;
    setElapsed(INTRO_DURATION);
    setPhase("leaving");

    window.setTimeout(() => {
      setPhase("done");
    }, LEAVE_DURATION_MS);
  }, []);

  /* Skip immediately when user prefers reduced motion */
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finishedRef.current = true;
      sceneControls.introSkipped = true;
      sceneControls.introProgress = 1;
      sceneControls.introActive = false;
      setPhase("done");
      return;
    }

    sceneControls.introActive = true;
    sceneControls.introProgress = 0;
    sceneControls.introSkipped = false;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const start = performance.now();
    let raf = 0;
    let lastSecShown = -1;

    const tick = (now: number) => {
      if (finishedRef.current) return;
      const sec = Math.min((now - start) / 1000, INTRO_DURATION);
      const progress = sec / INTRO_DURATION;
      sceneControls.introProgress = progress;

      if (sceneControls.sceneReady && !sceneReady) {
        setSceneReady(true);
      }

      // Throttle React updates to ~20fps while keeping WebGL at 60fps via sceneControls
      if (Math.abs(sec - lastSecShown) >= 0.05 || sec >= INTRO_DURATION) {
        lastSecShown = sec;
        setElapsed(sec);
      }

      if (sec >= INTRO_DURATION) {
        completeIntro(false);
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        completeIntro(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [completeIntro, sceneReady]);

  /* Lock scroll & hide underlying site chrome while active; unlock immediately on handoff */
  useEffect(() => {
    const active = phase === "active";
    document.body.classList.toggle("intro-active", active);
    if (!active) {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.classList.remove("intro-active");
    };
  }, [phase]);

  if (phase === "done") return null;

  const progress = Math.min(elapsed / INTRO_DURATION, 1);
  const remaining = Math.max(0, Math.ceil(INTRO_DURATION - elapsed));
  const isHandoff = elapsed >= HANDOFF_START || phase === "leaving";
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
        <span className="intro-wordmark">GARGANTUA</span>
        <div
          className="intro-clock"
          role="timer"
          aria-label={`Intro ends in ${remaining} seconds`}
        >
          <span className="intro-clock-label mono">{clockLabel}</span>
          <strong className="intro-clock-time mono" aria-hidden="true">
            00:{String(remaining).padStart(2, "0")}
          </strong>
        </div>
      </div>

      <div className="intro-caption">
        <span className="intro-kicker mono">
          <i aria-hidden="true" />{" "}
          {isHandoff
            ? "PREPARING YOUR EXPERIENCE"
            : "SOFTWARE WITH GRAVITATIONAL PULL"}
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
        className="intro-progress"
        role="progressbar"
        aria-label="Intro sequence progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
      >
        <span style={{ width: `${(progress * 100).toFixed(2)}%` }} />
      </div>
    </div>
  );
}

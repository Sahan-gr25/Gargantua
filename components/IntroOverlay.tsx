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

  const hubbleCraftRef = useRef<HTMLDivElement>(null);
  const hubbleTrailRef = useRef<SVGPathElement>(null);
  const hubbleDotRef = useRef<SVGCircleElement>(null);
  const skipBtnRef = useRef<HTMLButtonElement>(null);
  const [hubbleHidden, setHubbleHidden] = useState(false);

  const updateHubblePose = useCallback((progress: number) => {
    const p = Math.min(Math.max(progress, 0), 1);
    const smooth = p * p * (3 - 2 * p);
    const t = p * 0.42 + smooth * 0.58;

    // Subtle curved diagonal orbital path inside bounded upper-right stage (lower-left -> upper-right)
    // Quadratic Bezier in stage-percentage coordinates (x: 12%->82%, y: 76%->18%)
    const inv = 1 - t;
    const xPct = inv * inv * 12 + 2 * inv * t * 54 + t * t * 82;
    const yPct = inv * inv * 76 + 2 * inv * t * 40 + t * t * 18;
    const rotDeg = -6.5 + t * 11.5;
    const scale = 0.8 + t * 0.24;

    // Graceful fade-in at intro start & natural fade-out at intro completion
    const fadeIn = Math.min(1, p / 0.14);
    const fadeOut = p > 0.84 ? Math.max(0, (1 - p) / 0.16) : 1;
    const opacity = fadeIn * fadeOut;

    const craft = hubbleCraftRef.current;
    if (craft) {
      craft.style.left = `${xPct.toFixed(2)}%`;
      craft.style.top = `${yPct.toFixed(2)}%`;
      craft.style.transform = `translate3d(-50%, -50%, 0) rotate(${rotDeg.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      craft.style.opacity = opacity.toFixed(3);
    }

    const trail = hubbleTrailRef.current;
    if (trail) {
      const len = 340;
      const drawn = Math.max(0, Math.min(len, len * t));
      trail.style.strokeDashoffset = (len - drawn).toFixed(1);
      trail.style.opacity = (opacity * 0.65).toFixed(3);
    }

    const dot = hubbleDotRef.current;
    if (dot) {
      const vx = inv * inv * 38 + 2 * inv * t * 173 + t * t * 262;
      const vy = inv * inv * 152 + 2 * inv * t * 80 + t * t * 36;
      dot.setAttribute("cx", vx.toFixed(1));
      dot.setAttribute("cy", vy.toFixed(1));
      dot.style.opacity = (opacity * 0.85).toFixed(3);
    }
  }, []);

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

      updateHubblePose(1);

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
    [restoreScrollTarget, updateHubblePose]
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

    sceneControls.introActive = true;
    sceneControls.introElapsed = 0;
    sceneControls.introProgress = 0;
    sceneControls.introSkipped = false;
    updateHubblePose(0);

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

      updateHubblePose(progress);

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
  }, [completeIntro, updateHubblePose]);

  if (phase === "done") return null;

  const isLeaving = phase === "leaving";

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
        {!hubbleHidden && (
          <div className="intro-hubble-stage" aria-hidden="true">
            <svg
              className="intro-hubble-trail"
              viewBox="0 0 320 200"
              fill="none"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="hubbleTrailGrad" x1="12%" y1="78%" x2="86%" y2="18%">
                  <stop offset="0%" stopColor="#A0A4AA" stopOpacity="0" />
                  <stop offset="55%" stopColor="#C0C0C0" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#E4E5E7" stopOpacity="0.92" />
                </linearGradient>
              </defs>
              <path
                ref={hubbleTrailRef}
                d="M 38 152 Q 173 80 262 36"
                stroke="url(#hubbleTrailGrad)"
                strokeWidth="1.25"
                strokeLinecap="round"
                strokeDasharray="340"
                strokeDashoffset="340"
              />
              <circle
                ref={hubbleDotRef}
                cx="38"
                cy="152"
                r="2.2"
                fill="#E4E5E7"
                style={{ opacity: 0 }}
              />
            </svg>
            <div ref={hubbleCraftRef} className="intro-hubble-craft">
              <img
                src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/brand/hubble-telescope.webp`}
                alt=""
                width={640}
                height={517}
                className="intro-hubble-img"
                decoding="async"
                fetchPriority="high"
                onError={() => setHubbleHidden(true)}
              />
            </div>
          </div>
        )}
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
    </div>
  );
}

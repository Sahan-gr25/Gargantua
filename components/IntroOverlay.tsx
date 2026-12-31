"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  INTRO_DURATION,
  INTRO_HANDOFF_TIME,
  INTRO_SESSION_KEY,
  sceneControls,
} from "@/lib/sceneControls";

const LEAVE_DURATION_MS = 900;

type Phase = "active" | "leaving" | "done";

function isPageReload(): boolean {
  if (typeof window === "undefined") return false;
  if ((window as Window & { __GARGANTUA_RELOAD?: boolean }).__GARGANTUA_RELOAD) {
    return true;
  }
  try {
    const nav = performance.getEntriesByType?.("navigation")?.[0] as
      | PerformanceNavigationTiming
      | undefined;
    if (nav) return nav.type === "reload";
  } catch {
    /* ignore */
  }
  return false;
}

function forceScrollTop() {
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
  window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
}

export default function IntroOverlay() {
  const [phase, setPhase] = useState<Phase>("active");
  const [isHandoff, setIsHandoff] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);

  const finishedRef = useRef(false);
  const handoffRef = useRef(false);
  const readyRef = useRef(false);
  const wasReloadRef = useRef(false);
  const startedRef = useRef(false);

  const hubbleCraftRef = useRef<HTMLDivElement>(null);
  const hubbleTrailRef = useRef<SVGPathElement>(null);
  const hubbleDotRef = useRef<SVGCircleElement>(null);
  const skipBtnRef = useRef<HTMLButtonElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const progressFillRef = useRef<HTMLSpanElement>(null);
  const progressPctRef = useRef<HTMLSpanElement>(null);
  const [hubbleHidden, setHubbleHidden] = useState(false);

  const updateProgress = useCallback((progress: number) => {
    const p = Math.min(Math.max(progress, 0), 1);
    const pct = Math.round(p * 100);
    if (progressFillRef.current) {
      progressFillRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
    }
    if (progressPctRef.current) {
      progressPctRef.current.textContent = `${pct}%`;
    }
    progressBarRef.current?.setAttribute("aria-valuenow", String(pct));
  }, []);

  const updateHubblePose = useCallback((progress: number) => {
    const p = Math.min(Math.max(progress, 0), 1);
    const smooth = p * p * (3 - 2 * p);
    const t = p * 0.42 + smooth * 0.58;

    // Subtle curved diagonal orbital path inside the upper-right region (lower-left -> upper-right)
    // Coordinates keep full spacecraft + solar wings clear of edges with zero clipping
    const inv = 1 - t;
    const xPct = inv * inv * 24 + 2 * inv * t * 52 + t * t * 76;
    const yPct = inv * inv * 72 + 2 * inv * t * 44 + t * t * 26;
    const rotDeg = -6.0 + t * 10.5;
    const scale = 0.84 + t * 0.18;

    // Smooth cubic cinematic fade-in (0.02 -> 0.24) and fade-out (0.76 -> 0.98)
    const inRaw = Math.min(Math.max((p - 0.02) / 0.22, 0), 1);
    const fadeIn = inRaw * inRaw * (3 - 2 * inRaw);
    const outRaw = Math.min(Math.max((p - 0.76) / 0.22, 0), 1);
    const fadeOut = 1 - outRaw * outRaw * (3 - 2 * outRaw);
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
      const len = 260;
      const drawn = Math.max(0, Math.min(len, len * t));
      trail.style.strokeDashoffset = (len - drawn).toFixed(1);
      trail.style.opacity = (opacity * 0.55).toFixed(3);
    }

    const dot = hubbleDotRef.current;
    if (dot) {
      const vx = inv * inv * 77 + 2 * inv * t * 166 + t * t * 243;
      const vy = inv * inv * 144 + 2 * inv * t * 88 + t * t * 52;
      dot.setAttribute("cx", vx.toFixed(1));
      dot.setAttribute("cy", vy.toFixed(1));
      dot.style.opacity = (opacity * 0.78).toFixed(3);
    }
  }, []);

  const restoreScrollTarget = useCallback(() => {
    const hash = window.location.hash;
    // Only honour an intentional deep-link on a non-reload fresh visit
    if (!wasReloadRef.current && hash && hash.length > 1) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: "smooth" });
        return;
      }
    }
    // Reload or normal fresh visit: guarantee Hero at scroll position 0
    if (wasReloadRef.current && window.location.hash) {
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search
      );
    }
    forceScrollTop();
    window.dispatchEvent(new Event("gargantua:hero-reset"));
    requestAnimationFrame(() => {
      if (wasReloadRef.current || !window.location.hash) {
        forceScrollTop();
        window.dispatchEvent(new Event("gargantua:hero-reset"));
      }
      (window as Window & { __GARGANTUA_RELOAD_LOCK?: boolean }).__GARGANTUA_RELOAD_LOCK = false;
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
      updateProgress(1);

      // Unlock scroll, flush layout, and guarantee fresh/reloaded visits land at Hero (y = 0)
      document.documentElement.classList.remove("intro-locked");
      document.body.classList.remove("intro-active");
      document.body.style.overflow = "";
      void document.documentElement.offsetHeight;
      restoreScrollTarget();

      setIsHandoff(true);
      setPhase("leaving");

      window.setTimeout(() => {
        setPhase("done");
      }, LEAVE_DURATION_MS);
    },
    [restoreScrollTarget, updateHubblePose, updateProgress]
  );

  useEffect(() => {
    const reloaded = isPageReload();
    wasReloadRef.current = reloaded;

    if (reloaded) {
      if ("scrollRestoration" in window.history) {
        window.history.scrollRestoration = "manual";
      }
      if (window.location.hash) {
        window.history.replaceState(
          null,
          "",
          window.location.pathname + window.location.search
        );
      }
      forceScrollTop();
      window.dispatchEvent(new Event("gargantua:hero-reset"));
    }

    // Respect prefers-reduced-motion immediately
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finishedRef.current = true;
      sceneControls.introSkipped = true;
      sceneControls.introElapsed = INTRO_DURATION;
      sceneControls.introProgress = 1;
      sceneControls.introActive = false;
      document.documentElement.classList.remove("intro-locked");
      document.body.classList.remove("intro-active");
      document.body.style.overflow = "";
      if (reloaded) {
        forceScrollTop();
        requestAnimationFrame(() => {
          forceScrollTop();
          window.dispatchEvent(new Event("gargantua:hero-reset"));
          (window as Window & { __GARGANTUA_RELOAD_LOCK?: boolean }).__GARGANTUA_RELOAD_LOCK = false;
        });
      }
      setPhase("done");
      return;
    }

    // The intro plays once per browser session; repeat visits/loads skip straight to the site.
    // startedRef guards React StrictMode's dev double-effect from seeing its own key.
    let alreadySeen = false;
    try {
      alreadySeen = window.sessionStorage.getItem(INTRO_SESSION_KEY) === "1";
    } catch {
      /* Storage can be unavailable in private mode — fall back to showing the intro. */
    }
    if (alreadySeen && !startedRef.current) {
      finishedRef.current = true;
      sceneControls.introSkipped = true;
      sceneControls.introElapsed = INTRO_DURATION;
      sceneControls.introProgress = 1;
      sceneControls.introActive = false;
      document.documentElement.classList.remove("intro-locked");
      document.body.classList.remove("intro-active");
      document.body.style.overflow = "";
      if (reloaded) {
        forceScrollTop();
        requestAnimationFrame(() => {
          forceScrollTop();
          window.dispatchEvent(new Event("gargantua:hero-reset"));
          (window as Window & { __GARGANTUA_RELOAD_LOCK?: boolean }).__GARGANTUA_RELOAD_LOCK = false;
        });
      } else if (window.location.hash.length > 1) {
        restoreScrollTarget();
      }
      setPhase("done");
      return;
    }

    startedRef.current = true;
    try {
      window.sessionStorage.setItem(INTRO_SESSION_KEY, "1");
    } catch {
      /* Ignore blocked storage. */
    }

    const hasDeepLink = !reloaded && window.location.hash.length > 1;
    if (!hasDeepLink) {
      // Prevent browser scroll restoration from jumping back to previous section
      if ("scrollRestoration" in window.history) {
        window.history.scrollRestoration = "manual";
      }
      forceScrollTop();
    }

    finishedRef.current = false;
    handoffRef.current = false;
    readyRef.current = sceneControls.sceneReady;

    sceneControls.introActive = true;
    sceneControls.introElapsed = 0;
    sceneControls.introProgress = 0;
    sceneControls.introSkipped = false;
    updateHubblePose(0);
    updateProgress(0);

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
      updateProgress(progress);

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
    }, 1200);

    // Move keyboard focus to the single actionable control inside the overlay.
    const focusRaf = requestAnimationFrame(() => {
      skipBtnRef.current?.focus({ preventScroll: true });
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        completeIntro(true);
        return;
      }
      if (e.key === "Tab") {
        // Keep focus inside the intro overlay while it is covering the site.
        e.preventDefault();
        skipBtnRef.current?.focus({ preventScroll: true });
      }
    };
    // Click/tap/scroll anywhere skips immediately instead of forcing users to wait.
    const skipOnInteraction = () => completeIntro(true);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerdown", skipOnInteraction, { passive: true });
    window.addEventListener("touchstart", skipOnInteraction, { passive: true });
    window.addEventListener("wheel", skipOnInteraction, { passive: true });

    return () => {
      sceneControls.onIntroFrame = null;
      window.clearTimeout(fallbackCheck);
      cancelAnimationFrame(focusRaf);
      if (fallbackRaf) cancelAnimationFrame(fallbackRaf);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerdown", skipOnInteraction);
      window.removeEventListener("touchstart", skipOnInteraction);
      window.removeEventListener("wheel", skipOnInteraction);
      document.documentElement.classList.remove("intro-locked");
      document.body.classList.remove("intro-active");
      document.body.style.overflow = "";
    };
  }, [completeIntro, updateHubblePose, updateProgress, restoreScrollTarget]);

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

      <div className="intro-topline">
        <span className="intro-brand">
          <img
            src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/brand/gargantua-logo-symbol.png?v=3`}
            alt=""
            aria-hidden="true"
            width={589}
            height={370}
            className="intro-brand-symbol"
            decoding="async"
            fetchPriority="high"
          />
          <span className="logo-text intro-brand-text">
            <span className="intro-brand-wordmark">
              <img
                src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/brand/gargantua-logo-full.png?v=3`}
                alt="GARGANTUA"
                width={728}
                height={246}
                className="intro-brand-wordmark-img"
                decoding="async"
                fetchPriority="high"
              />
            </span>
            <span className="logo-sub intro-brand-sub">SOFTWARE SOLUTIONS</span>
          </span>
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
                d="M 77 144 Q 166 88 243 52"
                stroke="url(#hubbleTrailGrad)"
                strokeWidth="1.15"
                strokeLinecap="round"
                strokeDasharray="260"
                strokeDashoffset="260"
              />
              <circle
                ref={hubbleDotRef}
                cx="77"
                cy="144"
                r="2.0"
                fill="#E4E5E7"
                style={{ opacity: 0 }}
              />
            </svg>
            <div ref={hubbleCraftRef} className="intro-hubble-craft">
              <img
                src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/brand/hubble-telescope.webp`}
                srcSet={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/brand/hubble-telescope-sm.webp 360w, ${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/brand/hubble-telescope.webp 640w`}
                sizes="(max-width: 600px) 160px, 320px"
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
        <div className="intro-status">
          <span className="intro-loading mono">
            <i aria-hidden="true" />
            {statusText}
          </span>
          <div
            ref={progressBarRef}
            className={`intro-progress mono${sceneReady ? "" : " is-loading"}`}
            role="progressbar"
            aria-label="Intro loading progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={0}
          >
            <span className="intro-progress-track" aria-hidden="true">
              <span ref={progressFillRef} className="intro-progress-fill" />
            </span>
            <span ref={progressPctRef} className="intro-progress-pct" aria-hidden="true">
              0%
            </span>
          </div>
        </div>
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

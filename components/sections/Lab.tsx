"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import {
  TIER_PROFILES,
  type QualityMode,
  type QualityTier,
} from "@/lib/graphicsQuality";
import { LAB_LIMITS, labPresets, sceneControls } from "@/lib/sceneControls";

const QUALITY_MODES: { id: QualityMode; label: string }[] = [
  { id: "auto", label: "Auto" },
  { id: "high", label: "High" },
  { id: "balanced", label: "Balanced" },
  { id: "performance", label: "Perf" },
];

type SliderKey = "spin" | "heat" | "lens";

const SLIDERS: {
  key: SliderKey;
  label: string;
  hint: string;
  format: (v: number) => string;
}[] = [
  {
    key: "spin",
    label: "Spin",
    hint: "Orbital velocity of the accretion disk",
    format: (v) => `${v.toFixed(2)}×`,
  },
  {
    key: "heat",
    label: "Heat",
    hint: "Disk temperature and bloom energy",
    format: (v) => `${Math.round(v * 100)}%`,
  },
  {
    key: "lens",
    label: "Lensing",
    hint: "Intensity of the gravitationally lensed halo",
    format: (v) => `${v.toFixed(2)}×`,
  },
];

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);

export default function Lab() {
  const [values, setValues] = useState({ spin: 1, heat: 1, lens: 1 });
  const [autoOrbit, setAutoOrbit] = useState(true);
  const [qualityMode, setQualityMode] = useState<QualityMode>(
    sceneControls.qualityMode
  );
  const [activeTier, setActiveTier] = useState<QualityTier>(
    sceneControls.activeQualityTier
  );
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const onTier = (tier: QualityTier) => setActiveTier(tier);
    sceneControls.qualityListeners.add(onTier);
    setActiveTier(sceneControls.activeQualityTier);
    return () => {
      sceneControls.qualityListeners.delete(onTier);
    };
  }, []);

  const selectQualityMode = (mode: QualityMode) => {
    setQualityMode(mode);
    sceneControls.qualityMode = mode;
  };
  const stageRef = useRef<HTMLDivElement>(null);
  const orbitRef = useRef<HTMLSpanElement>(null);
  const dragRef = useRef<{
    id: number;
    x: number;
    y: number;
    yaw: number;
    pitch: number;
  } | null>(null);

  const activePreset = labPresets.find(
    (p) =>
      Math.abs(p.spin - values.spin) < 0.03 &&
      Math.abs(p.heat - values.heat) < 0.03 &&
      Math.abs(p.lens - values.lens) < 0.03
  )?.id;

  const writeOrbitLabel = () => {
    if (!orbitRef.current) return;
    const yaw = Math.round((sceneControls.yaw * 180) / Math.PI);
    const pitch = Math.round((sceneControls.pitch * 180) / Math.PI);
    orbitRef.current.textContent = `${yaw}° / ${pitch}°`;
  };

  const updateSlider = (key: SliderKey, value: number) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    sceneControls[key] = value;
  };

  const applyPreset = (preset: (typeof labPresets)[number]) => {
    const next = { spin: preset.spin, heat: preset.heat, lens: preset.lens };
    setValues(next);
    sceneControls.spin = next.spin;
    sceneControls.heat = next.heat;
    sceneControls.lens = next.lens;
  };

  const resetOrbit = () => {
    sceneControls.yaw = 0;
    sceneControls.pitch = 0;
    writeOrbitLabel();
  };

  const resetAll = () => {
    applyPreset(labPresets[0]);
    resetOrbit();
    sceneControls.autoOrbit = true;
    setAutoOrbit(true);
  };

  /* ---------- orbit drag / keyboard ---------- */

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const stage = stageRef.current;
    if (!stage) return;
    try {
      stage.setPointerCapture(e.pointerId);
    } catch {
      /* older browsers */
    }
    dragRef.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      yaw: sceneControls.yaw,
      pitch: sceneControls.pitch,
    };
    setDragging(true);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId) return;
    sceneControls.yaw = clamp(d.yaw + (e.clientX - d.x) * 0.006, -2.4, 2.4);
    sceneControls.pitch = clamp(d.pitch + (e.clientY - d.y) * 0.004, -0.5, 0.5);
    writeOrbitLabel();
  };

  const endDrag = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current || dragRef.current.id !== e.pointerId) return;
    dragRef.current = null;
    setDragging(false);
    try {
      stageRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      /* noop */
    }
  };

  const onStageKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = 0.12;
    let handled = true;
    switch (e.key) {
      case "ArrowLeft":
        sceneControls.yaw -= step;
        break;
      case "ArrowRight":
        sceneControls.yaw += step;
        break;
      case "ArrowUp":
        sceneControls.pitch -= step;
        break;
      case "ArrowDown":
        sceneControls.pitch += step;
        break;
      case "Home":
        sceneControls.yaw = 0;
        sceneControls.pitch = 0;
        break;
      default:
        handled = false;
    }
    if (!handled) return;
    e.preventDefault();
    sceneControls.yaw = clamp(sceneControls.yaw, -2.4, 2.4);
    sceneControls.pitch = clamp(sceneControls.pitch, -0.5, 0.5);
    writeOrbitLabel();
  };

  return (
    <section id="lab" className="lab" aria-label="Singularity lab">
      <div className="container lab-grid">
        <div className="lab-head">
          <span className="eyebrow">02 — Singularity lab</span>
          <h2 className="section-title">
            Take control of the <span className="grad">singularity.</span>
          </h2>
          <p className="section-lead">
            This isn&apos;t a video. The black hole behind this page is rendered
            live in your browser — drag the scene to orbit it, then tune the
            physics yourself.
          </p>
        </div>

        <div className="lab-console">
          <div className="lab-console-head">
            <span className="mono">Singularity control</span>
            <span className="lab-live mono">
              <span className="pulse-dot" aria-hidden="true" /> Live
            </span>
          </div>

          <div className="lab-presets" role="group" aria-label="Presets">
            {labPresets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={`lab-preset ${activePreset === preset.id ? "is-active" : ""}`}
                aria-pressed={activePreset === preset.id}
                onClick={() => applyPreset(preset)}
              >
                <strong>{preset.name}</strong>
                <small>{preset.blurb}</small>
              </button>
            ))}
          </div>

          <div className="lab-sliders">
            {SLIDERS.map((s) => {
              const lim = LAB_LIMITS[s.key];
              const value = values[s.key];
              const pct = ((value - lim.min) / (lim.max - lim.min)) * 100;
              const id = `lab-${s.key}`;
              return (
                <div className="lab-slider" key={s.key}>
                  <div className="lab-slider-head">
                    <label htmlFor={id}>{s.label}</label>
                    <output htmlFor={id} className="mono">
                      {s.format(value)}
                    </output>
                  </div>
                  <input
                    id={id}
                    type="range"
                    min={lim.min}
                    max={lim.max}
                    step={lim.step}
                    value={value}
                    aria-valuetext={s.format(value)}
                    onChange={(e) => updateSlider(s.key, parseFloat(e.target.value))}
                    style={
                      {
                        "--val": `${pct}%`,
                        "--control-value": value,
                        "--attr-min": lim.min,
                        "--attr-max": lim.max,
                      } as CSSProperties
                    }
                    aria-describedby={`${id}-hint`}
                  />
                  <p className="lab-slider-hint" id={`${id}-hint`}>
                    {s.hint}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="lab-quality" role="group" aria-label="Graphics quality">
            <span className="lab-quality-label mono">
              Quality · {TIER_PROFILES[activeTier]?.label ?? "High"}
            </span>
            <div className="lab-quality-pills">
              {QUALITY_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`lab-quality-pill ${qualityMode === m.id ? "is-active" : ""}`}
                  aria-pressed={qualityMode === m.id}
                  onClick={() => selectQualityMode(m.id)}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="lab-console-foot">
            <button
              type="button"
              className={`lab-switch ${autoOrbit ? "is-on" : ""}`}
              aria-pressed={autoOrbit}
              onClick={() => {
                const next = !autoOrbit;
                setAutoOrbit(next);
                sceneControls.autoOrbit = next;
              }}
            >
              <span className="lab-switch-track" aria-hidden="true">
                <span />
              </span>
              Auto-orbit
            </button>
            <button type="button" className="lab-reset" onClick={resetAll}>
              Reset
            </button>
          </div>
        </div>

        <div
          ref={stageRef}
          className={`lab-stage ${dragging ? "is-dragging" : ""}`}
          role="application"
          aria-label="Live black hole viewport. Drag or use the arrow keys to orbit. Double-click or press Home to reset the view."
          tabIndex={0}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onDoubleClick={resetOrbit}
          onKeyDown={onStageKeyDown}
        >
          <span className="lab-hud lab-hud-tl mono" aria-hidden="true">
            <span className="lab-rec" /> SGR-GARGANTUA · LIVE
          </span>
          <span className="lab-hud lab-hud-tr mono" aria-hidden="true">
            Orbit <span ref={orbitRef}>0° / 0°</span>
          </span>
          <span className="lab-hud lab-hud-bl mono" aria-hidden="true">
            WebGL · {TIER_PROFILES[activeTier]?.label ?? "High"}
          </span>
          <span className="lab-hud lab-hud-br mono" aria-hidden="true">
            Drag to orbit
          </span>
          <span className="lab-reticle" aria-hidden="true">
            <span className="reticle-ring reticle-ring-a" />
            <span className="reticle-ring reticle-ring-b" />
            <span className="reticle-cross" />
          </span>
        </div>
      </div>
    </section>
  );
}

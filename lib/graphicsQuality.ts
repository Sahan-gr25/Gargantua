/**
 * Universal 4-Profile (+ Safe Fallback) Adaptive Graphics Quality Engine.
 * Evaluates standard WebGL capabilities, display density, reduced-motion /
 * save-data preferences, and continuous rolling frame-time measurements
 * (with hysteresis & cooldowns) — completely brand-agnostic and fingerprint-free.
 */

export type QualityTier =
  | "ultra"
  | "high"
  | "balanced"
  | "performance"
  | "fallback";

export type QualityMode = "auto" | "high" | "balanced" | "performance";

export type TierProfile = {
  tier: QualityTier;
  label: string;
  maxDpr: number;
  msaaSamples: number;
  particleRatio: number;
  filamentRatio: number;
  starRatio: number;
  bloomEnabled: boolean;
  bloomScale: number;
  fbmOctaves: number;
  /** Minimum ms between renders (0 = full display refresh rate, >0 = thermal/pacing cap) */
  minFrameIntervalMs: number;
};

export const TIER_ORDER: readonly QualityTier[] = [
  "ultra",
  "high",
  "balanced",
  "performance",
] as const;

export const TIER_PROFILES: Record<QualityTier, TierProfile> = {
  ultra: {
    tier: "ultra",
    label: "Ultra",
    maxDpr: 2.25,
    msaaSamples: 4,
    particleRatio: 1.0,
    filamentRatio: 1.0,
    starRatio: 1.0,
    bloomEnabled: true,
    bloomScale: 0.6,
    fbmOctaves: 4,
    minFrameIntervalMs: 0,
  },
  high: {
    tier: "high",
    label: "High",
    maxDpr: 2.0,
    msaaSamples: 2,
    particleRatio: 0.85,
    filamentRatio: 0.85,
    starRatio: 0.85,
    bloomEnabled: true,
    bloomScale: 0.5,
    fbmOctaves: 3,
    minFrameIntervalMs: 0,
  },
  balanced: {
    tier: "balanced",
    label: "Balanced",
    maxDpr: 1.5,
    msaaSamples: 0,
    particleRatio: 0.62,
    filamentRatio: 0.6,
    starRatio: 0.65,
    bloomEnabled: true,
    bloomScale: 0.45,
    fbmOctaves: 2,
    minFrameIntervalMs: 0,
  },
  performance: {
    tier: "performance",
    label: "Performance",
    maxDpr: 1.15,
    msaaSamples: 0,
    particleRatio: 0.38,
    filamentRatio: 0.38,
    starRatio: 0.45,
    bloomEnabled: false,
    bloomScale: 0.4,
    fbmOctaves: 2,
    minFrameIntervalMs: 28, // ~35 FPS stable frame pacing on constrained GPUs
  },
  fallback: {
    tier: "fallback",
    label: "Fallback",
    maxDpr: 1.0,
    msaaSamples: 0,
    particleRatio: 0,
    filamentRatio: 0,
    starRatio: 0,
    bloomEnabled: false,
    bloomScale: 0.4,
    fbmOctaves: 1,
    minFrameIntervalMs: 33,
  },
};

export type GpuCapabilities = {
  isWebGL2: boolean;
  maxTextureSize: number;
  maxSamples: number;
  nativeDpr: number;
  cores: number | null;
  memoryGb: number | null;
  saveData: boolean;
};

/**
 * Probes standard non-fingerprinting WebGL limits and optional browser hints.
 * Missing hints (e.g. deviceMemory on iOS Safari) are treated as neutral nulls
 * so runtime frame-time measurements govern quality decisions.
 */
export function probeGpuCapabilities(
  gl: WebGLRenderingContext | WebGL2RenderingContext
): GpuCapabilities {
  const isWebGL2 =
    typeof WebGL2RenderingContext !== "undefined" &&
    gl instanceof WebGL2RenderingContext;
  const maxTextureSize = Number(gl.getParameter(gl.MAX_TEXTURE_SIZE)) || 4096;
  const maxSamples = isWebGL2
    ? Number((gl as WebGL2RenderingContext).getParameter((gl as WebGL2RenderingContext).MAX_SAMPLES)) || 0
    : 0;

  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };

  return {
    isWebGL2,
    maxTextureSize,
    maxSamples,
    nativeDpr: window.devicePixelRatio || 1,
    cores: typeof nav.hardwareConcurrency === "number" ? nav.hardwareConcurrency : null,
    memoryGb: typeof nav.deviceMemory === "number" ? nav.deviceMemory : null,
    saveData: Boolean(nav.connection?.saveData),
  };
}

/**
 * Selects a sustainable initial quality profile from universal WebGL capabilities
 * and optional hints — without using device brands, user-agent sniffing, or screen width.
 */
export function selectInitialTier(
  caps: GpuCapabilities,
  reducedMotion: boolean
): QualityTier {
  if (!caps.isWebGL2 || caps.maxTextureSize < 4096) {
    return "performance";
  }
  if (caps.saveData) {
    return "balanced";
  }
  if (reducedMotion) {
    return "high";
  }

  // Constrained optional hardware hints (only when explicitly reported by browser)
  const lowMemory = caps.memoryGb !== null && caps.memoryGb <= 3;
  const lowCores = caps.cores !== null && caps.cores <= 2;
  if (lowMemory && lowCores) return "performance";
  if (lowMemory || (caps.cores !== null && caps.cores <= 4 && caps.nativeDpr < 2)) {
    return "balanced";
  }

  // Capable WebGL2 device (desktop, tablet, or flagship mobile): start High and let
  // measured frame times promote to Ultra or gracefully step down to Balanced/Performance.
  return "high";
}

export function computeEffectiveDpr(
  profile: TierProfile,
  nativeDpr: number,
  viewportW: number,
  viewportH: number
): number {
  const clamped = Math.min(nativeDpr || 1, profile.maxDpr);
  // Pixel-budget guard prevents excessive GPU fill-rate on ultra-high-DPI displays
  const maxPixels =
    profile.tier === "ultra"
      ? 4_200_000
      : profile.tier === "high"
        ? 3_600_000
        : profile.tier === "balanced"
          ? 2_200_000
          : 1_350_000;
  const area = Math.max(1, viewportW * viewportH);
  const pixelSafeDpr = Math.sqrt(maxPixels / area);
  return Math.max(1.0, Math.min(clamped, pixelSafeDpr));
}

/**
 * Continuous rolling frame-time governor with hysteresis, long-frame tracking,
 * and cooldown periods. Adapts smoothly to sustained thermal throttling,
 * battery-saver modes, or GPU headroom without visible popping.
 */
export class AdaptiveQualityGovernor {
  private samples: number[] = [];
  private readonly maxSamples = 48;
  private tier: QualityTier;
  private mode: QualityMode = "auto";
  private lastSwitchAt = 0;
  private badAccumSec = 0;
  private goodAccumSec = 0;
  private longFrameCount = 0;

  constructor(initialTier: QualityTier) {
    this.tier = initialTier;
    this.lastSwitchAt = performance.now();
  }

  getTier(): QualityTier {
    return this.tier;
  }

  getProfile(): TierProfile {
    return TIER_PROFILES[this.tier];
  }

  getLongFrameCount(): number {
    return this.longFrameCount;
  }

  setMode(mode: QualityMode): QualityTier {
    this.mode = mode;
    this.badAccumSec = 0;
    this.goodAccumSec = 0;
    if (mode !== "auto") {
      this.tier = mode;
      this.lastSwitchAt = performance.now();
    }
    return this.tier;
  }

  /**
   * Feed each frame's raw delta (ms). Returns the new QualityTier if a gradual
   * tier transition occurred, or null if unchanged.
   */
  recordFrame(rawMs: number, now: number): QualityTier | null {
    if (this.mode !== "auto") return null;
    if (rawMs <= 1 || rawMs > 250) return null; // ignore tab-suspension spikes

    if (rawMs > 50) this.longFrameCount++;

    this.samples.push(rawMs);
    if (this.samples.length > this.maxSamples) this.samples.shift();
    if (this.samples.length < 24) return null;

    const avg =
      this.samples.reduce((sum, v) => sum + v, 0) / this.samples.length;
    const sorted = [...this.samples].sort((a, b) => a - b);
    const p95 = sorted[Math.floor(sorted.length * 0.95)] || avg;

    const dtSec = Math.min(rawMs / 1000, 0.05);
    const sinceSwitch = now - this.lastSwitchAt;
    const idx = TIER_ORDER.indexOf(this.tier);
    if (idx < 0) return null;

    // Sustained slowdown -> step down 1 profile (4.5s cooldown)
    if (avg > 27.5 || p95 > 40) {
      this.badAccumSec += dtSec;
      this.goodAccumSec = 0;
      if (this.badAccumSec >= 2.2 && sinceSwitch >= 4500 && idx < TIER_ORDER.length - 1) {
        this.tier = TIER_ORDER[idx + 1];
        this.lastSwitchAt = now;
        this.badAccumSec = 0;
        this.samples.length = 0;
        return this.tier;
      }
      return null;
    }

    // Sustained 60 FPS headroom -> step up 1 profile (8.5s cooldown)
    if (avg < 17.5 && p95 < 22.5) {
      this.goodAccumSec += dtSec;
      this.badAccumSec = Math.max(0, this.badAccumSec - dtSec);
      if (this.goodAccumSec >= 3.5 && sinceSwitch >= 8500 && idx > 0) {
        this.tier = TIER_ORDER[idx - 1];
        this.lastSwitchAt = now;
        this.goodAccumSec = 0;
        this.samples.length = 0;
        return this.tier;
      }
      return null;
    }

    this.badAccumSec = Math.max(0, this.badAccumSec - dtSec * 0.5);
    this.goodAccumSec = Math.max(0, this.goodAccumSec - dtSec * 0.5);
    return null;
  }
}

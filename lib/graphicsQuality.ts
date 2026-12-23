/**
 * Centralized 5-Tier Adaptive Graphics Quality Engine.
 * Evaluates actual WebGL hardware capability + rolling frame-time measurements
 * (with hysteresis and cooldowns) rather than downgrading mobile devices by
 * viewport width alone. Supports iPhone 14 Pro & high-DPI Retina displays.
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
  starRatio: number;
  bloomEnabled: boolean;
  bloomScale: number;
  fbmOctaves: number;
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
    starRatio: 1.0,
    bloomEnabled: true,
    bloomScale: 0.6,
    fbmOctaves: 4,
  },
  high: {
    tier: "high",
    label: "High",
    maxDpr: 2.0,
    msaaSamples: 2,
    particleRatio: 0.85,
    starRatio: 0.85,
    bloomEnabled: true,
    bloomScale: 0.5,
    fbmOctaves: 3,
  },
  balanced: {
    tier: "balanced",
    label: "Balanced",
    maxDpr: 1.5,
    msaaSamples: 0,
    particleRatio: 0.62,
    starRatio: 0.65,
    bloomEnabled: true,
    bloomScale: 0.45,
    fbmOctaves: 2,
  },
  performance: {
    tier: "performance",
    label: "Performance",
    maxDpr: 1.2,
    msaaSamples: 0,
    particleRatio: 0.4,
    starRatio: 0.48,
    bloomEnabled: false,
    bloomScale: 0.5,
    fbmOctaves: 2,
  },
  fallback: {
    tier: "fallback",
    label: "Fallback",
    maxDpr: 1.0,
    msaaSamples: 0,
    particleRatio: 0,
    starRatio: 0,
    bloomEnabled: false,
    bloomScale: 0.5,
    fbmOctaves: 1,
  },
};

export type GpuCapabilities = {
  isWebGL2: boolean;
  maxTextureSize: number;
  isSoftwareRenderer: boolean;
  isHighEndAppleGpu: boolean;
  nativeDpr: number;
  cores: number;
  memoryGb: number;
};

export function probeGpuCapabilities(
  gl: WebGLRenderingContext | WebGL2RenderingContext
): GpuCapabilities {
  const isWebGL2 =
    typeof WebGL2RenderingContext !== "undefined" &&
    gl instanceof WebGL2RenderingContext;
  const maxTextureSize = Number(gl.getParameter(gl.MAX_TEXTURE_SIZE)) || 4096;

  let rendererStr = "";
  try {
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    if (ext) {
      rendererStr = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || "");
    }
  } catch {
    /* privacy-restricted browser */
  }
  const lower = rendererStr.toLowerCase();
  const isSoftwareRenderer =
    lower.includes("swiftshader") ||
    lower.includes("llvmpipe") ||
    lower.includes("software") ||
    lower.includes("microsoft basic");
  const isHighEndAppleGpu = lower.includes("apple");

  const nav = navigator as Navigator & { deviceMemory?: number };
  return {
    isWebGL2,
    maxTextureSize,
    isSoftwareRenderer,
    isHighEndAppleGpu,
    nativeDpr: window.devicePixelRatio || 1,
    cores: nav.hardwareConcurrency || 6,
    memoryGb: nav.deviceMemory || 6,
  };
}

/**
 * Selects a sustainable initial tier from actual GPU capabilities & display density
 * rather than punishing high-end phones like iPhone 14 Pro based on CSS width.
 */
export function selectInitialTier(
  caps: GpuCapabilities,
  reducedMotion: boolean
): QualityTier {
  if (caps.isSoftwareRenderer) return "balanced";
  if (reducedMotion) return "high";

  // High-DPI Retina + WebGL2 (e.g. iPhone 14 Pro, iPad Pro, MacBook Pro) -> start High (DPR 2.0, 4x MSAA)
  if (caps.isWebGL2 && (caps.isHighEndAppleGpu || caps.nativeDpr >= 2.0)) {
    return caps.memoryGb <= 3 && caps.cores <= 4 ? "balanced" : "high";
  }

  if (caps.isWebGL2 && caps.cores >= 6 && caps.memoryGb >= 6) {
    return "high";
  }
  if (!caps.isWebGL2 || caps.memoryGb <= 3 || caps.cores <= 2) {
    return "performance";
  }
  return "balanced";
}

export function computeEffectiveDpr(
  profile: TierProfile,
  nativeDpr: number,
  viewportW: number,
  viewportH: number
): number {
  const clamped = Math.min(nativeDpr || 1, profile.maxDpr);
  // Guard total drawing buffer pixel count (~3.8M px cap) to prevent iOS GPU memory pressure
  const maxPixels =
    profile.tier === "ultra"
      ? 4_200_000
      : profile.tier === "high"
        ? 3_600_000
        : profile.tier === "balanced"
          ? 2_400_000
          : 1_500_000;
  const area = Math.max(1, viewportW * viewportH);
  const pixelSafeDpr = Math.sqrt(maxPixels / area);
  return Math.max(1.0, Math.min(clamped, pixelSafeDpr));
}

/**
 * Rolling frame-time governor with hysteresis and cooldowns to avoid quality
 * flickering while automatically promoting capable devices (e.g. iPhone 14 Pro -> Ultra)
 * and gracefully protecting frame pacing under thermal throttling or low power mode.
 */
export class AdaptiveQualityGovernor {
  private samples: number[] = [];
  private readonly maxSamples = 48;
  private tier: QualityTier;
  private mode: QualityMode = "auto";
  private lastSwitchAt = 0;
  private badAccumSec = 0;
  private goodAccumSec = 0;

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
   * Feed each frame's raw delta (ms). Returns the new QualityTier if a tier
   * transition occurred, or null if unchanged.
   */
  recordFrame(rawMs: number, now: number): QualityTier | null {
    if (this.mode !== "auto") return null;
    if (rawMs <= 1 || rawMs > 250) return null; // ignore tab-suspension spikes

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

    // Sustained slowdown -> step down 1 tier (4.5s cooldown)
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

    // Sustained 60 FPS headroom -> step up 1 tier (8.0s cooldown)
    if (avg < 17.8 && p95 < 23.0) {
      this.goodAccumSec += dtSec;
      this.badAccumSec = Math.max(0, this.badAccumSec - dtSec);
      if (this.goodAccumSec >= 3.5 && sinceSwitch >= 8000 && idx > 0) {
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

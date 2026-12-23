/**
 * Shared live state between the Singularity Lab UI, the cinematic intro
 * choreography, and the persistent Three.js scene.
 * Kept as a plain mutable module singleton so dragging a slider or stepping
 * the authoritative intro timeline never triggers unnecessary React re-renders.
 */

export const INTRO_DURATION = 5.0; // 5-second countdown
export const INTRO_HANDOFF_TIME = 4.05; // transition caption to "A new universe is coming online."

export type IntroFrameListener = (state: {
  elapsed: number;
  progress: number;
  ready: boolean;
  done: boolean;
}) => void;

export type SceneControlState = {
  /** Accretion ring spin multiplier (0.2 – 2.4) */
  spin: number;
  /** Disk luminosity / bloom energy multiplier (0.4 – 1.8) */
  heat: number;
  /** Lensing halo & filament distortion intensity (0.4 – 1.6) */
  lens: number;
  /** Orbit offset applied by dragging the lab stage (radians) */
  yaw: number;
  pitch: number;
  /** Slow automatic yaw drift */
  autoOrbit: boolean;
  /** True while the 5-second monochrome singularity intro is active */
  introActive: boolean;
  /** Authoritative intro elapsed seconds (0 -> INTRO_DURATION), driven by BlackHoleScene rAF */
  introElapsed: number;
  /** Normalized intro progress (0 -> 1 over the countdown & handoff) */
  introProgress: number;
  /** True when the user skipped the intro (immediate handoff to hero pose) */
  introSkipped: boolean;
  /** True once WebGL shaders are compiled and initial warm frames have rendered */
  sceneReady: boolean;
  /** True if WebGL failed to initialize (IntroOverlay falls back to lightweight timer) */
  webglFailed: boolean;
  /** Optional single subscriber for IntroOverlay DOM ref updates (zero React re-renders per frame) */
  onIntroFrame: IntroFrameListener | null;
};

export const LAB_LIMITS = {
  spin: { min: 0.2, max: 2.4, step: 0.05 },
  heat: { min: 0.4, max: 1.8, step: 0.05 },
  lens: { min: 0.4, max: 1.6, step: 0.05 },
} as const;

export const sceneControls: SceneControlState = {
  spin: 1,
  heat: 1,
  lens: 1,
  yaw: 0,
  pitch: 0,
  autoOrbit: true,
  introActive: true,
  introElapsed: 0,
  introProgress: 0,
  introSkipped: false,
  sceneReady: false,
  webglFailed: false,
  onIntroFrame: null,
};

export type LabPreset = {
  id: string;
  name: string;
  blurb: string;
  spin: number;
  heat: number;
  lens: number;
};

export const labPresets: LabPreset[] = [
  { id: "gargantua", name: "Gargantua", blurb: "Balanced", spin: 1, heat: 1, lens: 1 },
  { id: "eclipse", name: "Eclipse", blurb: "Cool & quiet", spin: 0.5, heat: 0.5, lens: 1.4 },
  { id: "quasar", name: "Quasar", blurb: "Maximum burn", spin: 2.2, heat: 1.65, lens: 0.8 },
];

export const DEFAULT_CONTROLS = {
  spin: 1,
  heat: 1,
  lens: 1,
  autoOrbit: true,
} as const;

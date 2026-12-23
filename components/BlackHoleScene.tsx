"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { INTRO_DURATION, sceneControls } from "@/lib/sceneControls";

/* ------------------------------------------------------------------ */
/*  Asset configuration                                                */
/* ------------------------------------------------------------------ */

// "Black Hole" 3D model by Nestaeric (Sketchfab) — CC Attribution 4.0
// https://sketchfab.com/3d-models/black-hole-e410da98b1e545ae2acafaaa53587d
const MODEL_DIR = "/black-hole";
const MODEL_FILE = `${MODEL_DIR}/source/black%20hole.fbx`;
const TEXTURE_DIR = `${MODEL_DIR}/textures/`;

/** World-space radius the outer accretion ring is normalised to. */
const MODEL_RADIUS = 4.95;

/* ------------------------------------------------------------------ */
/*  GLSL — Gravitationally lensed monochrome starfield                 */
/* ------------------------------------------------------------------ */

const STAR_VERTEX = /* glsl */ `
uniform float uTime;
uniform float uPixelRatio;
uniform vec2 uBhScreen;
uniform float uLens;
uniform float uAspect;
attribute float aSize;
attribute float aPhase;
attribute float aTone;
varying float vTone;
varying float vTwinkle;
varying float vLensBoost;

void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vec4 clip = projectionMatrix * mv;

  vec2 ndc = clip.xy / max(0.0001, clip.w);
  vec2 diff = ndc - uBhScreen;
  diff.x *= uAspect;
  float d = length(diff);

  // Subtle Einstein-ring gravitational deflection around the event horizon
  float deflect = uLens * 0.015 / (d * d + 0.028);
  vec2 dir = diff / max(0.0001, d);
  vec2 shift = dir * min(deflect, 0.22);
  shift.x /= max(0.25, uAspect);
  clip.xy += shift * clip.w;

  gl_Position = clip;

  float tw = 0.68 + 0.32 * sin(uTime * (0.45 + aPhase * 1.15) + aPhase * 51.0);
  vTwinkle = tw;
  vTone = aTone;
  vLensBoost = smoothstep(0.45, 0.12, d) * 0.45 * uLens;
  gl_PointSize = aSize * uPixelRatio * (56.0 / max(1.0, -mv.z)) * (0.82 + 0.28 * tw);
}
`;

const STAR_FRAGMENT = /* glsl */ `
varying float vTone;
varying float vTwinkle;
varying float vLensBoost;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c) * 2.0;
  float disc = smoothstep(1.0, 0.0, d);
  float core = pow(disc, 3.0);
  float a = core * vTwinkle;
  if (a < 0.015) discard;
  vec3 col = mix(vec3(0.58, 0.61, 0.66), vec3(1.0, 1.0, 1.0), vTone);
  gl_FragColor = vec4(col * (1.35 + vLensBoost) * a, a);
}
`;

/* ------------------------------------------------------------------ */
/*  GLSL — Event horizon Fresnel photon sphere                         */
/* ------------------------------------------------------------------ */

const PHOTON_RIM_VERTEX = /* glsl */ `
varying vec3 vNormalV;
varying vec3 vViewPos;
varying vec3 vWorldPos;

void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vNormalV = normalize(normalMatrix * normal);
  vViewPos = -mv.xyz;
  vWorldPos = position;
  gl_Position = projectionMatrix * mv;
}
`;

const PHOTON_RIM_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform float uHeat;
uniform float uLens;
uniform float uOpacity;
varying vec3 vNormalV;
varying vec3 vViewPos;
varying vec3 vWorldPos;

void main() {
  vec3 N = normalize(vNormalV);
  vec3 V = normalize(vViewPos);
  float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);
  // Keep front face strictly black (0.0); only razor-thin silhouette rim illuminates
  float fresnel = pow(1.0 - ndotv, 9.5);
  float outerHairline = pow(1.0 - ndotv, 16.0);
  float angle = atan(vWorldPos.y, vWorldPos.x);
  float shimmer = 0.88 + 0.12 * sin(angle * 7.0 - uTime * 1.4) * cos(angle * 3.0 + uTime * 0.7);
  float intensity = (fresnel * 0.55 + outerHairline * 1.45) * shimmer * (0.55 + 0.45 * uLens) * (0.65 + 0.35 * uHeat);
  vec3 col = mix(vec3(0.78, 0.81, 0.86), vec3(1.0), clamp(outerHairline * 1.6, 0.0, 1.0));
  gl_FragColor = vec4(col * intensity * uOpacity, clamp(intensity * uOpacity, 0.0, 1.0));
}
`;

/* ------------------------------------------------------------------ */
/*  GLSL — Procedural silver-white relativistic accretion disk         */
/* ------------------------------------------------------------------ */

const DISK_VERTEX = /* glsl */ `
varying vec2 vLocal;
void main() {
  vLocal = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const DISK_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform float uSpin;
uniform float uHeat;
uniform float uOpacity;
uniform float uReveal;
varying vec2 vLocal;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = rot * p * 2.02;
    a *= 0.5;
  }
  return v;
}

void main() {
  float r = length(vLocal);
  float rMin = 1.28;
  float rMax = 5.45;
  if (r < rMin || r > rMax) discard;

  float rn = (r - rMin) / (rMax - rMin); // 0..1

  // Reveal sweep from inner photon ring outward during intro
  float revealEdge = mix(0.04, 1.15, uReveal);
  float revealMask = smoothstep(revealEdge, revealEdge - 0.25, rn);

  float angle = atan(vLocal.y, vLocal.x);
  // Differential Keplerian shear: inner orbits spin much faster
  float shear = angle + uTime * (0.42 * uSpin) / pow(rn + 0.28, 1.28);

  // Seamless polar sampling via cos/sin swirl coordinates
  vec2 swirlA = vec2(cos(shear) * (2.6 + rn * 5.0), sin(shear) * (2.6 + rn * 5.0));
  vec2 swirlB = vec2(cos(shear * 2.0 - rn * 7.5) * 3.8, sin(shear * 2.0 - rn * 7.5) * 3.8);

  float n1 = fbm(swirlA + vec2(rn * 9.0, -uTime * 0.16 * uSpin));
  float n2 = fbm(swirlB + vec2(-rn * 12.0, uTime * 0.11 * uSpin));

  // Fine concentric + logarithmic silver filament striations
  float fineRings = 0.55 + 0.45 * sin(rn * 48.0 - n1 * 5.5 + shear * 2.0);
  float microFilaments = pow(clamp(0.5 + 0.5 * sin(rn * 96.0 + n2 * 7.0 - shear * 3.0), 0.0, 1.0), 2.0);

  // Inner photon-ring peak + outer feathery falloff with deep inter-band contrast
  float innerGlow = exp(-rn * 11.0) * 1.25;
  float innerCut = smoothstep(0.0, 0.04, rn);
  float outerFade = pow(1.0 - smoothstep(0.14, 1.0, rn), 1.85);

  // Relativistic Doppler beaming: subtle bright silver-white left limb
  float doppler = 0.72 + 0.38 * cos(angle + 0.55);

  float rawDensity = (0.22 + 0.78 * n1) * (0.34 + 0.66 * fineRings) + microFilaments * 0.38;
  float density = pow(clamp(rawDensity, 0.0, 1.4), 1.32);
  float lum = (innerGlow + density * outerFade * 0.88) * innerCut * doppler * revealMask;
  lum *= (0.36 + 0.58 * uHeat);

  // Pure monochrome silver-white grading (Graphite -> Cosmic Silver -> Pure White)
  vec3 silver = vec3(0.74, 0.77, 0.82);
  vec3 pureWhite = vec3(1.0, 1.0, 1.0);
  vec3 col = mix(silver, pureWhite, smoothstep(0.32, 1.15, lum));

  float alpha = clamp(lum * 0.82 * uOpacity, 0.0, 0.92);
  if (alpha < 0.008) discard;
  gl_FragColor = vec4(col * lum * uOpacity, alpha);
}
`;

/* ------------------------------------------------------------------ */
/*  GLSL — Gravitationally lensed upper/lower light arches (Ref #2)    */
/* ------------------------------------------------------------------ */

const LENSING_ARCH_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv * 2.0 - 1.0;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const LENSING_ARCH_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform float uSpin;
uniform float uLens;
uniform float uHeat;
uniform float uOpacity;
varying vec2 vUv;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(41.1, 289.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

void main() {
  vec2 p = vUv;
  float r = length(p);
  float angle = atan(p.y, p.x);

  // Strict pitch-black event horizon cutout so zero milky haze enters the void
  float horizonR = 0.228;
  float voidMask = smoothstep(horizonR, horizonR + 0.011, r);

  // Razor-crisp Einstein photon ring immediately outside the black void
  float photonRing = exp(-pow((r - (horizonR + 0.011)) / 0.011, 2.0)) * 1.15;

  // Curved upper & lower gravitationally lensed arches (bent far-side disk)
  float archR = mix(0.255, 0.43, clamp(uLens * 0.65, 0.2, 1.0));
  float yStretch = p.y * 1.06;
  float xScale = p.x * 0.86;
  float rArch = length(vec2(xScale, yStretch));

  float archBand = exp(-pow((rArch - archR * 0.84) / (0.078 + 0.025 * uLens), 2.0));
  // Favor upper dome and lower secondary lensed arc
  float verticalBias = pow(abs(sin(angle)), 0.85);
  float topBoost = mix(0.55, 1.15, smoothstep(-0.35, 0.55, p.y));

  // Fine concentric curved silver filaments inside the lensed halo (Ref Image 2)
  float n = noise(vec2(angle * 4.5 + uTime * 0.14 * uSpin, rArch * 20.0));
  float wisps = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(rArch * 105.0 - n * 4.5 + sin(angle * 3.0) * 1.8), 1.6);
  float wisps2 = 0.42 + 0.58 * sin(rArch * 160.0 + n * 6.0 - uTime * 0.35 * uSpin);

  // Subtle equatorial mist wings (Ref Image 2 horizon flare)
  float wingY = abs(p.y) / (0.11 + 0.19 * r);
  float wings = exp(-wingY * wingY * 2.8) * smoothstep(0.95, 0.24, r) * smoothstep(horizonR, horizonR + 0.05, r) * 0.24;

  float halo = (photonRing + archBand * verticalBias * topBoost * wisps * wisps2 * 0.62 + wings);
  halo *= voidMask * smoothstep(0.98, 0.52, r);
  halo *= (0.42 + 0.55 * uLens) * (0.48 + 0.45 * uHeat);

  vec3 col = mix(vec3(0.74, 0.77, 0.82), vec3(1.0), smoothstep(0.32, 1.05, halo));
  float alpha = clamp(halo * 0.76 * uOpacity, 0.0, 0.92);
  if (alpha < 0.005) discard;
  gl_FragColor = vec4(col * halo * uOpacity, alpha);
}
`;

/* ------------------------------------------------------------------ */
/*  GLSL — GPU Cosmic Particle Vortex & Deep Funnel (Ref #3, #6, #7)   */
/* ------------------------------------------------------------------ */

const VORTEX_VERTEX = /* glsl */ `
uniform float uTime;
uniform float uSpin;
uniform float uPixelRatio;
uniform float uFunnel;
uniform float uHeat;
uniform float uSpread;
uniform float uOpacity;

attribute float aRadius;
attribute float aAngle;
attribute float aSpeed;
attribute float aHeight;
attribute float aSize;
attribute float aTone;
attribute float aLayer;

varying float vAlpha;
varying float vTone;

void main() {
  // Continuous inward-spiraling orbital trajectory on the GPU
  float speed = aSpeed * (0.35 + 0.65 * uSpin);
  float cycle = fract(aAngle * 0.15915 + uTime * speed * 0.018);
  float rBase = aRadius;

  // Inner funnel particles breathe gently inward along logarithmic spiral paths
  float spiralTwist = (3.4 / max(1.0, rBase)) * (0.45 + 0.55 * uFunnel);
  float theta = aAngle + uTime * speed + spiralTwist;

  float r = rBase * mix(1.0, 1.22, uSpread);

  // Morph smoothly between orbital disk/halo and deep hyperbolic cosmic funnel
  float funnelDrop = -uFunnel * (3.85 / pow(max(r * 0.62, 0.65), 1.42));
  float waveY = sin(theta * 2.0 + r * 0.8 - uTime * 0.4) * 0.14 * (1.0 - aLayer * 0.5);
  float y = aHeight * mix(1.0, 1.85, uSpread) + funnelDrop * (1.0 - aLayer * 0.65) + waveY;

  // Slight spiral pinch near the event horizon
  float pinch = 1.0 - 0.14 * uFunnel * exp(-r * 0.35);
  vec3 pos = vec3(cos(theta) * r * pinch, y, sin(theta) * r * pinch);

  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;

  float twinkle = 0.72 + 0.28 * sin(uTime * (0.7 + aTone * 1.4) + aAngle * 11.0);
  float innerBright = smoothstep(1.18, 1.65, r) * (1.0 + 0.75 * exp(-(r - 1.4) * 0.55));
  float outerFade = smoothstep(10.5, 4.2, r);

  vAlpha = innerBright * outerFade * twinkle * uOpacity * (0.65 + 0.45 * uHeat);
  vTone = aTone;

  // Keep particles fine and razor-crisp like cosmic dust (no giant blobs)
  float distScale = 36.0 / max(1.8, -mv.z);
  gl_PointSize = clamp(aSize * uPixelRatio * distScale, 1.0, 4.2 * uPixelRatio);
}
`;

const VORTEX_FRAGMENT = /* glsl */ `
varying float vAlpha;
varying float vTone;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c) * 2.0;
  float disc = smoothstep(1.0, 0.0, d);
  float a = pow(disc, 2.8) * vAlpha;
  if (a < 0.015) discard;
  vec3 col = mix(vec3(0.62, 0.65, 0.7), vec3(1.0, 1.0, 1.0), vTone);
  gl_FragColor = vec4(col * a * 1.4, clamp(a, 0.0, 1.0));
}
`;

/* ------------------------------------------------------------------ */
/*  GLSL — Flowing Space-Time Filaments (Ref #4 & #5)                  */
/* ------------------------------------------------------------------ */

const FILAMENT_VERTEX = /* glsl */ `
uniform float uTime;
uniform float uSpin;
uniform float uLens;
uniform float uFunnel;

attribute float aProgress;
attribute float aSeed;

varying float vProgress;
varying float vSeed;
varying float vRadius;

void main() {
  vec3 p = position;
  float r = length(p.xz);
  float angle = atan(p.z, p.x);

  // Subtle gravitational wave distortion & swirling filament motion
  float warp = sin(r * 1.6 - uTime * 0.85 * uSpin + aSeed * 6.2831) * 0.12 * uLens;
  float twist = uTime * (0.08 * uSpin) / max(0.8, r * 0.45);
  float newAngle = angle + twist + warp * 0.35;

  float funnelY = -uFunnel * (2.6 / pow(max(r * 0.65, 0.72), 1.35));
  vec3 warped = vec3(
    cos(newAngle) * r,
    p.y + warp + funnelY * 0.55,
    sin(newAngle) * r
  );

  vProgress = aProgress;
  vSeed = aSeed;
  vRadius = r;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(warped, 1.0);
}
`;

const FILAMENT_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform float uOpacity;
uniform float uLens;

varying float vProgress;
varying float vSeed;
varying float vRadius;

void main() {
  float ends = smoothstep(0.0, 0.16, vProgress) * smoothstep(1.0, 0.82, vProgress);
  float pulse = 0.45 + 0.55 * pow(0.5 + 0.5 * sin(vProgress * 10.0 - uTime * 1.35 + vSeed * 19.0), 3.0);
  float nearCore = 0.45 + 0.75 * exp(-max(vRadius - 1.4, 0.0) * 0.32);
  float a = ends * pulse * nearCore * uOpacity * (0.5 + 0.5 * uLens);
  if (a < 0.01) discard;
  vec3 col = mix(vec3(0.72, 0.75, 0.8), vec3(1.0), pulse * 0.75);
  gl_FragColor = vec4(col * a, clamp(a, 0.0, 0.85));
}
`;

/* ------------------------------------------------------------------ */
/*  GLSL — Concentric Silver Orbital Rings (Ref #1)                    */
/* ------------------------------------------------------------------ */

const ORBITAL_RINGS_VERTEX = /* glsl */ `
varying vec2 vLocal;
void main() {
  vLocal = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const ORBITAL_RINGS_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform float uOpacity;
uniform float uSpin;
varying vec2 vLocal;

void main() {
  float r = length(vLocal);
  if (r < 1.35 || r > 6.9) discard;
  float angle = atan(vLocal.y, vLocal.x);

  // Fine architectural concentric orbital rings
  float ringWave = abs(sin(r * 11.5 - uTime * 0.22 * uSpin));
  float sharpRing = smoothstep(0.955, 0.996, ringWave);

  // Secondary micro-rings
  float microRing = smoothstep(0.97, 0.998, abs(sin(r * 29.0 + 0.4))) * 0.42;

  // Delicate radial astrolabe tick marks (Ref Image 1)
  float ticks = smoothstep(0.988, 0.999, abs(sin(angle * 16.0 - uTime * 0.04))) *
                smoothstep(2.2, 2.5, r) * smoothstep(5.4, 4.9, r) * 0.55;

  // Bright orbital basin rim around r ~ 2.65
  float rim = exp(-pow((r - 2.65) / 0.11, 2.0)) * (0.7 + 0.3 * sin(angle * 14.0 + uTime * 0.9));

  float radialMask = smoothstep(1.35, 1.75, r) * smoothstep(6.9, 4.6, r);
  float lum = (sharpRing * 0.85 + microRing + ticks + rim * 1.15) * radialMask * uOpacity;
  if (lum < 0.01) discard;

  vec3 col = mix(vec3(0.76, 0.79, 0.84), vec3(1.0), clamp(rim + sharpRing * 0.5, 0.0, 1.0));
  gl_FragColor = vec4(col * lum, clamp(lum, 0.0, 1.0));
}
`;

/* ------------------------------------------------------------------ */
/*  GLSL — Narrow Vertical White Cosmic Energy Beam (Ref #1 & #2)      */
/* ------------------------------------------------------------------ */

const BEAM_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const BEAM_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform float uOpacity;
uniform float uHeat;
varying vec2 vUv;

void main() {
  float x = abs(vUv.x - 0.5) * 2.0; // 0 at beam center, 1 at edge
  float y = vUv.y; // 0 bottom, 1 top

  // Core razor-sharp white needle + delicate vertical volumetric mist
  float needle = exp(-x * x * 420.0) * 1.9;
  float innerGlow = exp(-x * x * 36.0) * 0.55;
  float mistWidth = mix(10.0, 26.0, y);
  float mist = exp(-x * x * mistWidth) * 0.24 * (0.8 + 0.2 * sin(y * 18.0 - uTime * 1.6));

  // Intense base ignition near the singularity core, tapering cleanly upward
  float baseFade = smoothstep(0.0, 0.08, y) * pow(1.0 - smoothstep(0.08, 1.0, y), 1.35);
  float coreFlare = exp(-pow((y - 0.09) / 0.09, 2.0)) * exp(-x * x * 24.0) * 1.1;

  // Subtle rising luminous nodes along the beam axis (Ref Image 1)
  float node = exp(-pow((y - 0.62) / 0.012, 2.0)) * exp(-x * x * 180.0) * 1.1;

  float lum = ((needle + innerGlow + mist) * baseFade + coreFlare + node * 0.7) * uOpacity * (0.7 + 0.35 * uHeat);
  if (lum < 0.008) discard;

  vec3 col = mix(vec3(0.82, 0.85, 0.9), vec3(1.0), clamp(needle + coreFlare, 0.0, 1.0));
  gl_FragColor = vec4(col * lum, clamp(lum, 0.0, 1.0));
}
`;

/* ------------------------------------------------------------------ */
/*  GLSL — Intro Origin Singularity Spark                              */
/* ------------------------------------------------------------------ */

const SPARK_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv * 2.0 - 1.0;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const SPARK_FRAGMENT = /* glsl */ `
uniform float uOpacity;
uniform float uTime;
varying vec2 vUv;

void main() {
  float r = length(vUv);
  float point = exp(-r * r * 140.0) * 2.2;
  float halo = exp(-r * r * 16.0) * 0.55;
  float hStreak = exp(-abs(vUv.y) * 52.0) * exp(-abs(vUv.x) * 3.2) * 0.95;
  float vStreak = exp(-abs(vUv.x) * 60.0) * exp(-abs(vUv.y) * 4.5) * 0.65;
  float pulse = 0.88 + 0.12 * sin(uTime * 4.5);
  float lum = (point + halo + hStreak + vStreak) * pulse * uOpacity;
  if (lum < 0.008) discard;
  gl_FragColor = vec4(vec3(1.0) * lum, clamp(lum, 0.0, 1.0));
}
`;

/* ------------------------------------------------------------------ */
/*  GLSL — Monochrome luminance desaturation for FBX black hole        */
/* ------------------------------------------------------------------ */

const MONO_TEX_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const MONO_TEX_FRAGMENT = /* glsl */ `
uniform sampler2D uMap;
uniform float uHasMap;
uniform float uBrightness;
uniform float uOpacity;
varying vec2 vUv;

void main() {
  vec4 tex = uHasMap > 0.5 ? texture2D(uMap, vUv) : vec4(1.0);
  // Strip all warm orange/gold saturation -> pure silver-white luminance
  float lum = dot(tex.rgb, vec3(0.299, 0.587, 0.114));
  float alpha = tex.a * smoothstep(0.04, 0.42, lum) * uOpacity;
  if (alpha < 0.01) discard;
  float shaped = pow(lum, 1.15) * uBrightness;
  vec3 silver = mix(vec3(0.76, 0.79, 0.84), vec3(1.0), smoothstep(0.35, 0.95, shaped));
  gl_FragColor = vec4(silver * shaped, clamp(alpha, 0.0, 1.0));
}
`;

/* ------------------------------------------------------------------ */
/*  Full-page continuous scroll choreography poses                     */
/* ------------------------------------------------------------------ */

type PoseId =
  | "hero"
  | "manifesto"
  | "lab"
  | "services"
  | "work"
  | "process"
  | "stack"
  | "testimonials"
  | "contact"
  | "footer";

type Pose = {
  id: PoseId;
  bhX: number;
  bhY: number;
  scale: number;
  camZ: number;
  camY: number;
  tilt: number;
  yaw: number;
  pitch: number;
  dim: number;
  glow: number;
  funnel: number;
  filament: number;
  rings: number;
  beam: number;
  spread: number;
};

type PoseValues = Omit<Pose, "id">;

const POSE_FIELDS: (keyof PoseValues)[] = [
  "bhX",
  "bhY",
  "scale",
  "camZ",
  "camY",
  "tilt",
  "yaw",
  "pitch",
  "dim",
  "glow",
  "funnel",
  "filament",
  "rings",
  "beam",
  "spread",
];

function makePose(id: PoseId, values: Partial<PoseValues> = {}): Pose {
  return {
    id,
    bhX: 0,
    bhY: 0,
    scale: 1,
    camZ: 10.2,
    camY: 1.75,
    tilt: -0.13,
    yaw: 0,
    pitch: 0,
    dim: 0,
    glow: 1,
    funnel: 0.12,
    filament: 0.42,
    rings: 0.2,
    beam: 0.14,
    spread: 0,
    ...values,
  };
}

function copyPose(dst: Pose, src: Pose) {
  for (const k of POSE_FIELDS) dst[k] = src[k];
}

function screenToWorldZ0(
  px: number,
  py: number,
  camY: number,
  camZ: number,
  width: number,
  height: number,
  fov: number
) {
  const tanHalf = Math.tan(THREE.MathUtils.degToRad(fov * 0.5));
  const ndcX = (px / width) * 2 - 1;
  const ndcY = 1 - (py / height) * 2;
  const L = Math.hypot(camY, camZ);
  const tx = ndcX * tanHalf * (width / height);
  const ty = ndcY * tanHalf;
  const rayY = -camY / L + ty * (camZ / L);
  const rayZ = -camZ / L + ty * (-camY / L);
  const t = -camZ / rayZ;
  return { x: t * tx, y: camY + t * rayY };
}

/* ------------------------------------------------------------------ */
/*  FBX monochrome material adapter                                    */
/* ------------------------------------------------------------------ */

type TunedMaterials = {
  ring: THREE.ShaderMaterial[];
  lights: THREE.ShaderMaterial[];
};

function createMonoShaderMaterial(
  map: THREE.Texture | null,
  additive: boolean,
  baseOpacity: number
) {
  return new THREE.ShaderMaterial({
    vertexShader: MONO_TEX_VERTEX,
    fragmentShader: MONO_TEX_FRAGMENT,
    uniforms: {
      uMap: { value: map },
      uHasMap: { value: map ? 1 : 0 },
      uBrightness: { value: 1.0 },
      uOpacity: { value: baseOpacity },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
}

function tuneModelMaterial(
  source: THREE.Material | undefined,
  out: TunedMaterials
): THREE.Material | undefined {
  if (!source) return source;
  const phong = source as THREE.MeshPhongMaterial;
  const name = source.name || "";
  const map = phong.map ?? null;

  if (name === "ring" || name === "ring2") {
    const mat = createMonoShaderMaterial(map, true, name === "ring" ? 0.42 : 0.22);
    out.ring.push(mat);
    return mat;
  }

  if (name.includes("light")) {
    const mat = createMonoShaderMaterial(map, true, 0.48);
    out.lights.push(mat);
    return mat;
  }

  if (
    name.includes("black") ||
    name.includes("center") ||
    name.includes("distortion")
  ) {
    return new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: false,
      depthWrite: true,
      side: phong.side,
    });
  }

  return new THREE.MeshBasicMaterial({ color: 0x000000 });
}

function disposeMaterial(material: THREE.Material) {
  const rec = material as unknown as Record<string, unknown>;
  for (const key of [
    "map",
    "alphaMap",
    "emissiveMap",
    "bumpMap",
    "normalMap",
    "specularMap",
    "aoMap",
    "lightMap",
  ]) {
    const tex = rec[key] as THREE.Texture | undefined;
    if (tex && typeof tex.dispose === "function") tex.dispose();
  }
  const shader = material as THREE.ShaderMaterial;
  if (shader.uniforms?.uMap?.value && typeof shader.uniforms.uMap.value.dispose === "function") {
    shader.uniforms.uMap.value.dispose();
  }
  material.dispose();
}

function disposeHierarchy(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach(disposeMaterial);
    else if (mat) disposeMaterial(mat);
  });
}

/* ------------------------------------------------------------------ */
/*  Procedural Space-Time Filaments geometry builder (Ref #4 & #5)     */
/* ------------------------------------------------------------------ */

function buildSpaceTimeFilaments(curveCount: number, segmentsPerCurve: number) {
  const totalVerts = curveCount * segmentsPerCurve * 2;
  const positions = new Float32Array(totalVerts * 3);
  const progress = new Float32Array(totalVerts);
  const seeds = new Float32Array(totalVerts);

  let idx = 0;
  for (let c = 0; c < curveCount; c++) {
    const seed = c / curveCount;
    const baseAngle = seed * Math.PI * 2 + ((c * 1.6180339) % 1) * 0.45;
    const spiralTightness = 1.4 + (c % 5) * 0.45;
    const yTilt = ((c % 7) - 3) * 0.16;
    const rStart = 1.48 + (c % 4) * 0.18;
    const rEnd = 5.6 + (c % 6) * 0.65;

    for (let s = 0; s < segmentsPerCurve; s++) {
      const t0 = s / segmentsPerCurve;
      const t1 = (s + 1) / segmentsPerCurve;

      for (let k = 0; k < 2; k++) {
        const t = k === 0 ? t0 : t1;
        const r = THREE.MathUtils.lerp(rStart, rEnd, Math.pow(t, 1.15));
        const theta = baseAngle + t * spiralTightness * Math.PI * 0.68;
        const y =
          Math.sin(t * Math.PI) * yTilt * (r * 0.25) -
          Math.exp(-t * 3.8) * 0.35;

        positions[idx * 3] = Math.cos(theta) * r;
        positions[idx * 3 + 1] = y;
        positions[idx * 3 + 2] = Math.sin(theta) * r;
        progress[idx] = t;
        seeds[idx] = seed;
        idx++;
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("aProgress", new THREE.BufferAttribute(progress, 1));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
  return geo;
}

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export default function BlackHoleScene() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dimRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const dimEl = dimRef.current;
    if (!canvas || !dimEl) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: !window.matchMedia("(max-width: 980px)").matches,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      sceneControls.webglFailed = true;
      setFailed(true);
      return;
    }
    if (!renderer.getContext()) {
      sceneControls.webglFailed = true;
      setFailed(true);
      return;
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timeScale = reducedMotion ? 0.1 : 1;

    // Hardware capability tiering for adaptive mobile & desktop quality
    const navHW = navigator as Navigator & { deviceMemory?: number };
    const lowEndDevice =
      (navHW.hardwareConcurrency !== undefined && navHW.hardwareConcurrency <= 4) ||
      (navHW.deviceMemory !== undefined && navHW.deviceMemory <= 4);
    const isInitialMobile = window.innerWidth < 980;
    const qualityTier: "high" | "medium" | "low" =
      isInitialMobile && lowEndDevice
        ? "low"
        : isInitialMobile || lowEndDevice
          ? "medium"
          : "high";

    renderer.setClearColor(0x000000, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);

    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 240);
    camera.position.set(0, 1.75, 10.2);
    camera.lookAt(0, 0, 0);

    /* ---------------- black hole root group ---------------- */

    const bhGroup = new THREE.Group();
    scene.add(bhGroup);

    // 1. Pitch-black Event Horizon void sphere (renders solidly with depthWrite)
    const horizonGeo = new THREE.SphereGeometry(1.25, 48, 36);
    const horizonMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      depthWrite: true,
      depthTest: true,
    });
    const horizonMesh = new THREE.Mesh(horizonGeo, horizonMat);
    horizonMesh.renderOrder = 6;
    bhGroup.add(horizonMesh);

    // 2. Razor-sharp Fresnel photon sphere rim around the event horizon
    const photonGeo = new THREE.SphereGeometry(1.29, 48, 36);
    const photonUniforms = {
      uTime: { value: 0 },
      uHeat: { value: 1 },
      uLens: { value: 1 },
      uOpacity: { value: 1 },
    };
    const photonMat = new THREE.ShaderMaterial({
      vertexShader: PHOTON_RIM_VERTEX,
      fragmentShader: PHOTON_RIM_FRAGMENT,
      uniforms: photonUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const photonMesh = new THREE.Mesh(photonGeo, photonMat);
    photonMesh.renderOrder = 4;
    bhGroup.add(photonMesh);

    // 3. Procedural Silver-White Relativistic Accretion Disk (primary + tilted secondary sheet)
    const diskUniforms = {
      uTime: { value: 0 },
      uSpin: { value: 1 },
      uHeat: { value: 1 },
      uOpacity: { value: 1 },
      uReveal: { value: 1 },
    };
    const diskGeo = new THREE.RingGeometry(1.26, 5.45, 144, 4);
    const diskMat = new THREE.ShaderMaterial({
      vertexShader: DISK_VERTEX,
      fragmentShader: DISK_FRAGMENT,
      uniforms: diskUniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const diskMesh = new THREE.Mesh(diskGeo, diskMat);
    diskMesh.rotation.x = Math.PI / 2;
    diskMesh.renderOrder = 3;
    bhGroup.add(diskMesh);

    // Subtle secondary atmospheric disk layer for depth
    const diskMistMesh = new THREE.Mesh(diskGeo, diskMat);
    diskMistMesh.rotation.x = Math.PI / 2 + 0.06;
    diskMistMesh.scale.set(1.06, 1.06, 1);
    diskMistMesh.renderOrder = 3;
    bhGroup.add(diskMistMesh);

    // 4. Gravitationally Lensed Upper & Lower Light Arches (camera-facing billboard)
    const archUniforms = {
      uTime: { value: 0 },
      uSpin: { value: 1 },
      uLens: { value: 1 },
      uHeat: { value: 1 },
      uOpacity: { value: 0.92 },
    };
    const archGeo = new THREE.PlaneGeometry(11.6, 11.6);
    const archMat = new THREE.ShaderMaterial({
      vertexShader: LENSING_ARCH_VERTEX,
      fragmentShader: LENSING_ARCH_FRAGMENT,
      uniforms: archUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const archMesh = new THREE.Mesh(archGeo, archMat);
    archMesh.renderOrder = 5;
    bhGroup.add(archMesh);

    // 5. Concentric Silver Orbital Rings (Ref Image 1)
    const ringsUniforms = {
      uTime: { value: 0 },
      uOpacity: { value: 0.2 },
      uSpin: { value: 1 },
    };
    const ringsGeo = new THREE.PlaneGeometry(14.0, 14.0);
    const ringsMat = new THREE.ShaderMaterial({
      vertexShader: ORBITAL_RINGS_VERTEX,
      fragmentShader: ORBITAL_RINGS_FRAGMENT,
      uniforms: ringsUniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const ringsMesh = new THREE.Mesh(ringsGeo, ringsMat);
    ringsMesh.rotation.x = Math.PI / 2;
    ringsMesh.renderOrder = 3;
    bhGroup.add(ringsMesh);

    // 6. Narrow Vertical White Cosmic Energy Beam (Ref Image 1 — rises cleanly from core rim)
    const beamUniforms = {
      uTime: { value: 0 },
      uOpacity: { value: 0.0 },
      uHeat: { value: 1 },
    };
    const beamGeo = new THREE.PlaneGeometry(2.1, 15.0);
    beamGeo.translate(0, 8.6, 0);
    const beamMat = new THREE.ShaderMaterial({
      vertexShader: BEAM_VERTEX,
      fragmentShader: BEAM_FRAGMENT,
      uniforms: beamUniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const beamGroup = new THREE.Group();
    const beamPlaneA = new THREE.Mesh(beamGeo, beamMat);
    const beamPlaneB = new THREE.Mesh(beamGeo, beamMat);
    beamPlaneB.rotation.y = Math.PI / 2;
    beamGroup.add(beamPlaneA, beamPlaneB);
    beamGroup.renderOrder = 4;
    bhGroup.add(beamGroup);

    // 7. GPU Cosmic Particle Vortex & Gravitational Funnel (Ref #3, #6, #7)
    const VORTEX_COUNT =
      qualityTier === "high" ? 4800 : qualityTier === "medium" ? 2200 : 1200;
    const vPos = new Float32Array(VORTEX_COUNT * 3);
    const vRadius = new Float32Array(VORTEX_COUNT);
    const vAngle = new Float32Array(VORTEX_COUNT);
    const vSpeed = new Float32Array(VORTEX_COUNT);
    const vHeight = new Float32Array(VORTEX_COUNT);
    const vSize = new Float32Array(VORTEX_COUNT);
    const vTone = new Float32Array(VORTEX_COUNT);
    const vLayer = new Float32Array(VORTEX_COUNT);

    for (let i = 0; i < VORTEX_COUNT; i++) {
      const layerRand = Math.random();
      const isPolarStream = layerRand > 0.9;
      const isHalo = layerRand > 0.72 && !isPolarStream;

      let r: number;
      let h: number;
      let spd: number;
      if (isPolarStream) {
        // Fine vertical polar particle column above & below the black hole (Ref #2)
        r = 0.15 + Math.pow(Math.random(), 1.6) * 1.15;
        h = (Math.random() * 2 - 1) * 7.8;
        spd = 0.25 + Math.random() * 0.4;
        vLayer[i] = 1.0;
      } else if (isHalo) {
        // Wide outer spherical/elliptical cosmic dust cloud
        r = 2.6 + Math.pow(Math.random(), 0.7) * 7.4;
        h = (Math.random() * 2 - 1) * (1.2 + r * 0.24);
        spd = 0.08 + 0.35 / Math.sqrt(r);
        vLayer[i] = 0.85;
      } else {
        // Dense swirling accretion vortex & funnel shell
        r = 1.38 + Math.pow(Math.random(), 1.45) * 6.4;
        const thickness = 0.08 + Math.pow((r - 1.3) / 6.5, 1.3) * 0.72;
        h = (Math.random() - 0.5) * 2.0 * thickness;
        spd = 0.48 / Math.pow(r * 0.42, 1.12);
        vLayer[i] = 0.0;
      }

      vPos[i * 3] = 0;
      vPos[i * 3 + 1] = 0;
      vPos[i * 3 + 2] = 0;
      vRadius[i] = r;
      vAngle[i] = Math.random() * Math.PI * 2;
      vSpeed[i] = spd;
      vHeight[i] = h;
      vSize[i] = Math.random() < 0.08 ? 2.1 + Math.random() * 1.4 : 0.75 + Math.random() * 1.15;
      vTone[i] = Math.random();
    }

    const vortexGeo = new THREE.BufferGeometry();
    vortexGeo.setAttribute("position", new THREE.BufferAttribute(vPos, 3));
    vortexGeo.setAttribute("aRadius", new THREE.BufferAttribute(vRadius, 1));
    vortexGeo.setAttribute("aAngle", new THREE.BufferAttribute(vAngle, 1));
    vortexGeo.setAttribute("aSpeed", new THREE.BufferAttribute(vSpeed, 1));
    vortexGeo.setAttribute("aHeight", new THREE.BufferAttribute(vHeight, 1));
    vortexGeo.setAttribute("aSize", new THREE.BufferAttribute(vSize, 1));
    vortexGeo.setAttribute("aTone", new THREE.BufferAttribute(vTone, 1));
    vortexGeo.setAttribute("aLayer", new THREE.BufferAttribute(vLayer, 1));

    const vortexUniforms = {
      uTime: { value: 0 },
      uSpin: { value: 1 },
      uPixelRatio: { value: 1 },
      uFunnel: { value: 0.15 },
      uHeat: { value: 1 },
      uSpread: { value: 0 },
      uOpacity: { value: 1 },
    };
    const vortexMat = new THREE.ShaderMaterial({
      vertexShader: VORTEX_VERTEX,
      fragmentShader: VORTEX_FRAGMENT,
      uniforms: vortexUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const vortexPoints = new THREE.Points(vortexGeo, vortexMat);
    vortexPoints.frustumCulled = false;
    bhGroup.add(vortexPoints);

    // 8. Flowing Space-Time Filaments (Ref #4 & #5)
    const filamentGeo = buildSpaceTimeFilaments(
      qualityTier === "high" ? 84 : qualityTier === "medium" ? 46 : 28,
      qualityTier === "high" ? 42 : 26
    );
    const filamentUniforms = {
      uTime: { value: 0 },
      uSpin: { value: 1 },
      uLens: { value: 1 },
      uFunnel: { value: 0.15 },
      uOpacity: { value: 0.42 },
    };
    const filamentMat = new THREE.ShaderMaterial({
      vertexShader: FILAMENT_VERTEX,
      fragmentShader: FILAMENT_FRAGMENT,
      uniforms: filamentUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const filaments = new THREE.LineSegments(filamentGeo, filamentMat);
    bhGroup.add(filaments);

    // 9. Intro origin white light spark
    const sparkUniforms = {
      uOpacity: { value: 0 },
      uTime: { value: 0 },
    };
    const sparkGeo = new THREE.PlaneGeometry(5.5, 5.5);
    const sparkMat = new THREE.ShaderMaterial({
      vertexShader: SPARK_VERTEX,
      fragmentShader: SPARK_FRAGMENT,
      uniforms: sparkUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sparkMesh = new THREE.Mesh(sparkGeo, sparkMat);
    sparkMesh.renderOrder = 8;
    bhGroup.add(sparkMesh);

    // 10. Monochrome FBX black hole geometry layer (asynchronous enhancement)
    const modelWrap = new THREE.Group();
    modelWrap.visible = false;
    bhGroup.add(modelWrap);

    const tuned: TunedMaterials = { ring: [], lights: [] };
    let spinPivot: THREE.Object3D | null = null;
    let modelLoaded = false;
    let modelAppear = 0;

    // Small silver-grey orbital satellite moon (preserving original orbiting planet)
    const planetMat = new THREE.MeshStandardMaterial({
      color: 0xc9cdd4,
      roughness: 0.78,
      metalness: 0.18,
    });
    const planet = new THREE.Mesh(new THREE.SphereGeometry(0.13, 28, 20), planetMat);
    bhGroup.add(planet);

    const diskLight = new THREE.PointLight(0xf1f2f4, 28, 36, 2);
    diskLight.position.set(0, 0.25, 0);
    bhGroup.add(diskLight);
    const ambient = new THREE.AmbientLight(0x303238, 0.45);
    scene.add(ambient);

    /* ---------------- deferred optional monochrome FBX enhancement ---------------- */
    // Defer FBX download & parsing until AFTER the 5-second intro finishes (and only on
    // high-tier desktop) so the intro countdown NEVER freezes or stutters from synchronous
    // multi-megabyte FBX/texture decoding.
    let cancelled = false;
    let fbxStarted = false;
    const startDeferredFbx = () => {
      if (cancelled || fbxStarted || qualityTier !== "high") return;
      fbxStarted = true;
      const assetBase = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
      const manager = new THREE.LoadingManager();
      const loader = new FBXLoader(manager);
      loader.setResourcePath(`${assetBase}${TEXTURE_DIR}`);
      THREE.Cache.enabled = true;

      loader.load(
        `${assetBase}${MODEL_FILE}`,
        (fbx) => {
          if (cancelled) {
            disposeHierarchy(fbx);
            return;
          }
          const importedPlanet = fbx.getObjectByName("Planet");
          if (importedPlanet?.parent) importedPlanet.parent.remove(importedPlanet);

          const box = new THREE.Box3().setFromObject(fbx);
          const size = box.getSize(new THREE.Vector3());
          const center = box.getCenter(new THREE.Vector3());
          const radius = Math.max(size.x, size.z) / 2 || 1;
          const k = MODEL_RADIUS / radius;

          const inner = new THREE.Group();
          inner.scale.setScalar(k);
          inner.position.copy(center).multiplyScalar(-k);
          inner.add(fbx);
          modelWrap.add(inner);

          const ringMeshes: THREE.Mesh[] = [];
          fbx.traverse((obj) => {
            const mesh = obj as THREE.Mesh;
            if (!mesh.isMesh) return;
            if (mesh.name === "black_hole_ring") ringMeshes.push(mesh);

            const source = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            const next = source.map((mat) => tuneModelMaterial(mat, tuned));
            source.forEach((mat) => mat?.dispose());
            mesh.material = next as THREE.Material | THREE.Material[];
          });

          if (ringMeshes.length > 0) {
            const pivot = new THREE.Group();
            for (const ring of ringMeshes) {
              const parent = ring.parent ?? fbx;
              if (!spinPivot) {
                parent.add(pivot);
                spinPivot = pivot;
              }
              pivot.add(ring);
            }
          }

          modelWrap.visible = true;
          modelLoaded = true;
          canvas.dataset.bh = "ready";
        },
        undefined,
        () => {
          if (!cancelled) canvas.dataset.bh = "procedural";
        }
      );
    };

    /* ---------------- gravitationally lensed monochrome starfield ---------------- */

    const STAR_COUNT =
      qualityTier === "high" ? 2600 : qualityTier === "medium" ? 1300 : 800;
    const starPositions = new Float32Array(STAR_COUNT * 3);
    const starSizes = new Float32Array(STAR_COUNT);
    const starPhases = new Float32Array(STAR_COUNT);
    const starTones = new Float32Array(STAR_COUNT);

    for (let i = 0; i < STAR_COUNT; i++) {
      const u = Math.random() * 2 - 1;
      const theta = Math.random() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      const radius = 26 + Math.random() * 42;
      starPositions[i * 3] = Math.cos(theta) * s * radius;
      starPositions[i * 3 + 1] = u * radius;
      starPositions[i * 3 + 2] = Math.sin(theta) * s * radius;
      starSizes[i] =
        Math.random() < 0.06 ? 2.4 + Math.random() * 1.6 : 0.7 + Math.random() * 1.25;
      starPhases[i] = Math.random();
      starTones[i] = Math.random();
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute("aSize", new THREE.BufferAttribute(starSizes, 1));
    starGeo.setAttribute("aPhase", new THREE.BufferAttribute(starPhases, 1));
    starGeo.setAttribute("aTone", new THREE.BufferAttribute(starTones, 1));

    const starUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uBhScreen: { value: new THREE.Vector2(0, 0) },
      uLens: { value: 1 },
      uAspect: { value: 1.6 },
    };
    const starMat = new THREE.ShaderMaterial({
      vertexShader: STAR_VERTEX,
      fragmentShader: STAR_FRAGMENT,
      uniforms: starUniforms,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    /* ---------------- controlled monochrome bloom post-processing ---------------- */

    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.28, 0.34, 0.72);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());

    /* ---------------- DOM section lookups ---------------- */

    const heroEl = document.getElementById("top");
    const aboutEl = document.getElementById("about");
    const labEl = document.getElementById("lab");
    const servicesEl = document.getElementById("services");
    const workEl =
      document.getElementById("products") ?? document.getElementById("work");
    const processEl = document.getElementById("process");
    const stackEl = document.getElementById("stack");
    const testimonialsEl =
      document.getElementById("testimonials") ?? document.getElementById("stack");
    const contactEl = document.getElementById("contact");
    const footerEl = document.querySelector<HTMLElement>("footer.footer");
    const labStage = labEl?.querySelector<HTMLElement>(".lab-stage") ?? null;
    const navEl = document.querySelector<HTMLElement>(".nav");

    /* ---------------- poses across every section ---------------- */

    const poses: Record<PoseId, Pose> = {
      hero: makePose("hero"),
      manifesto: makePose("manifesto"),
      lab: makePose("lab"),
      services: makePose("services"),
      work: makePose("work"),
      process: makePose("process"),
      stack: makePose("stack"),
      testimonials: makePose("testimonials"),
      contact: makePose("contact"),
      footer: makePose("footer"),
    };

    const view = {
      parallaxX: 0.85,
      parallaxY: 0.4,
      small: false,
      mobile: false,
      baseBloom: 0.44,
      dprCap: qualityTier === "high" ? 1.75 : qualityTier === "medium" ? 1.4 : 1.15,
    };

    let viewportH = window.innerHeight;
    let viewportW = window.innerWidth;
    let activeDpr = 1;

    // Cached document section tops (refreshed on resize / layout change — avoids
    // 10x per-frame getBoundingClientRect() layout thrashing!)
    const secTops = {
      about: 900,
      aboutH: 2700,
      lab: 3600,
      labH: 900,
      services: 4500,
      work: 5400,
      process: 6300,
      stack: 7200,
      testimonials: 8100,
      contact: 9000,
      footer: 9900,
    };

    const measureSections = () => {
      const sy = window.scrollY;
      const vh = viewportH || window.innerHeight || 800;
      const topOf = (el: HTMLElement | null, fb: number) =>
        el ? sy + el.getBoundingClientRect().top : fb;

      secTops.about = topOf(aboutEl, vh);
      secTops.aboutH = aboutEl ? aboutEl.offsetHeight : vh * 3;
      if (labEl) {
        const lr = labEl.getBoundingClientRect();
        secTops.lab = sy + lr.top;
        secTops.labH = lr.height;
      } else {
        secTops.lab = secTops.about + secTops.aboutH;
        secTops.labH = vh;
      }
      secTops.services = topOf(servicesEl, secTops.lab + secTops.labH);
      secTops.work = topOf(workEl, secTops.services + vh);
      secTops.process = topOf(processEl, secTops.work + vh);
      secTops.stack = topOf(stackEl, secTops.process + vh);
      secTops.testimonials = topOf(testimonialsEl, secTops.stack + vh);
      secTops.contact = topOf(contactEl, secTops.testimonials + vh);
      secTops.footer = topOf(footerEl, secTops.contact + vh);
    };

    const applyResolution = (dprScale = 1) => {
      const w = viewportW;
      const h = viewportH;
      if (w === 0 || h === 0) return;
      activeDpr = Math.max(0.8, Math.min(window.devicePixelRatio || 1, view.dprCap) * dprScale);
      renderer.setPixelRatio(activeDpr);
      renderer.setSize(w, h, false);
      composer.setPixelRatio(activeDpr);
      composer.setSize(w, h);
      // Half-resolution bloom on mobile cuts GPU fill-rate cost ~65% with identical look
      if (view.mobile) {
        bloom.setSize(Math.max(1, Math.round(w * 0.5)), Math.max(1, Math.round(h * 0.5)));
      }
      starUniforms.uPixelRatio.value = activeDpr;
      vortexUniforms.uPixelRatio.value = activeDpr;
      starUniforms.uAspect.value = w / h;
    };

    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (w === 0 || h === 0) return;
      viewportH = h;
      viewportW = w;

      const mobile = w < 980;
      const small = w < 600;
      const mobileLandscape = mobile && w > h && h < 540;
      view.mobile = mobile;
      view.small = small;

      // Adapt FOV for portrait vs landscape mobile for balanced black hole framing
      camera.fov = mobile ? (mobileLandscape ? 42 : 45) : 40;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();

      const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
      const targetD = Math.min(w * 0.84, 520, h * 0.54);
      const mobileCamZ = (MODEL_RADIUS * h) / (targetD * tanHalfFov);
      const mobileCamY = mobileCamZ * 0.22;

      const heroPadTop = heroEl
        ? parseFloat(getComputedStyle(heroEl).paddingTop) || h * 0.42
        : h * 0.42;
      const navH = navEl ? navEl.getBoundingClientRect().height : 64;
      const bandTop = navH + 8;
      const bandBottom = Math.max(heroPadTop - 6, bandTop + 72);
      const heroRingY = THREE.MathUtils.clamp(
        (bandTop + bandBottom) / 2,
        bandTop + 26,
        bandBottom - 6
      );
      const heroPt = screenToWorldZ0(
        w / 2,
        heroRingY,
        mobileCamY,
        mobileCamZ,
        w,
        h,
        camera.fov
      );

      /* 1. HERO — massive monochrome black hole + luminous silver rings + polar dust (Ref #2) */
      Object.assign(
        poses.hero,
        mobileLandscape
          ? {
              bhX: 2.35,
              bhY: 0.1,
              scale: 0.88,
              camZ: 10.8,
              camY: 1.75,
              tilt: -0.13,
              yaw: 0,
              pitch: 0.06,
              dim: 0,
              glow: 1.0,
              funnel: 0.1,
              filament: 0.4,
              rings: 0.2,
              beam: 0.0,
              spread: 0,
            }
          : mobile
            ? {
                bhX: heroPt.x,
                bhY: heroPt.y,
                scale: 1,
                camZ: mobileCamZ,
                camY: mobileCamY,
                tilt: -0.15,
                yaw: 0,
                pitch: 0.2,
                dim: 0,
                glow: 1.0,
                funnel: 0.1,
                filament: 0.42,
                rings: 0.22,
                beam: 0.0,
                spread: 0,
              }
            : {
                bhX: w < 1280 ? 2.2 : 2.65,
                bhY: 0.05,
                scale: 1.04,
                camZ: 10.1,
                camY: 1.65,
                tilt: -0.13,
                yaw: 0,
                pitch: 0.03,
                dim: 0,
                glow: 1.0,
                funnel: 0.1,
                filament: 0.44,
                rings: 0.22,
                beam: 0.0,
                spread: 0,
              }
      );

      /* 2. ABOUT / MANIFESTO — chapters morph funnel, disk & lensing */
      const maniCamZ = mobileCamZ * 1.1;
      const maniCamY = mobileCamY * 1.1;
      const maniPt = screenToWorldZ0(
        w / 2,
        h * (small ? 0.48 : 0.44),
        maniCamY,
        maniCamZ,
        w,
        h,
        camera.fov
      );
      Object.assign(
        poses.manifesto,
        mobile
          ? {
              bhX: maniPt.x,
              bhY: maniPt.y,
              scale: 0.98,
              camZ: maniCamZ,
              camY: maniCamY,
              tilt: -0.14,
              yaw: 0.12,
              pitch: 0.22,
              dim: 0.16,
              glow: 0.96,
              funnel: 0.45,
              filament: 0.62,
              rings: 0.28,
              beam: 0.0,
              spread: 0.04,
            }
          : {
              bhX: 0.45,
              bhY: 0.12,
              scale: 0.92,
              camZ: 10.4,
              camY: 1.65,
              tilt: -0.09,
              yaw: 0.16,
              pitch: 0.05,
              dim: 0.24,
              glow: 0.94,
              funnel: 0.45,
              filament: 0.65,
              rings: 0.28,
              beam: 0.0,
              spread: 0.04,
            }
      );

      /* 3. INTERACTIVE LAB — pinned live to .lab-stage */
      const stageRect = labStage?.getBoundingClientRect();
      const stageW = stageRect && stageRect.width > 0 ? stageRect.width : w * 0.9;
      const stageH = stageRect && stageRect.height > 0 ? stageRect.height : h * 0.5;
      const labScale = mobile
        ? THREE.MathUtils.clamp(
            Math.min(stageW * 0.86, stageH * 1.32) / targetD,
            0.55,
            1.02
          )
        : 1.0;

      Object.assign(
        poses.lab,
        mobile
          ? {
              bhX: 0,
              bhY: 0,
              scale: labScale,
              camZ: mobileCamZ,
              camY: mobileCamY,
              tilt: -0.14,
              yaw: 0.28,
              pitch: 0.18,
              dim: 0,
              glow: 1.0,
              funnel: 0.18,
              filament: 0.52,
              rings: 0.26,
              beam: 0.0,
              spread: 0,
            }
          : {
              bhX: 2.1,
              bhY: 0,
              scale: 1,
              camZ: 9.5,
              camY: 1.75,
              tilt: -0.12,
              yaw: 0.28,
              pitch: 0.02,
              dim: 0,
              glow: 1.0,
              funnel: 0.18,
              filament: 0.52,
              rings: 0.26,
              beam: 0.0,
              spread: 0,
            }
      );

      /* 4. SERVICES — calmer flowing silver particles */
      Object.assign(poses.services, {
        bhX: mobile ? 0 : -2.6,
        bhY: mobile ? 0.5 : -0.4,
        scale: mobile ? 0.82 : 0.86,
        camZ: mobile ? mobileCamZ * 1.25 : 13.4,
        camY: mobile ? mobileCamY * 1.2 : 2.8,
        tilt: 0.12,
        yaw: -0.35,
        pitch: 0.24,
        dim: 0.54,
        glow: 0.72,
        funnel: 0.12,
        filament: 0.52,
        rings: 0.24,
        beam: 0.05,
        spread: 0.38,
      });

      /* 5. WORK / PORTFOLIO — sweeping oblique gravitational curves */
      Object.assign(poses.work, {
        bhX: mobile ? 0 : 2.7,
        bhY: 0.2,
        scale: mobile ? 0.84 : 0.92,
        camZ: mobile ? mobileCamZ * 1.2 : 12.6,
        camY: mobile ? mobileCamY * 1.15 : 2.3,
        tilt: -0.22,
        yaw: 0.42,
        pitch: 0.18,
        dim: 0.56,
        glow: 0.76,
        funnel: 0.32,
        filament: 0.78,
        rings: 0.32,
        beam: 0.08,
        spread: 0.22,
      });

      /* 6. PROCESS — illuminated concentric orbital trajectories */
      Object.assign(poses.process, {
        bhX: mobile ? 0 : -2.1,
        bhY: -0.15,
        scale: mobile ? 0.84 : 0.94,
        camZ: mobile ? mobileCamZ * 1.18 : 12.2,
        camY: mobile ? mobileCamY * 1.35 : 4.2,
        tilt: -0.06,
        yaw: -0.2,
        pitch: 0.36,
        dim: 0.54,
        glow: 0.78,
        funnel: 0.16,
        filament: 0.58,
        rings: 0.68,
        beam: 0.12,
        spread: 0.16,
      });

      /* 7. STACK / TECHNOLOGY — structured cosmic particle lattice */
      Object.assign(poses.stack, {
        bhX: 0,
        bhY: 0.1,
        scale: mobile ? 0.8 : 0.86,
        camZ: mobile ? mobileCamZ * 1.28 : 13.8,
        camY: mobile ? mobileCamY * 1.25 : 3.4,
        tilt: 0.04,
        yaw: 0.1,
        pitch: 0.3,
        dim: 0.62,
        glow: 0.68,
        funnel: 0.08,
        filament: 0.48,
        rings: 0.48,
        beam: 0.06,
        spread: 0.46,
      });

      /* 8. TESTIMONIALS — quiet serene deep-space atmosphere */
      Object.assign(poses.testimonials, {
        bhX: mobile ? 0 : 1.6,
        bhY: -0.2,
        scale: mobile ? 0.76 : 0.8,
        camZ: mobile ? mobileCamZ * 1.35 : 14.8,
        camY: mobile ? mobileCamY * 1.1 : 2.1,
        tilt: -0.08,
        yaw: 0.22,
        pitch: 0.14,
        dim: 0.68,
        glow: 0.6,
        funnel: 0.04,
        filament: 0.3,
        rings: 0.22,
        beam: 0.08,
        spread: 0.55,
      });

      /* 9. CONTACT — Ref Image 1: distant dark singularity + concentric orbital rings + vertical white beam */
      Object.assign(poses.contact, {
        bhX: mobile ? 0 : -1.55,
        bhY: mobile ? -1.15 : -1.35,
        scale: mobile ? 0.88 : 0.96,
        camZ: mobile ? mobileCamZ * 1.16 : 11.4,
        camY: mobile ? mobileCamY * 1.9 : 5.2,
        tilt: 0,
        yaw: 0,
        pitch: 0.08,
        dim: 0.36,
        glow: 0.96,
        funnel: 0.34,
        filament: 0.42,
        rings: 0.98,
        beam: 1.0,
        spread: 0.08,
      });

      /* 10. FOOTER — peaceful pullback into absolute black deep space */
      Object.assign(poses.footer, {
        bhX: 0,
        bhY: -1.6,
        scale: 0.72,
        camZ: mobile ? mobileCamZ * 1.45 : 16.5,
        camY: mobile ? mobileCamY * 1.3 : 3.2,
        tilt: 0,
        yaw: 0,
        pitch: 0.1,
        dim: 0.76,
        glow: 0.48,
        funnel: 0.06,
        filament: 0.18,
        rings: 0.35,
        beam: 0.32,
        spread: 0.5,
      });

      view.parallaxX = mobile ? 0.35 : 0.85;
      view.parallaxY = mobile ? 0.22 : 0.4;
      view.baseBloom = mobile ? 0.22 : 0.28;
      view.dprCap = mobile
        ? lowEndDevice
          ? 1.05
          : 1.25
        : lowEndDevice
          ? 1.3
          : 1.5;

      applyResolution(1);
      measureSections();
    };

    resize();
    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("orientationchange", resize, { passive: true });

    // Re-measure cached section offsets whenever document height changes (e.g. accordion open)
    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => measureSections())
        : null;
    ro?.observe(document.body);

    // Precompile all GLSL shader programs upfront BEFORE starting the intro countdown
    // so zero mid-countdown shader compilation stalls can occur.
    try {
      renderer.compile(scene, camera);
    } catch {
      /* non-fatal */
    }
    canvas.dataset.bh = "procedural";

    /* ---------------- graceful WebGL context loss recovery ---------------- */

    let contextLost = false;
    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
    };
    const onContextRestored = () => {
      contextLost = false;
      resize();
    };
    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);

    /* ---------------- desktop pointer parallax ---------------- */

    const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const onPointerMove = (e: PointerEvent) => {
      if (coarsePointer) return;
      pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    /* ---------------- animation & adaptive FPS governor ---------------- */

    const cur = makePose("hero");
    const target = makePose("hero");
    let started = false;
    let raf = 0;
    let lastDim = -1;
    let lastFrame = performance.now();
    const startTime = lastFrame;

    // Adaptive quality scaling if frame time exceeds threshold
    let slowFrameAccum = 0;
    let dprScale = 1;

    // Damped Lab controls
    let spinCur = sceneControls.spin;
    let heatCur = sceneControls.heat;
    let lensCur = sceneControls.lens;
    let yawCur = sceneControls.yaw;
    let pitchCur = sceneControls.pitch;
    let spinT = 0;
    let planetT = 0;

    const bhWorldCenter = new THREE.Vector3();
    const keys: { y: number; pose: Pose }[] = [];
    let warmupFrames = 0;
    let fbxScheduled = false;

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);

      if (contextLost || document.hidden || navEl?.classList.contains("is-open")) {
        lastFrame = now;
        return;
      }

      const rawDt = (now - lastFrame) / 1000;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      lastFrame = now;
      const elapsed = Math.max((now - startTime) / 1000, 0);
      const t = elapsed * timeScale;

      // Authoritative frame-rate-independent intro timeline: only begins advancing AFTER
      // shaders are compiled and 2 warm-up frames have rendered smoothly.
      if (warmupFrames >= 2 && !sceneControls.sceneReady) {
        sceneControls.sceneReady = true;
      }
      if (
        sceneControls.introActive &&
        !sceneControls.introSkipped &&
        !reducedMotion &&
        sceneControls.sceneReady
      ) {
        sceneControls.introElapsed = Math.min(
          sceneControls.introElapsed + dt,
          INTRO_DURATION
        );
        sceneControls.introProgress = sceneControls.introElapsed / INTRO_DURATION;
        sceneControls.onIntroFrame?.({
          elapsed: sceneControls.introElapsed,
          progress: sceneControls.introProgress,
          ready: true,
          done: sceneControls.introElapsed >= INTRO_DURATION,
        });
      } else if (sceneControls.introActive && !sceneControls.sceneReady) {
        sceneControls.onIntroFrame?.({
          elapsed: 0,
          progress: 0,
          ready: false,
          done: false,
        });
      }

      // Schedule optional high-tier desktop FBX enhancement strictly AFTER intro finishes
      if (!sceneControls.introActive && !fbxScheduled && qualityTier === "high") {
        fbxScheduled = true;
        window.setTimeout(startDeferredFbx, 1200);
      }

      // Lightweight adaptive quality check (downgrades DPR slightly if sustained < 34 FPS)
      if (elapsed > 2.5 && rawDt > 0.03 && rawDt < 0.25 && dprScale > 0.72) {
        slowFrameAccum += rawDt;
        if (slowFrameAccum > 2.2) {
          dprScale = Math.max(0.72, dprScale - 0.14);
          applyResolution(dprScale);
          slowFrameAccum = 0;
        }
      } else {
        slowFrameAccum = Math.max(0, slowFrameAccum - dt * 0.5);
      }

      /* ---------- scroll choreography using cached section offsets (zero layout thrash) ---------- */
      const y = window.scrollY;
      const vh = viewportH;

      const aboutTop = secTops.about;
      const labTop = secTops.lab;
      const labH = secTops.labH;
      const servicesTop = secTops.services;
      const workTop = secTops.work;
      const processTop = secTops.process;
      const stackTop = secTops.stack;
      const testTop = secTops.testimonials;
      const contactTop = secTops.contact;
      const footerTop = secTops.footer;

      const aboutTotal = secTops.aboutH - vh;
      const pinP = aboutTotal > 0 ? THREE.MathUtils.clamp((y - aboutTop) / aboutTotal, 0, 1) : 0;

      // Only query .lab-stage bounding rect when actually near the Lab section
      if (labStage && y + vh >= labTop - vh && y <= labTop + labH + vh) {
        const sr = labStage.getBoundingClientRect();
        if (sr.width > 0 && sr.height > 0) {
          const wpt = screenToWorldZ0(
            sr.left + sr.width / 2,
            sr.top + sr.height / 2,
            poses.lab.camY,
            poses.lab.camZ,
            viewportW,
            viewportH,
            camera.fov
          );
          poses.lab.bhX = wpt.x;
          poses.lab.bhY = wpt.y;
        }
      }

      /* ---------- scroll keyframes across the entire universe ---------- */
      let manifestW = 0;
      keys.length = 0;
      keys.push({ y: 0, pose: poses.hero });
      keys.push({ y: Math.max(aboutTop - vh * 0.85, 1), pose: poses.hero });
      keys.push({ y: aboutTop, pose: poses.manifesto });
      keys.push({ y: Math.max(labTop - vh, aboutTop + 1), pose: poses.manifesto });
      keys.push({ y: Math.max(labTop - vh * 0.32, aboutTop + 2), pose: poses.lab });
      keys.push({
        y: Math.max(labTop + labH - vh * 0.65, labTop - vh * 0.32 + 1),
        pose: poses.lab,
      });
      keys.push({ y: servicesTop - vh * 0.15, pose: poses.services });
      keys.push({ y: workTop - vh * 0.2, pose: poses.work });
      keys.push({ y: processTop - vh * 0.25, pose: poses.process });
      keys.push({ y: stackTop - vh * 0.25, pose: poses.stack });
      keys.push({ y: testTop - vh * 0.25, pose: poses.testimonials });
      keys.push({ y: contactTop - vh * 0.3, pose: poses.contact });
      keys.push({ y: footerTop - vh * 0.35, pose: poses.footer });

      for (let i = 1; i < keys.length; i++) {
        if (keys[i].y <= keys[i - 1].y) keys[i].y = keys[i - 1].y + 1;
      }

      const lastKey = keys[keys.length - 1];
      if (y <= keys[0].y) {
        copyPose(target, keys[0].pose);
      } else if (y >= lastKey.y) {
        copyPose(target, lastKey.pose);
      } else {
        for (let i = 0; i < keys.length - 1; i++) {
          const a = keys[i];
          const b = keys[i + 1];
          if (y >= a.y && y <= b.y) {
            const raw = THREE.MathUtils.clamp((y - a.y) / (b.y - a.y), 0, 1);
            const e = raw * raw * (3 - 2 * raw);
            for (const k of POSE_FIELDS) {
              target[k] = a.pose[k] + (b.pose[k] - a.pose[k]) * e;
            }
            manifestW =
              (a.pose.id === "manifesto" ? 1 - e : 0) +
              (b.pose.id === "manifesto" ? e : 0);
            break;
          }
        }
      }

      /* ---------- About chapters internal choreography ---------- */
      let chapterLensBoost = 1;
      if (manifestW > 0.001) {
        // Chapter 0 (Event Horizon): pull closer into deep dark funnel
        const ch0 = 1 - THREE.MathUtils.smoothstep(pinP, 0.22, 0.42);
        // Chapter 1 (Accretion Disk): sweeping tilted orbital rotation
        const ch1 =
          THREE.MathUtils.smoothstep(pinP, 0.26, 0.44) *
          (1 - THREE.MathUtils.smoothstep(pinP, 0.58, 0.76));
        // Chapter 2 (Gravitational Lens): amplified lensing halo + space-time web
        const ch2 = THREE.MathUtils.smoothstep(pinP, 0.62, 0.8);

        target.camZ += (-1.35 * ch0 + 0.1 * ch1 + 0.45 * ch2) * manifestW;
        target.funnel += (0.55 * ch0 - 0.1 * ch1 + 0.2 * ch2) * manifestW;
        target.filament += (-0.1 * ch0 + 0.15 * ch1 + 0.48 * ch2) * manifestW;
        target.yaw += (pinP - 0.5) * 0.95 * manifestW * (reducedMotion ? 0 : 1);
        target.pitch += (0.04 * ch0 + 0.22 * ch1 - 0.05 * ch2) * manifestW;
        chapterLensBoost = 1 + 0.45 * ch2 * manifestW;
      }

      /* ---------- 5-second Real-Time Monochrome Cinematic Intro Choreography ---------- */
      const introP = sceneControls.introProgress;
      const inIntro = sceneControls.introActive && !sceneControls.introSkipped && !reducedMotion;

      let introDiskReveal = 1;
      let introSparkOpacity = 0;
      let introGlobalVisibility = 1;

      if (inIntro) {
        // Smooth ease curves across the 5 seconds (0.0 -> 1.0)
        const ignite = THREE.MathUtils.smoothstep(introP, 0.06, 0.68);
        const reveal = THREE.MathUtils.smoothstep(introP, 0.2, 0.82);
        const handoff = THREE.MathUtils.smoothstep(introP, 0.68, 1.0);

        // Spark peaks at 0.08..0.28 then collapses into the black hole core
        introSparkOpacity =
          THREE.MathUtils.smoothstep(introP, 0.0, 0.12) *
          (1 - THREE.MathUtils.smoothstep(introP, 0.24, 0.52));

        introDiskReveal = reveal;
        introGlobalVisibility = THREE.MathUtils.smoothstep(introP, 0.08, 0.45);

        // Center the emerging singularity, sweeping smoothly into the Hero position at handoff
        target.bhX = THREE.MathUtils.lerp(0, poses.hero.bhX, handoff);
        target.bhY = THREE.MathUtils.lerp(0, poses.hero.bhY, handoff);
        target.camZ = THREE.MathUtils.lerp(
          view.mobile ? poses.hero.camZ * 1.48 : 16.5,
          poses.hero.camZ,
          THREE.MathUtils.smoothstep(introP, 0.12, 0.96)
        );
        target.camY = THREE.MathUtils.lerp(3.4, poses.hero.camY, handoff);
        target.scale = THREE.MathUtils.lerp(0.32, poses.hero.scale, ignite);
        target.yaw = THREE.MathUtils.lerp(-0.65, poses.hero.yaw, handoff);
        target.pitch = THREE.MathUtils.lerp(0.38, poses.hero.pitch, handoff);
        target.funnel = THREE.MathUtils.lerp(1.05, poses.hero.funnel, handoff);
        target.filament = THREE.MathUtils.lerp(0.85 * ignite, poses.hero.filament, handoff);
        target.rings = THREE.MathUtils.lerp(0.65 * ignite, poses.hero.rings, handoff);
        target.beam = THREE.MathUtils.lerp(0.55 * ignite, poses.hero.beam, handoff);
        target.dim = 0;
        target.glow = THREE.MathUtils.lerp(0.55, poses.hero.glow, ignite);
      }

      target.dim = THREE.MathUtils.clamp(target.dim, 0, 0.85);

      /* ---------- smooth pose damping ---------- */
      if (!started) {
        copyPose(cur, target);
        started = true;
      }
      const settle = reducedMotion
        ? 0.5
        : sceneControls.introSkipped
          ? 1 - Math.pow(0.0001, dt)
          : 1 - Math.pow(0.0014, dt);
      for (const k of POSE_FIELDS) {
        cur[k] += (target[k] - cur[k]) * settle;
      }

      /* ---------- damped lab controls ---------- */
      const kc = 1 - Math.pow(0.002, dt);
      spinCur += (sceneControls.spin - spinCur) * kc;
      heatCur += (sceneControls.heat - heatCur) * kc;
      lensCur += (sceneControls.lens - lensCur) * kc;
      yawCur += (sceneControls.yaw - yawCur) * kc;
      pitchCur += (sceneControls.pitch - pitchCur) * kc;

      spinT += dt * timeScale * spinCur;
      planetT += dt * timeScale * (0.5 + 0.5 * spinCur);

      /* ---------- subtle desktop pointer parallax ---------- */
      const damp = 1 - Math.pow(0.0018, dt);
      pointer.x += (pointer.tx - pointer.x) * damp;
      pointer.y += (pointer.ty - pointer.y) * damp;
      const px = reducedMotion || coarsePointer || inIntro ? 0 : pointer.x;
      const py = reducedMotion || coarsePointer || inIntro ? 0 : pointer.y;

      /* ---------- apply scene transforms ---------- */
      const drift = reducedMotion ? 0 : Math.sin(elapsed * 0.45) * 0.04;
      bhGroup.position.set(cur.bhX, cur.bhY + drift, 0);
      bhGroup.scale.setScalar(cur.scale);

      const autoYaw =
        sceneControls.autoOrbit && !reducedMotion ? Math.sin(elapsed * 0.11) * 0.15 : 0;

      bhGroup.rotation.z = cur.tilt + elapsed * 0.003 * timeScale - px * 0.045;
      bhGroup.rotation.x = cur.pitch + py * 0.04 + pitchCur;
      bhGroup.rotation.y = cur.yaw + px * 0.045 + yawCur + autoYaw;

      camera.position.x = px * view.parallaxX;
      camera.position.y = cur.camY - py * view.parallaxY;
      camera.position.z = cur.camZ;
      camera.lookAt(0, 0, 0);

      // Keep the lensed optical arch & intro spark facing the camera
      archMesh.quaternion.copy(bhGroup.quaternion).invert().multiply(camera.quaternion);
      sparkMesh.quaternion.copy(archMesh.quaternion);

      // Project black hole center to NDC for real-time starlight gravitational lensing
      bhWorldCenter.copy(bhGroup.position).project(camera);
      starUniforms.uBhScreen.value.set(bhWorldCenter.x, bhWorldCenter.y);

      /* ---------- update shader uniforms ---------- */
      const effectiveHeat = THREE.MathUtils.clamp(heatCur * cur.glow, 0.25, 2.2);
      const effectiveLens = THREE.MathUtils.clamp(lensCur * chapterLensBoost, 0.35, 2.4);

      diskUniforms.uTime.value = t;
      diskUniforms.uSpin.value = spinCur;
      diskUniforms.uHeat.value = effectiveHeat;
      diskUniforms.uReveal.value = introDiskReveal;
      diskUniforms.uOpacity.value = introGlobalVisibility * cur.glow;

      archUniforms.uTime.value = t;
      archUniforms.uSpin.value = spinCur;
      archUniforms.uLens.value = effectiveLens;
      archUniforms.uHeat.value = effectiveHeat;
      archUniforms.uOpacity.value = 0.92 * introGlobalVisibility * cur.glow;

      photonUniforms.uTime.value = t;
      photonUniforms.uHeat.value = effectiveHeat;
      photonUniforms.uLens.value = effectiveLens;
      photonUniforms.uOpacity.value = introGlobalVisibility;

      vortexUniforms.uTime.value = t;
      vortexUniforms.uSpin.value = spinCur;
      vortexUniforms.uFunnel.value = cur.funnel;
      vortexUniforms.uHeat.value = effectiveHeat;
      vortexUniforms.uSpread.value = cur.spread;
      vortexUniforms.uOpacity.value = THREE.MathUtils.clamp(
        0.3 + 0.7 * introGlobalVisibility,
        0.2,
        1.0
      );

      filamentUniforms.uTime.value = t;
      filamentUniforms.uSpin.value = spinCur;
      filamentUniforms.uLens.value = effectiveLens;
      filamentUniforms.uFunnel.value = cur.funnel;
      filamentUniforms.uOpacity.value = cur.filament * introGlobalVisibility;

      ringsUniforms.uTime.value = t;
      ringsUniforms.uSpin.value = spinCur;
      ringsUniforms.uOpacity.value = cur.rings * introGlobalVisibility;

      beamUniforms.uTime.value = t;
      beamUniforms.uHeat.value = effectiveHeat;
      beamUniforms.uOpacity.value = cur.beam * introGlobalVisibility;

      sparkUniforms.uTime.value = t;
      sparkUniforms.uOpacity.value = introSparkOpacity;
      sparkMesh.visible = introSparkOpacity > 0.005;

      starUniforms.uTime.value = t;
      starUniforms.uLens.value = effectiveLens * introGlobalVisibility;

      // Subtle monochrome FBX surface blend
      if (modelLoaded) {
        const grow = reducedMotion ? 0.5 : 1 - Math.pow(0.0018, dt);
        modelAppear += (1 - modelAppear) * grow;
        modelWrap.scale.setScalar(0.84 + 0.16 * modelAppear);
        if (spinPivot) spinPivot.rotation.y = spinT * 0.28;
        const fbxHeat = THREE.MathUtils.clamp(0.45 + 0.55 * effectiveHeat, 0.2, 1.8);
        for (const m of tuned.ring) {
          m.uniforms.uBrightness.value = fbxHeat;
          m.uniforms.uOpacity.value = 0.22 * introGlobalVisibility * cur.glow;
        }
        for (const m of tuned.lights) {
          m.uniforms.uBrightness.value = THREE.MathUtils.clamp(
            0.4 + 0.6 * effectiveLens,
            0.2,
            1.7
          );
          m.uniforms.uOpacity.value = 0.16 * introGlobalVisibility * cur.glow;
        }
      }

      // Controlled white bloom — crisp silver glow while preserving pitch-black void
      bloom.strength = THREE.MathUtils.clamp(
        view.baseBloom * (0.48 + 0.56 * heatCur) * (0.88 + 0.14 * lensCur) * cur.glow,
        0.1,
        0.58
      );

      // Monochrome satellite orbit
      const pa = 1.18 + planetT * 0.032;
      const pr = 5.75;
      const pz = Math.sin(pa) * pr;
      planet.position.set(Math.cos(pa) * pr, 0.85 + pz * 0.16, pz);
      planet.rotation.y = pa * 1.4;
      planet.visible = introGlobalVisibility > 0.4;

      // Subtle atmospheric dim veil to guarantee readable foreground copy while keeping live 3D visible
      if (Math.abs(cur.dim - lastDim) > 0.003) {
        lastDim = cur.dim;
        dimEl.style.opacity = cur.dim.toFixed(3);
      }

      composer.render();
      if (warmupFrames < 3) warmupFrames++;
    };

    raf = requestAnimationFrame(frame);

    /* ---------------- cleanup ---------------- */

    return () => {
      cancelled = true;
      delete canvas.dataset.bh;
      cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("orientationchange", resize);
      window.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach(disposeMaterial);
        else if (mat) disposeMaterial(mat);
      });
      composer.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <>
      <canvas ref={canvasRef} className="scene-canvas" aria-hidden="true" />
      <div ref={dimRef} className="scene-dim" aria-hidden="true" />
      {failed && (
        <div className="scene-fallback" aria-hidden="true">
          <div className="fallback-beam" />
          <div className="fallback-disk" />
          <div className="fallback-hole" />
        </div>
      )}
    </>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { TIER_PROFILES } from "@/lib/graphicsQuality";
import { sceneControls } from "@/lib/sceneControls";

export type ProjectCosmicVariant = "nova" | "orbit" | "pulsar";

/* ------------------------------------------------------------------ */
/*  Shared GLSL Shaders (Monochrome Cosmic Singularity Language)       */
/* ------------------------------------------------------------------ */

const PHOTON_RIM_VERT = /* glsl */ `
varying vec3 vNormalV;
varying vec3 vViewPos;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vNormalV = normalize(normalMatrix * normal);
  vViewPos = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}
`;

const PHOTON_RIM_FRAG = /* glsl */ `
uniform float uTime;
uniform float uPulse;
varying vec3 vNormalV;
varying vec3 vViewPos;
void main() {
  vec3 N = normalize(vNormalV);
  vec3 V = normalize(vViewPos);
  float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);
  float rim = pow(1.0 - ndotv, 8.5) * 0.65 + pow(1.0 - ndotv, 16.0) * 1.45;
  float breathe = 1.0 + uPulse * 0.16 * sin(uTime * 1.75);
  float lum = rim * breathe;
  vec3 col = mix(vec3(0.74, 0.755, 0.775), vec3(0.894, 0.898, 0.906), clamp(rim, 0.0, 1.0));
  gl_FragColor = vec4(col * lum, clamp(lum, 0.0, 1.0));
}
`;

const LENS_HALO_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv * 2.0 - 1.0;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const LENS_HALO_FRAG = /* glsl */ `
uniform float uTime;
uniform float uCoreR;
uniform float uIntensity;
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

  float voidMask = smoothstep(uCoreR, uCoreR + 0.015, r);
  float photonRing = exp(-pow((r - (uCoreR + 0.014)) / 0.014, 2.0)) * 1.05;

  float rArch = length(vec2(p.x * 0.88, p.y * 1.05));
  float archBand = exp(-pow((rArch - (uCoreR + 0.11)) / 0.085, 2.0));
  float vBias = pow(abs(sin(angle)), 0.85);
  float n = noise(vec2(angle * 4.0 + uTime * 0.14, rArch * 18.0));
  float wisps = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(rArch * 95.0 - n * 4.5), 1.5);

  float wingY = abs(p.y) / (0.1 + 0.18 * r);
  float wings = exp(-wingY * wingY * 2.6) * smoothstep(0.95, uCoreR + 0.06, r) * 0.22;

  float halo = (photonRing + archBand * vBias * wisps * 0.52 + wings) * voidMask * smoothstep(0.98, 0.52, r) * uIntensity;
  if (halo < 0.008) discard;
  vec3 col = mix(vec3(0.71, 0.725, 0.745), vec3(0.894, 0.898, 0.906), smoothstep(0.3, 1.0, halo));
  gl_FragColor = vec4(col * halo, clamp(halo * 0.85, 0.0, 0.92));
}
`;

/* --- Project 01 (Nebula Analytics): Inward-spiraling gravitational data particles --- */
const ANALYTICS_PARTICLE_VERT = /* glsl */ `
uniform float uTime;
uniform float uPixelRatio;

attribute float aRadiusMin;
attribute float aRadiusMax;
attribute float aAngle;
attribute float aSpeed;
attribute float aSeed;
attribute float aHeight;
attribute float aSize;
attribute float aTone;

varying float vAlpha;
varying float vTone;

void main() {
  // Seamless continuous inward spiral flow (data points converging into singularity)
  float cycle = fract(aSeed + uTime * aSpeed * 0.045);
  float r = mix(aRadiusMax, aRadiusMin, pow(cycle, 0.82));

  // Faster angular velocity near the core (Keplerian shear)
  float spiralTwist = 4.6 / max(1.0, r * 0.85);
  float theta = aAngle + uTime * aSpeed * 0.55 + spiralTwist + cycle * 2.6;

  // Subtle gravitational funnel depression + organic turbulence
  float funnel = -0.82 / pow(max(r * 0.72, 0.7), 1.35);
  float turb = sin(theta * 3.0 + r * 1.4 - uTime * 0.55) * 0.08;
  float y = aHeight * (r / aRadiusMax) + funnel + turb;

  vec3 pos = vec3(cos(theta) * r, y, sin(theta) * r);
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;

  float edgeFade = smoothstep(0.0, 0.14, cycle) * smoothstep(1.0, 0.86, cycle);
  float innerGlow = 0.65 + 0.75 * exp(-(r - aRadiusMin) * 0.65);
  float twinkle = 0.72 + 0.28 * sin(uTime * (0.9 + aTone * 1.6) + aSeed * 41.0);

  vAlpha = edgeFade * innerGlow * twinkle * 0.92;
  vTone = aTone;
  gl_PointSize = clamp(aSize * uPixelRatio * (24.0 / max(2.0, -mv.z)), 1.0, 3.8 * uPixelRatio);
}
`;

/* --- Project 02 (Orbit Commerce): Multi-inclination elliptical orbital flow --- */
const COMMERCE_PARTICLE_VERT = /* glsl */ `
uniform float uTime;
uniform float uPixelRatio;

attribute float aRadiusX;
attribute float aRadiusZ;
attribute float aAngle;
attribute float aSpeed;
attribute float aTiltX;
attribute float aTiltZ;
attribute float aSize;
attribute float aTone;
attribute float aTrail;

varying float vAlpha;
varying float vTone;

void main() {
  float theta = aAngle + uTime * aSpeed;
  vec3 p = vec3(cos(theta) * aRadiusX, 0.0, sin(theta) * aRadiusZ);

  // Rotate particle into its assigned inclined orbital plane
  float cx = cos(aTiltX), sx = sin(aTiltX);
  float cz = cos(aTiltZ), sz = sin(aTiltZ);
  p = vec3(p.x, p.y * cx - p.z * sx, p.y * sx + p.z * cx);
  p = vec3(p.x * cz - p.y * sz, p.x * sz + p.y * cz, p.z);

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;

  // Bright traveling commerce pulses along orbital arcs
  float pulse = 0.55 + 0.55 * pow(0.5 + 0.5 * sin(theta * 2.0 - uTime * 0.9 + aTrail * 6.2831), 3.0);
  float depthFade = smoothstep(16.0, 6.0, -mv.z);
  vAlpha = pulse * depthFade * (0.45 + 0.55 * aTone);
  vTone = aTone;
  gl_PointSize = clamp(aSize * uPixelRatio * (26.0 / max(2.0, -mv.z)), 1.0, 4.0 * uPixelRatio);
}
`;

/* --- Project 03 (Pulsar AI): Orbital basin + vertical polar energy stream particles --- */
const PULSAR_PARTICLE_VERT = /* glsl */ `
uniform float uTime;
uniform float uPixelRatio;

attribute float aRadius;
attribute float aAngle;
attribute float aSpeed;
attribute float aHeight;
attribute float aSize;
attribute float aTone;
attribute float aIsStream;

varying float vAlpha;
varying float vTone;

void main() {
  vec3 pos;
  float alpha;
  if (aIsStream > 0.5) {
    // Upward & downward vertical polar particle streams
    float dir = aHeight >= 0.0 ? 1.0 : -1.0;
    float cycle = fract(abs(aHeight) * 0.22 + uTime * aSpeed * 0.24);
    float y = dir * (0.95 + cycle * 4.3);
    float spread = aRadius * (0.45 + cycle * 1.35);
    float theta = aAngle + uTime * 0.55 + cycle * 3.0;
    pos = vec3(cos(theta) * spread, y, sin(theta) * spread);
    alpha = smoothstep(0.0, 0.12, cycle) * smoothstep(1.0, 0.35, cycle) * 0.9;
  } else {
    // Swirling equatorial accretion basin with subtle rhythmic radial pulse
    float theta = aAngle + uTime * aSpeed;
    float wave = sin(aRadius * 2.4 - uTime * 1.65);
    float y = aHeight + wave * 0.055 - 0.55 / max(0.85, aRadius * 0.78);
    pos = vec3(cos(theta) * aRadius, y, sin(theta) * aRadius);
    float harmonic = 0.72 + 0.28 * pow(0.5 + 0.5 * wave, 2.0);
    alpha = smoothstep(0.95, 1.35, aRadius) * smoothstep(5.4, 2.6, aRadius) * harmonic;
  }

  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;

  vAlpha = alpha * (0.65 + 0.35 * sin(uTime * 1.4 + aAngle * 7.0));
  vTone = aTone;
  gl_PointSize = clamp(aSize * uPixelRatio * (24.0 / max(2.0, -mv.z)), 1.0, 3.8 * uPixelRatio);
}
`;

const FINE_PARTICLE_FRAG = /* glsl */ `
varying float vAlpha;
varying float vTone;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c) * 2.0;
  float a = pow(smoothstep(1.0, 0.0, d), 2.7) * vAlpha;
  if (a < 0.015) discard;
  vec3 col = mix(vec3(0.62, 0.64, 0.67), vec3(0.885, 0.892, 0.905), vTone);
  gl_FragColor = vec4(col * a * 1.28, clamp(a, 0.0, 1.0));
}
`;

const FILAMENT_VERT = /* glsl */ `
uniform float uTime;
uniform float uWarp;
attribute float aProgress;
attribute float aSeed;
varying float vProgress;
varying float vSeed;
void main() {
  vec3 p = position;
  float r = length(p.xz);
  float angle = atan(p.z, p.x);
  float twist = uTime * 0.14 / max(0.75, r * 0.55);
  float wave = sin(r * 1.7 - uTime * 0.8 + aSeed * 6.2831) * uWarp;
  vec3 warped = vec3(cos(angle + twist) * r, p.y + wave, sin(angle + twist) * r);
  vProgress = aProgress;
  vSeed = aSeed;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(warped, 1.0);
}
`;

const FILAMENT_FRAG = /* glsl */ `
uniform float uTime;
uniform float uOpacity;
varying float vProgress;
varying float vSeed;
void main() {
  float ends = smoothstep(0.0, 0.15, vProgress) * smoothstep(1.0, 0.85, vProgress);
  float pulse = 0.4 + 0.6 * pow(0.5 + 0.5 * sin(vProgress * 9.0 - uTime * 1.25 + vSeed * 17.0), 3.0);
  float a = ends * pulse * uOpacity;
  if (a < 0.01) discard;
  vec3 col = mix(vec3(0.70, 0.715, 0.74), vec3(0.894, 0.898, 0.906), pulse * 0.7);
  gl_FragColor = vec4(col * a, clamp(a, 0.0, 0.9));
}
`;

const PULSAR_BEAM_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const PULSAR_BEAM_FRAG = /* glsl */ `
uniform float uTime;
varying vec2 vUv;
void main() {
  float x = abs(vUv.x - 0.5) * 2.0;
  float y = vUv.y;

  // Narrow, refined white energy needle + subtle rising computational pulse
  float needle = exp(-x * x * 460.0) * 1.65;
  float innerGlow = exp(-x * x * 42.0) * 0.42;
  float mist = exp(-x * x * mix(12.0, 28.0, y)) * 0.18;

  float rhythmicPulse = 0.82 + 0.18 * sin(y * 10.0 - uTime * 1.8);
  float breathe = 0.9 + 0.1 * sin(uTime * 1.45);
  float verticalFade = smoothstep(0.0, 0.06, y) * pow(1.0 - smoothstep(0.08, 1.0, y), 1.2);
  float coreFlare = exp(-pow((y - 0.06) / 0.075, 2.0)) * exp(-x * x * 28.0) * 0.85;
  float node = exp(-pow((y - (0.35 + 0.35 * fract(uTime * 0.12))) / 0.016, 2.0)) * exp(-x * x * 200.0) * 0.85;

  float lum = ((needle + innerGlow + mist) * verticalFade * rhythmicPulse + coreFlare + node * 0.55) * breathe;
  if (lum < 0.008) discard;
  vec3 col = mix(vec3(0.753, 0.765, 0.785), vec3(0.894, 0.898, 0.906), clamp(needle + coreFlare, 0.0, 1.0));
  gl_FragColor = vec4(col * lum, clamp(lum, 0.0, 1.0));
}
`;

const PULSAR_RINGS_VERT = /* glsl */ `
varying vec2 vLocal;
void main() {
  vLocal = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const PULSAR_RINGS_FRAG = /* glsl */ `
uniform float uTime;
varying vec2 vLocal;
void main() {
  float r = length(vLocal);
  if (r < 1.02 || r > 4.6) discard;
  float angle = atan(vLocal.y, vLocal.x);

  // Thin flowing luminous concentric rings + subtle rhythmic ripple
  float ring = smoothstep(0.94, 0.995, abs(sin(r * 13.0 - uTime * 0.55)));
  float micro = smoothstep(0.96, 0.998, abs(sin(r * 28.0 + angle * 2.0 - uTime * 0.3))) * 0.35;
  float ripple = 0.72 + 0.28 * sin(r * 3.0 - uTime * 1.7);
  float innerRim = exp(-pow((r - 1.55) / 0.12, 2.0)) * 0.55;

  float mask = smoothstep(1.02, 1.25, r) * smoothstep(4.6, 2.8, r);
  float lum = (ring * 0.65 + micro + innerRim) * ripple * mask;
  if (lum < 0.01) discard;
  vec3 col = mix(vec3(0.71, 0.725, 0.745), vec3(0.894, 0.898, 0.906), clamp(ring + innerRim, 0.0, 1.0));
  gl_FragColor = vec4(col * lum, clamp(lum, 0.0, 0.9));
}
`;

/* ------------------------------------------------------------------ */
/*  Scene Builders (3 distinct cosmic identities)                      */
/* ------------------------------------------------------------------ */

type BuiltScene = {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  update: (time: number, dpr: number, width: number, height: number) => void;
  dispose: () => void;
};

function buildStarBackdrop(count: number): {
  points: THREE.Points;
  uniforms: { uTime: { value: number }; uPixelRatio: { value: number } };
} {
  const pos = new Float32Array(count * 3);
  const size = new Float32Array(count);
  const tone = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const theta = Math.random() * Math.PI * 2;
    const u = Math.random() * 2 - 1;
    const s = Math.sqrt(1 - u * u);
    const r = 10 + Math.random() * 14;
    pos[i * 3] = Math.cos(theta) * s * r;
    pos[i * 3 + 1] = u * r;
    pos[i * 3 + 2] = Math.sin(theta) * s * r;
    size[i] = 0.6 + Math.random() * 1.1;
    tone[i] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  geo.setAttribute("aTone", new THREE.BufferAttribute(tone, 1));
  const uniforms = { uTime: { value: 0 }, uPixelRatio: { value: 1 } };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uPixelRatio;
      attribute float aSize;
      attribute float aTone;
      varying float vAlpha;
      varying float vTone;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        vAlpha = (0.35 + 0.35 * sin(uTime * (0.6 + aTone) + position.x * 3.0));
        vTone = aTone;
        gl_PointSize = clamp(aSize * uPixelRatio * (22.0 / max(4.0, -mv.z)), 1.0, 2.5 * uPixelRatio);
      }
    `,
    fragmentShader: FINE_PARTICLE_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  return { points: new THREE.Points(geo, mat), uniforms };
}

function buildCurvedFilaments(
  curveCount: number,
  segments: number,
  rMin: number,
  rMax: number,
  spiralFactor: number
) {
  const verts = curveCount * segments * 2;
  const pos = new Float32Array(verts * 3);
  const prog = new Float32Array(verts);
  const seed = new Float32Array(verts);
  let idx = 0;

  for (let c = 0; c < curveCount; c++) {
    const sVal = c / curveCount;
    const baseAngle = sVal * Math.PI * 2 + ((c * 1.61803) % 1) * 0.4;
    const yTilt = ((c % 7) - 3) * 0.14;
    const r0 = rMin + (c % 3) * 0.15;
    const r1 = rMax - (c % 4) * 0.35;

    for (let s = 0; s < segments; s++) {
      const t0 = s / segments;
      const t1 = (s + 1) / segments;
      for (let k = 0; k < 2; k++) {
        const t = k === 0 ? t0 : t1;
        const r = THREE.MathUtils.lerp(r0, r1, Math.pow(t, 1.1));
        const theta = baseAngle + t * spiralFactor * Math.PI * 0.72;
        const y = Math.sin(t * Math.PI) * yTilt * (r * 0.24) - Math.exp(-t * 3.5) * 0.3;
        pos[idx * 3] = Math.cos(theta) * r;
        pos[idx * 3 + 1] = y;
        pos[idx * 3 + 2] = Math.sin(theta) * r;
        prog[idx] = t;
        seed[idx] = sVal;
        idx++;
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aProgress", new THREE.BufferAttribute(prog, 1));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  return geo;
}

function disposeScene(scene: THREE.Scene) {
  scene.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    const mat = m.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
    else if (mat) mat.dispose();
  });
}

/* ---------- 01. Nebula Analytics: Gravitational Particle Singularity ---------- */
function buildAnalyticsScene(compact: boolean): BuiltScene {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x030406);
  const camera = new THREE.PerspectiveCamera(42, 4 / 3, 0.1, 80);
  camera.position.set(0, 2.55, 8.7);
  camera.lookAt(0, -0.05, 0);

  const root = new THREE.Group();
  root.rotation.z = -0.22;
  scene.add(root);

  // Pitch-black event horizon void
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(1.02, 40, 32),
    new THREE.MeshBasicMaterial({ color: 0x000000, depthWrite: true })
  );
  core.renderOrder = 4;
  root.add(core);

  // Razor-thin Fresnel photon sphere
  const photonUniforms = { uTime: { value: 0 }, uPulse: { value: 0.35 } };
  const photon = new THREE.Mesh(
    new THREE.SphereGeometry(1.06, 40, 32),
    new THREE.ShaderMaterial({
      vertexShader: PHOTON_RIM_VERT,
      fragmentShader: PHOTON_RIM_FRAG,
      uniforms: photonUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  photon.renderOrder = 5;
  root.add(photon);

  // Gravitationally lensed upper/lower light arch
  const archUniforms = {
    uTime: { value: 0 },
    uCoreR: { value: 0.225 },
    uIntensity: { value: 0.85 },
  };
  const arch = new THREE.Mesh(
    new THREE.PlaneGeometry(9.2, 9.2),
    new THREE.ShaderMaterial({
      vertexShader: LENS_HALO_VERT,
      fragmentShader: LENS_HALO_FRAG,
      uniforms: archUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  arch.renderOrder = 3;
  root.add(arch);

  // Thousands of fine inward-spiraling data particles
  const count = compact ? 1500 : 3400;
  const dummyPos = new Float32Array(count * 3);
  const rMin = new Float32Array(count);
  const rMax = new Float32Array(count);
  const angle = new Float32Array(count);
  const speed = new Float32Array(count);
  const seed = new Float32Array(count);
  const height = new Float32Array(count);
  const size = new Float32Array(count);
  const tone = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const isHalo = Math.random() > 0.78;
    rMin[i] = 1.12 + Math.random() * 0.28;
    rMax[i] = isHalo ? 4.4 + Math.random() * 1.9 : 3.2 + Math.random() * 2.2;
    angle[i] = Math.random() * Math.PI * 2;
    speed[i] = isHalo ? 0.22 + Math.random() * 0.24 : 0.42 + Math.random() * 0.55;
    seed[i] = Math.random();
    height[i] = isHalo ? (Math.random() - 0.5) * 1.9 : (Math.random() - 0.5) * 0.42;
    size[i] = Math.random() < 0.08 ? 2.1 + Math.random() * 1.1 : 0.75 + Math.random() * 1.15;
    tone[i] = Math.random();
  }

  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(dummyPos, 3));
  pGeo.setAttribute("aRadiusMin", new THREE.BufferAttribute(rMin, 1));
  pGeo.setAttribute("aRadiusMax", new THREE.BufferAttribute(rMax, 1));
  pGeo.setAttribute("aAngle", new THREE.BufferAttribute(angle, 1));
  pGeo.setAttribute("aSpeed", new THREE.BufferAttribute(speed, 1));
  pGeo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  pGeo.setAttribute("aHeight", new THREE.BufferAttribute(height, 1));
  pGeo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  pGeo.setAttribute("aTone", new THREE.BufferAttribute(tone, 1));

  const pUniforms = { uTime: { value: 0 }, uPixelRatio: { value: 1 } };
  const particles = new THREE.Points(
    pGeo,
    new THREE.ShaderMaterial({
      vertexShader: ANALYTICS_PARTICLE_VERT,
      fragmentShader: FINE_PARTICLE_FRAG,
      uniforms: pUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  particles.frustumCulled = false;
  root.add(particles);

  // Curved space-time filaments converging into the singularity
  const fUniforms = {
    uTime: { value: 0 },
    uWarp: { value: 0.08 },
    uOpacity: { value: 0.42 },
  };
  const filaments = new THREE.LineSegments(
    buildCurvedFilaments(compact ? 22 : 42, compact ? 22 : 34, 1.18, 4.9, 1.85),
    new THREE.ShaderMaterial({
      vertexShader: FILAMENT_VERT,
      fragmentShader: FILAMENT_FRAG,
      uniforms: fUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  root.add(filaments);

  const stars = buildStarBackdrop(compact ? 180 : 420);
  scene.add(stars.points);

  return {
    scene,
    camera,
    update(time, dpr, w, h) {
      camera.aspect = w / Math.max(1, h);
      camera.fov = w < 420 ? 46 : 42;
      camera.updateProjectionMatrix();

      root.rotation.y = time * 0.08;
      root.rotation.x = Math.sin(time * 0.25) * 0.05;
      arch.quaternion.copy(root.quaternion).invert().multiply(camera.quaternion);

      photonUniforms.uTime.value = time;
      archUniforms.uTime.value = time;
      pUniforms.uTime.value = time;
      pUniforms.uPixelRatio.value = dpr;
      fUniforms.uTime.value = time;
      stars.uniforms.uTime.value = time;
      stars.uniforms.uPixelRatio.value = dpr;
    },
    dispose: () => disposeScene(scene),
  };
}

/* ---------- 02. Orbit Commerce: Multi-Layer Orbital Flow System ---------- */
function buildCommerceScene(compact: boolean): BuiltScene {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x030406);
  const camera = new THREE.PerspectiveCamera(44, 4 / 3, 0.1, 80);
  camera.position.set(0.35, 3.65, 9.7);
  camera.lookAt(0, 0, 0);

  const root = new THREE.Group();
  scene.add(root);

  // Compact dark gravitational core + soft silver aura
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.72, 36, 28),
    new THREE.MeshBasicMaterial({ color: 0x000000, depthWrite: true })
  );
  core.renderOrder = 4;
  root.add(core);

  const photonUniforms = { uTime: { value: 0 }, uPulse: { value: 0.25 } };
  const photon = new THREE.Mesh(
    new THREE.SphereGeometry(0.76, 36, 28),
    new THREE.ShaderMaterial({
      vertexShader: PHOTON_RIM_VERT,
      fragmentShader: PHOTON_RIM_FRAG,
      uniforms: photonUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  photon.renderOrder = 5;
  root.add(photon);

  // 7 distinct thin inclined elliptical orbital paths (flowing light, not solid rings)
  const ORBITS = [
    { rx: 1.55, rz: 1.48, tx: 0.08, tz: -0.18, spd: 0.42, op: 0.45 },
    { rx: 2.15, rz: 1.98, tx: -0.22, tz: 0.14, spd: -0.32, op: 0.42 },
    { rx: 2.75, rz: 2.55, tx: 0.34, tz: -0.26, spd: 0.26, op: 0.38 },
    { rx: 3.35, rz: 3.05, tx: -0.14, tz: -0.12, spd: 0.2, op: 0.34 },
    { rx: 3.95, rz: 3.65, tx: 0.26, tz: 0.22, spd: -0.16, op: 0.28 },
    { rx: 4.55, rz: 4.18, tx: -0.3, tz: -0.08, spd: 0.13, op: 0.24 },
    { rx: 5.15, rz: 4.75, tx: 0.12, tz: 0.18, spd: 0.1, op: 0.2 },
  ];

  const ringLines: { mesh: THREE.LineLoop; speed: number }[] = [];
  const ringSegs = compact ? 72 : 112;
  for (const o of ORBITS) {
    const pts = new Float32Array(ringSegs * 3);
    for (let i = 0; i < ringSegs; i++) {
      const th = (i / ringSegs) * Math.PI * 2;
      pts[i * 3] = Math.cos(th) * o.rx;
      pts[i * 3 + 1] = 0;
      pts[i * 3 + 2] = Math.sin(th) * o.rz;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pts, 3));
    const mat = new THREE.LineBasicMaterial({
      color: 0xd8dce3,
      transparent: true,
      opacity: o.op,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const loop = new THREE.LineLoop(geo, mat);
    loop.rotation.set(o.tx, 0, o.tz);
    root.add(loop);
    ringLines.push({ mesh: loop, speed: o.spd * 0.25 });
  }

  // Fine particles streaming along those exact multi-inclination orbital tracks
  const count = compact ? 1500 : 3200;
  const dummyPos = new Float32Array(count * 3);
  const aRx = new Float32Array(count);
  const aRz = new Float32Array(count);
  const aAngle = new Float32Array(count);
  const aSpeed = new Float32Array(count);
  const aTx = new Float32Array(count);
  const aTz = new Float32Array(count);
  const aSize = new Float32Array(count);
  const aTone = new Float32Array(count);
  const aTrail = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const o = ORBITS[i % ORBITS.length];
    const jitter = (Math.random() - 0.5) * 0.24;
    aRx[i] = o.rx + jitter;
    aRz[i] = o.rz + jitter;
    aAngle[i] = Math.random() * Math.PI * 2;
    aSpeed[i] = o.spd * (0.85 + Math.random() * 0.35);
    aTx[i] = o.tx + (Math.random() - 0.5) * 0.04;
    aTz[i] = o.tz + (Math.random() - 0.5) * 0.04;
    aSize[i] = Math.random() < 0.07 ? 2.3 + Math.random() * 1.1 : 0.75 + Math.random() * 1.15;
    aTone[i] = Math.random();
    aTrail[i] = Math.random();
  }

  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(dummyPos, 3));
  pGeo.setAttribute("aRadiusX", new THREE.BufferAttribute(aRx, 1));
  pGeo.setAttribute("aRadiusZ", new THREE.BufferAttribute(aRz, 1));
  pGeo.setAttribute("aAngle", new THREE.BufferAttribute(aAngle, 1));
  pGeo.setAttribute("aSpeed", new THREE.BufferAttribute(aSpeed, 1));
  pGeo.setAttribute("aTiltX", new THREE.BufferAttribute(aTx, 1));
  pGeo.setAttribute("aTiltZ", new THREE.BufferAttribute(aTz, 1));
  pGeo.setAttribute("aSize", new THREE.BufferAttribute(aSize, 1));
  pGeo.setAttribute("aTone", new THREE.BufferAttribute(aTone, 1));
  pGeo.setAttribute("aTrail", new THREE.BufferAttribute(aTrail, 1));

  const pUniforms = { uTime: { value: 0 }, uPixelRatio: { value: 1 } };
  const particles = new THREE.Points(
    pGeo,
    new THREE.ShaderMaterial({
      vertexShader: COMMERCE_PARTICLE_VERT,
      fragmentShader: FINE_PARTICLE_FRAG,
      uniforms: pUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  particles.frustumCulled = false;
  root.add(particles);

  // Subtle flowing space-time connectivity curves
  const fUniforms = {
    uTime: { value: 0 },
    uWarp: { value: 0.06 },
    uOpacity: { value: 0.34 },
  };
  const filaments = new THREE.LineSegments(
    buildCurvedFilaments(compact ? 18 : 34, compact ? 20 : 30, 1.0, 5.1, 1.25),
    new THREE.ShaderMaterial({
      vertexShader: FILAMENT_VERT,
      fragmentShader: FILAMENT_FRAG,
      uniforms: fUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  root.add(filaments);

  const stars = buildStarBackdrop(compact ? 180 : 420);
  scene.add(stars.points);

  return {
    scene,
    camera,
    update(time, dpr, w, h) {
      camera.aspect = w / Math.max(1, h);
      camera.fov = w < 420 ? 48 : 44;
      camera.updateProjectionMatrix();

      root.rotation.y = time * 0.06;
      root.rotation.z = Math.sin(time * 0.2) * 0.04;
      for (const r of ringLines) {
        r.mesh.rotation.y = time * r.speed;
      }

      photonUniforms.uTime.value = time;
      pUniforms.uTime.value = time;
      pUniforms.uPixelRatio.value = dpr;
      fUniforms.uTime.value = time;
      stars.uniforms.uTime.value = time;
      stars.uniforms.uPixelRatio.value = dpr;
    },
    dispose: () => disposeScene(scene),
  };
}

/* ---------- 03. Pulsar AI: Cosmic Energy Singularity + Vertical Beam ---------- */
function buildPulsarScene(compact: boolean): BuiltScene {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x030406);
  const camera = new THREE.PerspectiveCamera(42, 4 / 3, 0.1, 80);
  camera.position.set(-0.25, 2.85, 9.2);
  camera.lookAt(0, 0.45, 0);

  const root = new THREE.Group();
  root.position.y = -0.55;
  scene.add(root);

  // Pitch-black central singularity
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.9, 38, 30),
    new THREE.MeshBasicMaterial({ color: 0x000000, depthWrite: true })
  );
  core.renderOrder = 5;
  root.add(core);

  // Rhythmic silver photon horizon
  const photonUniforms = { uTime: { value: 0 }, uPulse: { value: 0.75 } };
  const photon = new THREE.Mesh(
    new THREE.SphereGeometry(0.94, 38, 30),
    new THREE.ShaderMaterial({
      vertexShader: PHOTON_RIM_VERT,
      fragmentShader: PHOTON_RIM_FRAG,
      uniforms: photonUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  photon.renderOrder = 6;
  root.add(photon);

  // Thin luminous concentric accretion rings (Ref Image 1)
  const ringsUniforms = { uTime: { value: 0 } };
  const rings = new THREE.Mesh(
    new THREE.PlaneGeometry(9.2, 9.2),
    new THREE.ShaderMaterial({
      vertexShader: PULSAR_RINGS_VERT,
      fragmentShader: PULSAR_RINGS_FRAG,
      uniforms: ringsUniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    })
  );
  rings.rotation.x = Math.PI / 2;
  rings.renderOrder = 3;
  root.add(rings);

  // Narrow vertical white cosmic energy beam (upward primary + subtle downward counter-jet)
  const beamUniforms = { uTime: { value: 0 } };
  const beamMat = new THREE.ShaderMaterial({
    vertexShader: PULSAR_BEAM_VERT,
    fragmentShader: PULSAR_BEAM_FRAG,
    uniforms: beamUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const beamUpGeo = new THREE.PlaneGeometry(1.55, 6.2);
  beamUpGeo.translate(0, 4.02, 0);
  const beamUpA = new THREE.Mesh(beamUpGeo, beamMat);
  const beamUpB = new THREE.Mesh(beamUpGeo, beamMat);
  beamUpB.rotation.y = Math.PI / 2;
  beamUpA.renderOrder = 4;
  beamUpB.renderOrder = 4;
  root.add(beamUpA, beamUpB);

  const beamDownGeo = new THREE.PlaneGeometry(1.1, 3.2);
  beamDownGeo.translate(0, 2.52, 0);
  const beamDown = new THREE.Mesh(beamDownGeo, beamMat);
  beamDown.rotation.z = Math.PI;
  beamDown.renderOrder = 4;
  root.add(beamDown);

  // Orbital basin particles + upward/downward polar energy streams
  const count = compact ? 1500 : 3200;
  const dummyPos = new Float32Array(count * 3);
  const aRadius = new Float32Array(count);
  const aAngle = new Float32Array(count);
  const aSpeed = new Float32Array(count);
  const aHeight = new Float32Array(count);
  const aSize = new Float32Array(count);
  const aTone = new Float32Array(count);
  const aIsStream = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const isStream = i < count * 0.28;
    aIsStream[i] = isStream ? 1.0 : 0.0;
    if (isStream) {
      aRadius[i] = 0.08 + Math.pow(Math.random(), 1.8) * 0.52;
      aAngle[i] = Math.random() * Math.PI * 2;
      aSpeed[i] = 0.55 + Math.random() * 0.65;
      aHeight[i] = (Math.random() < 0.72 ? 1 : -1) * (0.2 + Math.random() * 4.2);
      aSize[i] = 0.8 + Math.random() * 1.45;
      aTone[i] = 0.45 + Math.random() * 0.55;
    } else {
      const r = 1.15 + Math.pow(Math.random(), 1.35) * 3.9;
      aRadius[i] = r;
      aAngle[i] = Math.random() * Math.PI * 2;
      aSpeed[i] = 0.44 / Math.pow(r * 0.5, 1.08);
      aHeight[i] = (Math.random() - 0.5) * 0.28;
      aSize[i] = Math.random() < 0.07 ? 2.0 + Math.random() * 1.1 : 0.7 + Math.random() * 1.1;
      aTone[i] = Math.random();
    }
  }

  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(dummyPos, 3));
  pGeo.setAttribute("aRadius", new THREE.BufferAttribute(aRadius, 1));
  pGeo.setAttribute("aAngle", new THREE.BufferAttribute(aAngle, 1));
  pGeo.setAttribute("aSpeed", new THREE.BufferAttribute(aSpeed, 1));
  pGeo.setAttribute("aHeight", new THREE.BufferAttribute(aHeight, 1));
  pGeo.setAttribute("aSize", new THREE.BufferAttribute(aSize, 1));
  pGeo.setAttribute("aTone", new THREE.BufferAttribute(aTone, 1));
  pGeo.setAttribute("aIsStream", new THREE.BufferAttribute(aIsStream, 1));

  const pUniforms = { uTime: { value: 0 }, uPixelRatio: { value: 1 } };
  const particles = new THREE.Points(
    pGeo,
    new THREE.ShaderMaterial({
      vertexShader: PULSAR_PARTICLE_VERT,
      fragmentShader: FINE_PARTICLE_FRAG,
      uniforms: pUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  particles.frustumCulled = false;
  root.add(particles);

  // Gravitationally curved light trails around the singularity
  const fUniforms = {
    uTime: { value: 0 },
    uWarp: { value: 0.07 },
    uOpacity: { value: 0.36 },
  };
  const filaments = new THREE.LineSegments(
    buildCurvedFilaments(compact ? 18 : 32, compact ? 20 : 30, 1.05, 4.5, 1.55),
    new THREE.ShaderMaterial({
      vertexShader: FILAMENT_VERT,
      fragmentShader: FILAMENT_FRAG,
      uniforms: fUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  root.add(filaments);

  const stars = buildStarBackdrop(compact ? 180 : 420);
  scene.add(stars.points);

  return {
    scene,
    camera,
    update(time, dpr, w, h) {
      camera.aspect = w / Math.max(1, h);
      camera.fov = w < 420 ? 46 : 42;
      camera.updateProjectionMatrix();

      root.rotation.y = time * 0.07;
      root.rotation.z = Math.sin(time * 0.22) * 0.03;

      photonUniforms.uTime.value = time;
      ringsUniforms.uTime.value = time;
      beamUniforms.uTime.value = time;
      pUniforms.uTime.value = time;
      pUniforms.uPixelRatio.value = dpr;
      fUniforms.uTime.value = time;
      stars.uniforms.uTime.value = time;
      stars.uniforms.uPixelRatio.value = dpr;
    },
    dispose: () => disposeScene(scene),
  };
}

/* ------------------------------------------------------------------ */
/*  Single Shared WebGLRenderer & Visibility-Gated rAF Manager         */
/*  Uses 1 offscreen WebGL context for all 3 project cards and pauses  */
/*  completely when no project card is visible in the viewport.        */
/* ------------------------------------------------------------------ */

type CardEntry = {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  built: BuiltScene;
  visible: boolean;
  width: number;
  height: number;
  renderedOnce: boolean;
};

class ProjectRendererPool {
  private renderer: THREE.WebGLRenderer | null = null;
  private entries = new Set<CardEntry>();
  private raf = 0;
  private lastNow = 0;
  private simTime = 0;
  private reducedMotion = false;
  private failed = false;

  private ensureRenderer(): THREE.WebGLRenderer | null {
    if (this.failed) return null;
    if (this.renderer) return this.renderer;
    try {
      const glCanvas = document.createElement("canvas");
      const r = new THREE.WebGLRenderer({
        canvas: glCanvas,
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      });
      if (!r.getContext()) {
        this.failed = true;
        return null;
      }
      r.toneMapping = THREE.ACESFilmicToneMapping;
      r.toneMappingExposure = 1.05;
      r.outputColorSpace = THREE.SRGBColorSpace;
      this.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      this.renderer = r;
      return r;
    } catch {
      this.failed = true;
      return null;
    }
  }

  register(
    canvas: HTMLCanvasElement,
    variant: ProjectCosmicVariant,
    compact: boolean
  ): CardEntry | null {
    const renderer = this.ensureRenderer();
    if (!renderer) return null;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    const built =
      variant === "nova"
        ? buildAnalyticsScene(compact)
        : variant === "orbit"
          ? buildCommerceScene(compact)
          : buildPulsarScene(compact);

    const entry: CardEntry = {
      canvas,
      ctx,
      built,
      visible: false,
      width: 0,
      height: 0,
      renderedOnce: false,
    };
    this.entries.add(entry);
    this.syncLoop();
    return entry;
  }

  unregister(entry: CardEntry) {
    entry.built.dispose();
    this.entries.delete(entry);
    this.syncLoop();
    if (this.entries.size === 0 && this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }
  }

  setVisible(entry: CardEntry, visible: boolean) {
    entry.visible = visible;
    this.syncLoop();
  }

  private hasActiveWork() {
    if (typeof document !== "undefined" && document.hidden) return false;
    for (const e of this.entries) {
      if (e.visible && (!this.reducedMotion || !e.renderedOnce)) return true;
    }
    return false;
  }

  syncLoop() {
    if (this.hasActiveWork()) {
      if (!this.raf) {
        this.lastNow = performance.now();
        this.raf = requestAnimationFrame(this.tick);
      }
    } else if (this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
  }

  private tick = (now: number) => {
    this.raf = 0;
    if (!this.hasActiveWork() || !this.renderer) return;

    const dt = Math.min(Math.max((now - this.lastNow) / 1000, 0), 0.05);
    this.lastNow = now;
    this.simTime += this.reducedMotion ? 0 : dt;

    const profile = TIER_PROFILES[sceneControls.activeQualityTier] ?? TIER_PROFILES.high;
    const dprCap = Math.min(profile.maxDpr, 2.0);
    const dpr = Math.min(window.devicePixelRatio || 1, dprCap);

    for (const entry of this.entries) {
      if (!entry.visible) continue;
      if (this.reducedMotion && entry.renderedOnce) continue;

      const w = entry.width;
      const h = entry.height;
      if (w < 8 || h < 8) continue;

      const pw = Math.round(w * dpr);
      const ph = Math.round(h * dpr);
      if (entry.canvas.width !== pw || entry.canvas.height !== ph) {
        entry.canvas.width = pw;
        entry.canvas.height = ph;
      }

      this.renderer.setPixelRatio(1);
      this.renderer.setSize(pw, ph, false);
      entry.built.update(this.simTime, dpr, w, h);
      this.renderer.render(entry.built.scene, entry.built.camera);

      entry.ctx.clearRect(0, 0, pw, ph);
      entry.ctx.drawImage(this.renderer.domElement, 0, 0, pw, ph);
      entry.renderedOnce = true;
    }

    if (this.hasActiveWork()) {
      this.raf = requestAnimationFrame(this.tick);
    }
  };
}

let sharedPool: ProjectRendererPool | null = null;
function getPool() {
  if (!sharedPool) sharedPool = new ProjectRendererPool();
  return sharedPool;
}

/* ------------------------------------------------------------------ */
/*  React Component                                                    */
/* ------------------------------------------------------------------ */

export default function ProjectCosmicCanvas({
  variant,
}: {
  variant: ProjectCosmicVariant;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const navHW = navigator as Navigator & { deviceMemory?: number };
    const compact =
      (navHW.hardwareConcurrency !== undefined && navHW.hardwareConcurrency <= 4) &&
      (navHW.deviceMemory !== undefined && navHW.deviceMemory <= 4);

    const pool = getPool();
    const entry = pool.register(canvas, variant, compact);
    if (!entry) {
      setFallback(true);
      return;
    }

    const updateSize = () => {
      const rect = canvas.getBoundingClientRect();
      entry.width = Math.round(rect.width);
      entry.height = Math.round(rect.height);
    };
    updateSize();

    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            updateSize();
            entry.renderedOnce = false;
            pool.syncLoop();
          })
        : null;
    ro?.observe(canvas);

    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              const vis = entries[0]?.isIntersecting ?? false;
              pool.setVisible(entry, vis);
            },
            { rootMargin: "140px 0px 140px 0px", threshold: 0.01 }
          )
        : null;
    if (io) io.observe(canvas);
    else pool.setVisible(entry, true);

    const onVisibility = () => pool.syncLoop();
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      io?.disconnect();
      ro?.disconnect();
      pool.unregister(entry);
    };
  }, [variant]);

  if (fallback) {
    return (
      <div className={`project-cosmic-fallback is-${variant}`} aria-hidden="true">
        <span className="pcf-ring pcf-ring-a" />
        <span className="pcf-ring pcf-ring-b" />
        {variant === "pulsar" && <span className="pcf-beam" />}
        <span className="pcf-core" />
      </div>
    );
  }

  return <canvas ref={canvasRef} className="project-cosmic-canvas" aria-hidden="true" />;
}

"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { sceneControls } from "@/lib/sceneControls";

/* ------------------------------------------------------------------ */
/*  GLSL                                                               */
/* ------------------------------------------------------------------ */

// 3D simplex noise — Ian McEwan, Ashima Arts (MIT)
const NOISE_GLSL = /* glsl */ `
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(
            i.z + vec4(0.0, i1.z, i2.z, 1.0))
          + i.y + vec4(0.0, i1.y, i2.y, 1.0))
          + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
`;

const DISK_VERTEX = /* glsl */ `
varying vec2 vPos;
void main() {
  vPos = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const DISK_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform float uIntensity;
uniform vec3 uHot;
uniform vec3 uMid;
uniform vec3 uOuter;
varying vec2 vPos;
${NOISE_GLSL}

void main() {
  float r = length(vPos);
  float ang = atan(vPos.y, vPos.x);
  float inner = 1.62;
  float outer = 4.95;
  float t = clamp((r - inner) / (outer - inner), 0.0, 1.0);

  // Keplerian-style shear: inner lanes orbit faster than outer lanes
  float spin = uTime * 0.34 / (0.55 + t * 1.85);
  float a = ang + spin;
  vec3 pc = vec3(cos(a), sin(a), 0.0);

  float n1 = snoise(pc * 1.35 + vec3(0.0, 0.0, r * 3.3 + uTime * 0.05));
  float n2 = snoise(pc * 2.75 + vec3(0.0, 0.0, r * 6.8 - uTime * 0.07));
  float n3 = snoise(pc * 5.40 + vec3(0.0, 0.0, r * 13.2 + uTime * 0.04));
  float streak = n1 * 0.55 + n2 * 0.30 + n3 * 0.15;
  streak = smoothstep(-0.38, 0.68, streak + 0.23);

  float heat = pow(1.0 - t, 2.15);
  float body = 0.17 + 1.12 * heat;
  float lanes = 0.2 + 1.02 * streak;

  // Doppler beaming — one side of the disk burns brighter
  float beam = 0.55 + 0.55 * pow(0.5 + 0.5 * cos(ang - 2.25), 1.6);

  float bright = body * lanes * beam;

  float fadeIn  = smoothstep(inner, inner + 0.22, r);
  float fadeOut = 1.0 - smoothstep(outer - 2.2, outer, r);

  vec3 col = mix(uOuter, uMid, smoothstep(0.06, 0.62, 1.0 - t));
  col = mix(col, uHot, smoothstep(0.55, 1.0, 1.0 - t) * (0.45 + 0.45 * streak));

  float alpha = fadeIn * fadeOut * clamp(bright, 0.0, 1.0);
  gl_FragColor = vec4(col * bright * uIntensity, alpha);
}
`;

const HALO_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform float uIntensity;
uniform vec3 uHot;
uniform vec3 uMid;
varying vec2 vPos;
${NOISE_GLSL}

void main() {
  float r = length(vPos);
  float ang = atan(vPos.y, vPos.x);
  float inner = 1.74;
  float outer = 3.15;
  float t = clamp((r - inner) / (outer - inner), 0.0, 1.0);

  float a = ang + uTime * 0.045;
  vec3 pc = vec3(cos(a), sin(a), 0.0);

  float n1 = snoise(pc * 1.15 + vec3(0.0, 0.0, r * 4.6 + uTime * 0.03));
  float n2 = snoise(pc * 2.40 + vec3(0.0, 0.0, r * 9.4 - uTime * 0.05));
  float n3 = snoise(pc * 4.80 + vec3(0.0, 0.0, r * 16.0 + uTime * 0.04));
  float streak = smoothstep(
    -0.34,
    0.66,
    n1 * 0.55 + n2 * 0.3 + n3 * 0.15 + 0.22
  );

  // Lensed light forms arcs above and below the event horizon
  float arch = pow(abs(sin(ang)), 2.4);
  float beam = 0.72 + 0.42 * (0.5 + 0.5 * cos(ang - 2.4));

  float radial = exp(-t * 3.5) * (1.0 - smoothstep(0.72, 1.0, t));
  float glow = arch * radial * (0.2 + 1.22 * streak) * beam;

  // Thin photon ring hugging the silhouette
  float ring = exp(-pow((r - 1.79) / 0.042, 2.0)) * (0.72 + 0.28 * sin(ang * 3.0 + uTime * 0.6));
  // Soft outer haze
  float haze = arch * exp(-t * 1.6) * 0.06;

  float total = glow * 1.42 + ring * 0.55 + haze;
  vec3 col = mix(uMid, uHot, clamp(glow * 1.55 + ring * 0.9, 0.0, 1.0));
  float alpha = clamp(total * uIntensity * 0.62, 0.0, 1.0);
  gl_FragColor = vec4(col * total * uIntensity * 0.82, alpha);
}
`;

const BACKDROP_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const BACKDROP_FRAGMENT = /* glsl */ `
varying vec2 vUv;
void main() {
  vec2 p = vUv - 0.5;
  float d = length(p) * 2.0;
  float g = pow(smoothstep(1.0, 0.0, d), 3.2);
  vec3 col = mix(vec3(0.08, 0.025, 0.0), vec3(0.7, 0.26, 0.05), g);
  gl_FragColor = vec4(col * g * 0.2, g * 0.2);
}
`;

const STAR_VERTEX = /* glsl */ `
uniform float uTime;
uniform float uPixelRatio;
attribute float aSize;
attribute float aPhase;
attribute vec3 aColor;
varying vec3 vColor;
varying float vTwinkle;

void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  float tw = 0.72 + 0.28 * sin(uTime * (0.5 + aPhase * 1.1) + aPhase * 43.0);
  vTwinkle = tw;
  vColor = aColor;
  gl_PointSize = aSize * uPixelRatio * (64.0 / max(1.0, -mv.z)) * (0.8 + 0.35 * tw);
}
`;

const STAR_FRAGMENT = /* glsl */ `
varying vec3 vColor;
varying float vTwinkle;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c) * 2.0;
  float disc = smoothstep(1.0, 0.0, d);
  float a = pow(disc, 2.6) * vTwinkle;
  if (a < 0.02) discard;
  gl_FragColor = vec4(vColor * a * 1.8, a);
}
`;

/* ------------------------------------------------------------------ */
/*  Scroll choreography poses                                          */
/* ------------------------------------------------------------------ */

type PoseId = "hero" | "manifesto" | "lab" | "content";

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
];

function makePose(id: PoseId, values: Partial<PoseValues> = {}): Pose {
  return {
    id,
    bhX: 0,
    bhY: 0,
    scale: 1,
    camZ: 9.9,
    camY: 1.75,
    tilt: -0.12,
    yaw: 0,
    pitch: 0,
    dim: 0,
    glow: 1,
    ...values,
  };
}

function copyPose(dst: Pose, src: Pose) {
  for (const k of POSE_FIELDS) dst[k] = src[k];
}

/** Where a screen pixel lands on the z = 0 plane for a camera at (0, camY, camZ) looking at the origin. */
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
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      setFailed(true);
      return;
    }
    if (!renderer.getContext()) {
      setFailed(true);
      return;
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timeScale = reducedMotion ? 0.15 : 1;

    renderer.setClearColor(0x030309, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030309);

    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 220);
    camera.position.set(0, 1.75, 9.9);
    camera.lookAt(0, 0, 0);

    /* ---------------- black hole group ---------------- */

    const bhGroup = new THREE.Group();
    scene.add(bhGroup);

    // Warm haze behind the hole
    const backdropMat = new THREE.ShaderMaterial({
      vertexShader: BACKDROP_VERTEX,
      fragmentShader: BACKDROP_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(13, 13), backdropMat);
    backdrop.position.z = -5;
    backdrop.renderOrder = 0;
    bhGroup.add(backdrop);

    // Event horizon — an opaque black sphere that occludes the far side of the disk
    const holeMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const hole = new THREE.Mesh(new THREE.SphereGeometry(1.5, 64, 48), holeMat);
    hole.renderOrder = 1;
    bhGroup.add(hole);

    // Accretion disk — flat ring in the XZ plane, custom procedural shader
    const diskUniforms = {
      uTime: { value: 0 },
      uIntensity: { value: 1.16 },
      uHot: { value: new THREE.Vector3(1.0, 0.82, 0.48) },
      uMid: { value: new THREE.Vector3(1.0, 0.41, 0.055) },
      uOuter: { value: new THREE.Vector3(0.36, 0.085, 0.012) },
    };
    const diskMat = new THREE.ShaderMaterial({
      vertexShader: DISK_VERTEX,
      fragmentShader: DISK_FRAGMENT,
      uniforms: diskUniforms,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const disk = new THREE.Mesh(new THREE.RingGeometry(1.62, 4.95, 256, 24), diskMat);
    disk.rotation.x = -Math.PI / 2;
    disk.renderOrder = 2;
    bhGroup.add(disk);

    // Gravitational lensing halo — vertical arcs + photon ring facing the camera
    const haloUniforms = {
      uTime: { value: 0 },
      uIntensity: { value: 0.96 },
      uHot: { value: new THREE.Vector3(1.0, 0.82, 0.5) },
      uMid: { value: new THREE.Vector3(1.0, 0.39, 0.055) },
    };
    const haloMat = new THREE.ShaderMaterial({
      vertexShader: DISK_VERTEX,
      fragmentShader: HALO_FRAGMENT,
      uniforms: haloUniforms,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const halo = new THREE.Mesh(new THREE.RingGeometry(1.74, 3.15, 256, 12), haloMat);
    halo.renderOrder = 3;
    bhGroup.add(halo);

    // Small planet drifting on an inclined orbit
    const planetMat = new THREE.MeshStandardMaterial({
      color: 0x93a6cf,
      roughness: 0.82,
      metalness: 0.05,
    });
    const planet = new THREE.Mesh(new THREE.SphereGeometry(0.11, 32, 24), planetMat);
    bhGroup.add(planet);

    const diskLight = new THREE.PointLight(0xffb060, 36, 40, 2);
    diskLight.position.set(0, 0.1, 0);
    bhGroup.add(diskLight);
    const ambient = new THREE.AmbientLight(0x2a1c3f, 0.55);
    scene.add(ambient);

    /* ---------------- star field ---------------- */

    const STAR_COUNT = 2200;
    const starPositions = new Float32Array(STAR_COUNT * 3);
    const starSizes = new Float32Array(STAR_COUNT);
    const starPhases = new Float32Array(STAR_COUNT);
    const starColors = new Float32Array(STAR_COUNT * 3);
    const palette: [number, number, number][] = [
      [1.0, 0.96, 0.88],
      [1.0, 0.84, 0.62],
      [0.78, 0.86, 1.0],
      [1.0, 1.0, 1.0],
      [1.0, 0.7, 0.42],
    ];

    for (let i = 0; i < STAR_COUNT; i++) {
      const u = Math.random() * 2 - 1;
      const theta = Math.random() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      const radius = 26 + Math.random() * 36;
      starPositions[i * 3] = Math.cos(theta) * s * radius;
      starPositions[i * 3 + 1] = u * radius;
      starPositions[i * 3 + 2] = Math.sin(theta) * s * radius;
      starSizes[i] =
        Math.random() < 0.07 ? 3.2 + Math.random() * 2.4 : 0.8 + Math.random() * 1.5;
      starPhases[i] = Math.random();
      const c = palette[Math.floor(Math.random() * palette.length)];
      const dim = 0.62 + Math.random() * 0.38;
      starColors[i * 3] = c[0] * dim;
      starColors[i * 3 + 1] = c[1] * dim;
      starColors[i * 3 + 2] = c[2] * dim;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute("aSize", new THREE.BufferAttribute(starSizes, 1));
    starGeo.setAttribute("aPhase", new THREE.BufferAttribute(starPhases, 1));
    starGeo.setAttribute("aColor", new THREE.BufferAttribute(starColors, 3));

    const starUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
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

    /* ---------------- post processing ---------------- */

    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.56, 0.58, 0.32);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());

    /* ---------------- scene element lookups ---------------- */

    const aboutEl = document.getElementById("about");
    const labEl = document.getElementById("lab");
    const servicesEl = document.getElementById("services");
    const pinEl = aboutEl?.querySelector<HTMLElement>(".manifesto-pin") ?? null;
    const labStage = labEl?.querySelector<HTMLElement>(".lab-stage") ?? null;

    /* ---------------- poses / layout ---------------- */

    const poses: Record<PoseId, Pose> = {
      hero: makePose("hero"),
      manifesto: makePose("manifesto"),
      lab: makePose("lab"),
      content: makePose("content"),
    };

    const view = {
      parallaxX: 0.95,
      parallaxY: 0.45,
      small: false,
      mobile: false,
      baseBloom: 0.56,
    };

    let viewportH = window.innerHeight;
    let viewportW = window.innerWidth;

    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (w === 0 || h === 0) return;
      viewportH = h;
      viewportW = w;

      const mobile = w < 980;
      const small = w < 600;
      view.mobile = mobile;
      view.small = small;

      /* hero */
      Object.assign(
        poses.hero,
        mobile
          ? {
              bhX: 0,
              bhY: small ? 2.65 : 2.15,
              scale: 1,
              camZ: small ? 18.2 : 15.4,
              camY: small ? 3.45 : 2.95,
              tilt: -0.14,
              yaw: 0,
              pitch: 0,
              dim: 0,
              glow: 1,
            }
          : {
              bhX: w < 1280 ? 2.25 : 2.65,
              bhY: 0,
              scale: 1,
              camZ: 9.9,
              camY: 1.75,
              tilt: -0.12,
              yaw: 0,
              pitch: 0,
              dim: 0,
              glow: 1,
            }
      );

      /* manifesto (pinned chapters) */
      Object.assign(
        poses.manifesto,
        mobile
          ? {
              bhX: 0,
              bhY: small ? 1.55 : 1.2,
              scale: 0.9,
              camZ: small ? 17.4 : 14.6,
              camY: small ? 3.2 : 2.7,
              tilt: -0.12,
              yaw: 0.12,
              pitch: 0.02,
              dim: 0.36,
              glow: 0.95,
            }
          : {
              bhX: 0.05,
              bhY: 0.2,
              scale: 0.88,
              camZ: 10.6,
              camY: 1.6,
              tilt: -0.08,
              yaw: 0.15,
              pitch: 0.02,
              dim: 0.34,
              glow: 0.95,
            }
      );

      /* lab (bhX / bhY are overwritten every frame from the stage position) */
      Object.assign(
        poses.lab,
        mobile
          ? {
              bhX: 0,
              bhY: 0,
              scale: 1,
              camZ: small ? 16.4 : 14.2,
              camY: small ? 3.25 : 2.8,
              tilt: -0.12,
              yaw: 0.3,
              pitch: 0,
              dim: 0,
              glow: 1.06,
            }
          : {
              bhX: 2.1,
              bhY: 0,
              scale: 1,
              camZ: 9.4,
              camY: 1.75,
              tilt: -0.12,
              yaw: 0.3,
              pitch: 0,
              dim: 0,
              glow: 1.06,
            }
      );

      /* regular content sections (canvas hidden behind the dim overlay) */
      Object.assign(
        poses.content,
        mobile
          ? {
              bhX: 0,
              bhY: 2.0,
              scale: 1,
              camZ: 16.5,
              camY: 3.1,
              tilt: -0.12,
              yaw: 0.2,
              pitch: 0,
              dim: 1,
              glow: 1,
            }
          : {
              bhX: 0,
              bhY: 0,
              scale: 1,
              camZ: 11.5,
              camY: 1.75,
              tilt: -0.1,
              yaw: 0.2,
              pitch: 0,
              dim: 1,
              glow: 1,
            }
      );

      view.parallaxX = mobile ? 0.45 : 0.95;
      view.parallaxY = mobile ? 0.3 : 0.45;
      view.baseBloom = mobile ? 0.48 : 0.56;

      camera.aspect = w / h;
      camera.updateProjectionMatrix();

      const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.6 : 1.9);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      composer.setPixelRatio(dpr);
      composer.setSize(w, h);
      starUniforms.uPixelRatio.value = dpr;
    };

    resize();
    window.addEventListener("resize", resize, { passive: true });

    /* ---------------- interaction ---------------- */

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const onPointerMove = (e: PointerEvent) => {
      pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    /* ---------------- animation loop ---------------- */

    const cur = makePose("hero");
    const target = makePose("hero");
    let started = false;
    let raf = 0;
    let lastDim = -1;
    let lastFrame = performance.now();
    const startTime = lastFrame;

    // damped lab controls
    let spinCur = sceneControls.spin;
    let heatCur = sceneControls.heat;
    let lensCur = sceneControls.lens;
    let yawCur = sceneControls.yaw;
    let pitchCur = sceneControls.pitch;
    let spinT = 0;
    let planetT = 0;

    const keys: { y: number; pose: Pose }[] = [];

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (document.hidden) {
        lastFrame = now;
        return;
      }

      const dt = Math.min(Math.max((now - lastFrame) / 1000, 0), 0.05);
      lastFrame = now;
      const elapsed = Math.max((now - startTime) / 1000, 0);
      const t = elapsed * timeScale;

      /* ---------- reads (before any style writes) ---------- */
      const y = window.scrollY;
      const vh = viewportH;

      let aboutTop = 0;
      let labTop = 0;
      let labH = vh;
      let servicesTop = Infinity;

      if (aboutEl) aboutTop = y + aboutEl.getBoundingClientRect().top;
      if (labEl) {
        const r = labEl.getBoundingClientRect();
        labTop = y + r.top;
        labH = r.height;
      }
      if (servicesEl) servicesTop = y + servicesEl.getBoundingClientRect().top;

      let pinP = 0;
      if (aboutEl) {
        const ar = aboutEl.getBoundingClientRect();
        const total = aboutEl.offsetHeight - vh;
        if (total > 0) pinP = THREE.MathUtils.clamp(-ar.top / total, 0, 1);
      }

      // Live lab pose — pin the black hole to the centre of the lab stage
      if (labStage) {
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

      /* ---------- keyframes ---------- */
      let manifestW = 0;
      if (aboutEl && labEl && servicesEl) {
        keys.length = 0;
        keys.push({ y: aboutTop - vh, pose: poses.hero });
        keys.push({ y: aboutTop, pose: poses.manifesto });
        keys.push({ y: Math.max(labTop - vh, aboutTop + 1), pose: poses.manifesto });
        keys.push({ y: Math.max(labTop - vh * 0.35, aboutTop + 2), pose: poses.lab });
        keys.push({
          y: Math.max(labTop + labH - vh * 0.7, labTop - vh * 0.35 + 1),
          pose: poses.lab,
        });
        keys.push({
          y: Math.max(labTop + labH, labTop + labH - vh * 0.7 + 1),
          pose: poses.content,
        });
        for (let i = 1; i < keys.length; i++) {
          if (keys[i].y <= keys[i - 1].y) keys[i].y = keys[i - 1].y + 1;
        }

        const last = keys[keys.length - 1];
        if (y <= keys[0].y) {
          copyPose(target, keys[0].pose);
          manifestW = keys[0].pose.id === "manifesto" ? 1 : 0;
        } else if (y >= last.y) {
          copyPose(target, last.pose);
        } else {
          for (let i = 0; i < keys.length - 1; i++) {
            const a = keys[i];
            const b = keys[i + 1];
            if (y >= a.y && y <= b.y) {
              const raw = THREE.MathUtils.clamp((y - a.y) / (b.y - a.y), 0, 1);
              const e = raw * raw * (3 - 2 * raw);
              for (const k of POSE_FIELDS) target[k] = a.pose[k] + (b.pose[k] - a.pose[k]) * e;
              manifestW =
                (a.pose.id === "manifesto" ? 1 - e : 0) + (b.pose.id === "manifesto" ? e : 0);
              break;
            }
          }
        }
      } else {
        copyPose(target, poses.hero);
      }

      // Internal motion while pinned in the manifesto chapters
      if (manifestW > 0.001) {
        target.yaw += (pinP - 0.5) * 0.9 * manifestW * (reducedMotion ? 0 : 1);
        target.pitch += Math.sin(pinP * Math.PI) * 0.07 * manifestW;
        target.camZ -= (pinP - 0.35) * 0.5 * manifestW;
      }
      target.dim = THREE.MathUtils.clamp(target.dim, 0, 1);

      /* ---------- damped scene state ---------- */
      if (!started) {
        copyPose(cur, target);
        started = true;
      }
      const settle = reducedMotion ? 0.5 : 1 - Math.pow(0.0012, dt);
      for (const k of POSE_FIELDS) cur[k] += (target[k] - cur[k]) * settle;

      /* ---------- damped lab controls ---------- */
      const kc = 1 - Math.pow(0.002, dt);
      spinCur += (sceneControls.spin - spinCur) * kc;
      heatCur += (sceneControls.heat - heatCur) * kc;
      lensCur += (sceneControls.lens - lensCur) * kc;
      yawCur += (sceneControls.yaw - yawCur) * kc;
      pitchCur += (sceneControls.pitch - pitchCur) * kc;

      spinT += dt * timeScale * spinCur;
      planetT += dt * timeScale * (0.5 + 0.5 * spinCur);

      /* ---------- pointer ---------- */
      const damp = 1 - Math.pow(0.0018, dt);
      pointer.x += (pointer.tx - pointer.x) * damp;
      pointer.y += (pointer.ty - pointer.y) * damp;
      const px = reducedMotion ? 0 : pointer.x;
      const py = reducedMotion ? 0 : pointer.y;

      /* ---------- apply transforms ---------- */
      const drift = reducedMotion ? 0 : Math.sin(elapsed * 0.5) * 0.045;

      bhGroup.position.set(cur.bhX, cur.bhY + drift, 0);
      bhGroup.scale.setScalar(cur.scale);

      const autoYaw =
        sceneControls.autoOrbit && !reducedMotion ? Math.sin(elapsed * 0.1) * 0.14 : 0;

      bhGroup.rotation.z = cur.tilt + elapsed * 0.004 * timeScale - px * 0.05;
      bhGroup.rotation.x = cur.pitch + py * 0.045 + pitchCur;
      bhGroup.rotation.y = cur.yaw + px * 0.045 + yawCur + autoYaw;

      camera.position.x = px * view.parallaxX;
      camera.position.y = cur.camY - py * view.parallaxY;
      camera.position.z = cur.camZ;
      camera.lookAt(0, 0, 0);

      /* ---------- shaders / bloom ---------- */
      diskUniforms.uTime.value = spinT;
      haloUniforms.uTime.value = spinT * 0.92;
      starUniforms.uTime.value = t;
      disk.rotation.z = spinT * 0.02;

      diskUniforms.uIntensity.value = 1.16 * cur.glow * heatCur;
      haloUniforms.uIntensity.value = 0.96 * cur.glow * (0.45 + 0.55 * lensCur);
      halo.scale.setScalar(0.95 + 0.08 * lensCur);
      bloom.strength =
        view.baseBloom * (0.5 + 0.5 * heatCur) * (0.9 + 0.1 * lensCur) * (0.9 + 0.1 * cur.glow);

      // Planet orbit
      const pa = 1.18 + planetT * 0.032;
      const pr = 3.7;
      const pz = Math.sin(pa) * pr;
      planet.position.set(Math.cos(pa) * pr, 0.78 + pz * 0.17, pz);
      planet.rotation.y = pa * 1.4;

      /* ---------- dim overlay ---------- */
      if (Math.abs(cur.dim - lastDim) > 0.003) {
        lastDim = cur.dim;
        dimEl.style.opacity = cur.dim.toFixed(3);
      }

      // In regular content sections the opaque dim overlay + opaque section
      // backgrounds fully cover the canvas → skip rendering entirely there.
      if (cur.dim < 0.994) {
        composer.render();
      }
    };

    raf = requestAnimationFrame(frame);

    /* ---------------- cleanup ---------------- */

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) mat.dispose();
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
          <div className="fallback-disk" />
          <div className="fallback-hole" />
        </div>
      )}
    </>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { sceneControls } from "@/lib/sceneControls";

/* ------------------------------------------------------------------ */
/*  Asset                                                              */
/* ------------------------------------------------------------------ */

// "Black Hole" 3D model by Nestaeric (Sketchfab) — CC Attribution 4.0
// https://sketchfab.com/3d-models/black-hole-e410da98b1e545ae2acafaaa53587d
const MODEL_DIR = "/black-hole";
const MODEL_FILE = `${MODEL_DIR}/source/black%20hole.fbx`;
const TEXTURE_DIR = `${MODEL_DIR}/textures/`;

/** World-space radius the outer accretion ring is normalised to. */
const MODEL_RADIUS = 4.95;

/* ------------------------------------------------------------------ */
/*  Star field GLSL                                                    */
/* ------------------------------------------------------------------ */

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
/*  FBX material tuning                                                */
/* ------------------------------------------------------------------ */

type TunedMaterials = {
  ring: THREE.MeshBasicMaterial | null;
  ringBase: THREE.MeshBasicMaterial[];
  lights: THREE.MeshBasicMaterial[];
};

function toBasic(
  source: THREE.MeshPhongMaterial,
  params: THREE.MeshBasicMaterialParameters
) {
  const mat = new THREE.MeshBasicMaterial(params);
  mat.name = source.name;
  return mat;
}

/**
 * The Sketchfab FBX uses lit Phong materials with baked glow maps. Inside our
 * bloom pipeline a self-lit (basic) material set reproduces the luminous white
 * gold look, and gives the Lab direct control over brightness per part.
 */
function tuneModelMaterial(
  source: THREE.Material | undefined,
  out: TunedMaterials
): THREE.Material | undefined {
  if (!source) return source;
  const phong = source as THREE.MeshPhongMaterial;
  const name = source.name || "";
  const map = phong.map ?? null;
  const alphaMap = phong.alphaMap ?? null;

  if (name === "ring") {
    const mat = toBasic(phong, {
      map,
      alphaMap,
      color: 0xffffff,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: true,
      opacity: 1,
    });
    out.ring = mat;
    return mat;
  }

  if (name === "ring2") {
    const mat = toBasic(phong, {
      color: 0xffffff,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: true,
      opacity: 1,
    });
    out.ringBase.push(mat);
    return mat;
  }

  if (name.includes("light")) {
    const mat = toBasic(phong, {
      map,
      alphaMap,
      color: 0xffffff,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      toneMapped: true,
      opacity: 1,
    });
    out.lights.push(mat);
    return mat;
  }

  if (
    name.includes("black") ||
    name.includes("center") ||
    name.includes("distortion")
  ) {
    return toBasic(phong, {
      color: 0x000000,
      transparent: phong.transparent,
      alphaMap,
      side: phong.side,
      depthWrite: true,
    });
  }

  return source;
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

    // The FBX model is added here once loaded (scaled in from 0.82 → 1).
    const modelWrap = new THREE.Group();
    modelWrap.visible = false;
    bhGroup.add(modelWrap);

    const tuned: TunedMaterials = { ring: null, ringBase: [], lights: [] };
    let spinPivot: THREE.Object3D | null = null;
    let modelLoaded = false;
    let modelAppear = 0;

    // Small procedural planet drifting on an inclined orbit
    const planetMat = new THREE.MeshStandardMaterial({
      color: 0x93a6cf,
      roughness: 0.82,
      metalness: 0.05,
    });
    const planet = new THREE.Mesh(new THREE.SphereGeometry(0.14, 32, 24), planetMat);
    bhGroup.add(planet);

    const diskLight = new THREE.PointLight(0xffb060, 36, 40, 2);
    diskLight.position.set(0, 0.1, 0);
    bhGroup.add(diskLight);
    const ambient = new THREE.AmbientLight(0x2a1c3f, 0.55);
    scene.add(ambient);

    /* ---------------- load the black hole model ---------------- */

    const assetBase = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
    const manager = new THREE.LoadingManager();
    const loader = new FBXLoader(manager);
    loader.setResourcePath(`${assetBase}${TEXTURE_DIR}`);
    THREE.Cache.enabled = true;

    let cancelled = false;

    loader.load(
      `${assetBase}${MODEL_FILE}`,
      (fbx) => {
        if (cancelled) {
          disposeHierarchy(fbx);
          return;
        }

        // The FBX ships with a tiny distant planet — we already orbit our own.
        const importedPlanet = fbx.getObjectByName("Planet");
        if (importedPlanet?.parent) importedPlanet.parent.remove(importedPlanet);

        // Normalise: centre on the origin and scale so the outer ring matches
        // MODEL_RADIUS world units.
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
          // Old Phong wrappers are no longer needed; textures live on in the
          // new basic materials.
          source.forEach((mat) => mat?.dispose());
          mesh.material = next as THREE.Material | THREE.Material[];
        });

        // Spin only the accretion ring around the symmetry axis; the lensed
        // core (dome + inner light arcs) stays steady.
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
      (err) => {
        if (cancelled) return;
        console.warn("Gargantua: black hole model failed to load", err);
        canvas.dataset.bh = "error";
      }
    );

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
    const heroEl = document.getElementById("top");
    const labEl = document.getElementById("lab");
    const servicesEl = document.getElementById("services");
    const labStage = labEl?.querySelector<HTMLElement>(".lab-stage") ?? null;
    const navEl = document.querySelector<HTMLElement>(".nav");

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

      /*
       * Portrait screens have a very narrow horizontal field of view, so the
       * desktop camera distances cropped the ring off both sides. Size the
       * camera from the viewport instead: the ring is fitted inside a target
       * pixel diameter and positioned in a reserved band above the hero copy.
       */
      const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
      const targetD = Math.min(w * 0.82, 520, h * 0.56);
      const mobileCamZ = (MODEL_RADIUS * h) / (targetD * tanHalfFov);
      const mobileCamY = mobileCamZ * 0.24;

      const heroPadTop = heroEl
        ? parseFloat(getComputedStyle(heroEl).paddingTop) || h * 0.43
        : h * 0.43;
      const navH = navEl ? navEl.getBoundingClientRect().height : 64;
      const bandTop = navH + 6;
      const bandBottom = Math.max(heroPadTop - 4, bandTop + 80);
      const heroRingY = THREE.MathUtils.clamp(
        (bandTop + bandBottom) / 2,
        bandTop + 30,
        bandBottom - 10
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

      /* hero */
      Object.assign(
        poses.hero,
        mobile
          ? {
              bhX: heroPt.x,
              bhY: heroPt.y,
              scale: 1,
              camZ: mobileCamZ,
              camY: mobileCamY,
              tilt: -0.16,
              yaw: 0,
              pitch: 0.22,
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
      const maniCamZ = mobileCamZ * 1.12;
      const maniCamY = mobileCamY * 1.12;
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
              scale: 1,
              camZ: maniCamZ,
              camY: maniCamY,
              tilt: -0.14,
              yaw: 0.12,
              pitch: 0.2,
              dim: 0.12,
              glow: 1,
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
      const stageRect = labStage?.getBoundingClientRect();
      const stageW = stageRect && stageRect.width > 0 ? stageRect.width : w * 0.9;
      const stageH = stageRect && stageRect.height > 0 ? stageRect.height : h * 0.5;
      const labScale = mobile
        ? THREE.MathUtils.clamp(
            Math.min(stageW * 0.86, stageH * 1.35) / targetD,
            0.55,
            1.05
          )
        : 1;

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
              yaw: 0.3,
              pitch: 0.16,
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
      const contentPt = screenToWorldZ0(
        w / 2,
        h * 0.42,
        mobileCamY,
        mobileCamZ,
        w,
        h,
        camera.fov
      );
      Object.assign(
        poses.content,
        mobile
          ? {
              bhX: contentPt.x,
              bhY: contentPt.y,
              scale: 1,
              camZ: mobileCamZ,
              camY: mobileCamY,
              tilt: -0.12,
              yaw: 0.2,
              pitch: 0.16,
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
      view.baseBloom = mobile ? 0.46 : 0.56;

      camera.aspect = w / h;
      camera.updateProjectionMatrix();

      const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 1.85);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      composer.setPixelRatio(dpr);
      composer.setSize(w, h);
      starUniforms.uPixelRatio.value = dpr;
    };

    resize();
    window.addEventListener("resize", resize, { passive: true });

    /* ---------------- interaction ---------------- */

    const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const onPointerMove = (e: PointerEvent) => {
      if (coarsePointer) return;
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
      // Pause the WebGL loop while the tab is hidden or the mobile menu covers
      // the scene, keeping menu animations smooth on phones.
      if (document.hidden || navEl?.classList.contains("is-open")) {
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
      const px = reducedMotion || coarsePointer ? 0 : pointer.x;
      const py = reducedMotion || coarsePointer ? 0 : pointer.y;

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

      /* ---------- model + bloom ---------- */
      if (modelLoaded) {
        const grow = reducedMotion ? 0.4 : 1 - Math.pow(0.0016, dt);
        modelAppear += (1 - modelAppear) * grow;
        modelWrap.scale.setScalar(0.82 + 0.18 * modelAppear);
      }

      // Spin the accretion ring; the lensed core stays still.
      if (spinPivot) spinPivot.rotation.y = spinT * 0.32;

      // Lab controls → self-lit material brightness.
      // Defaults (heat = lens = glow = 1) give white-hot rings that bloom.
      const heat = THREE.MathUtils.clamp((0.35 + 0.65 * heatCur) * cur.glow, 0, 2.2);
      const lens = THREE.MathUtils.clamp((0.45 + 0.55 * lensCur) * cur.glow, 0, 2.2);

      if (tuned.ring) tuned.ring.color.setRGB(heat, heat * 0.975, heat * 0.93);
      for (const mat of tuned.ringBase) mat.color.setRGB(heat, heat * 0.975, heat * 0.93);
      for (const mat of tuned.lights) mat.color.setRGB(lens, lens * 0.975, lens * 0.94);

      starUniforms.uTime.value = t;

      bloom.strength =
        view.baseBloom * (0.5 + 0.5 * heatCur) * (0.9 + 0.1 * lensCur) * (0.9 + 0.1 * cur.glow);

      // Planet orbit
      const pa = 1.18 + planetT * 0.032;
      const pr = 5.75;
      const pz = Math.sin(pa) * pr;
      planet.position.set(Math.cos(pa) * pr, 0.9 + pz * 0.16, pz);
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
      cancelled = true;
      delete canvas.dataset.bh;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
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
          <div className="fallback-disk" />
          <div className="fallback-hole" />
        </div>
      )}
    </>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";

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
/*  Component                                                          */
/* ------------------------------------------------------------------ */

type ViewLayout = {
  bhX: number;
  bhY: number;
  camZ: number;
  camY: number;
  scrollX: number;
  scrollY: number;
  scrollCamZ: number;
  scrollCamY: number;
  parallaxX: number;
  parallaxY: number;
  tilt: number;
  small: boolean;
};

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

    /* ---------------- layout / resize ---------------- */

    const view: ViewLayout = {
      bhX: 2.65,
      bhY: 0,
      camZ: 9.9,
      camY: 1.75,
      scrollX: 1.2,
      scrollY: -0.35,
      scrollCamZ: 2.8,
      scrollCamY: 1.4,
      parallaxX: 0.95,
      parallaxY: 0.45,
      tilt: -0.12,
      small: false,
    };

    let viewportH = window.innerHeight;

    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (w === 0 || h === 0) return;
      viewportH = h;

      const mobile = w < 980;
      const small = w < 600;
      view.small = small;

      if (mobile) {
        view.bhX = 0;
        view.bhY = small ? 2.65 : 2.15;
        view.camZ = small ? 18.2 : 15.4;
        view.camY = small ? 3.45 : 2.95;
        view.scrollX = 0;
        view.scrollY = 0.45;
        view.scrollCamZ = 2.4;
        view.scrollCamY = 1.6;
        view.parallaxX = 0.45;
        view.parallaxY = 0.3;
        view.tilt = -0.14;
      } else {
        view.bhX = w < 1280 ? 2.25 : 2.65;
        view.bhY = 0;
        view.camZ = 9.9;
        view.camY = 1.75;
        view.scrollX = 1.2;
        view.scrollY = -0.35;
        view.scrollCamZ = 2.8;
        view.scrollCamY = 1.4;
        view.parallaxX = 0.95;
        view.parallaxY = 0.45;
        view.tilt = -0.12;
      }

      camera.aspect = w / h;
      camera.updateProjectionMatrix();

      const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.6 : 1.9);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      composer.setPixelRatio(dpr);
      composer.setSize(w, h);
      starUniforms.uPixelRatio.value = dpr;
      bloom.strength = mobile ? 0.48 : 0.56;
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

    let raf = 0;
    let lastDim = -1;
    let lastFrame = performance.now();
    const startTime = lastFrame;
    let frameCount = 0;

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);

      // UX/performance: never burn GPU on a hidden tab...
      if (document.hidden) {
        lastFrame = now;
        return;
      }
      // ...and throttle hard once the hero is gone (the scene is only a
      // faint backdrop under the dim overlay from then on).
      const scrollYNow = window.scrollY;
      if (scrollYNow > viewportH * 1.15) {
        frameCount++;
        if (frameCount % 24 !== 0) {
          lastFrame = now;
          return;
        }
      } else {
        frameCount = 0;
      }

      const dt = Math.min(Math.max((now - lastFrame) / 1000, 0), 0.05);
      lastFrame = now;
      const elapsed = Math.max((now - startTime) / 1000, 0);
      const t = elapsed * timeScale;

      // Smooth pointer (frame-rate independent damping)
      const damp = 1 - Math.pow(0.0018, dt);
      pointer.x += (pointer.tx - pointer.x) * damp;
      pointer.y += (pointer.ty - pointer.y) * damp;

      // Scroll progress through the first viewport
      const h = THREE.MathUtils.clamp(window.scrollY / viewportH, 0, 1);
      const hE = h * h * (3 - 2 * h);

      const drift = reducedMotion ? 0 : Math.sin(elapsed * 0.5) * 0.05;

      bhGroup.position.x = view.bhX + (view.scrollX - view.bhX) * hE;
      bhGroup.position.y = view.bhY + (view.scrollY - view.bhY) * hE + drift;
      bhGroup.position.z = -hE * 1.4;
      bhGroup.scale.setScalar(1 - hE * 0.2);

      const px = reducedMotion ? 0 : pointer.x;
      const py = reducedMotion ? 0 : pointer.y;

      bhGroup.rotation.z = view.tilt + elapsed * 0.004 * timeScale - px * 0.055;
      bhGroup.rotation.x = py * 0.045;
      bhGroup.rotation.y = hE * 0.45 + px * 0.045;

      camera.position.x = px * view.parallaxX;
      camera.position.y =
        view.camY + hE * view.scrollCamY - py * view.parallaxY;
      camera.position.z = view.camZ + hE * view.scrollCamZ;
      camera.lookAt(0, -hE * 0.35, 0);

      diskUniforms.uTime.value = t;
      haloUniforms.uTime.value = t;
      starUniforms.uTime.value = t;
      disk.rotation.z = t * 0.02;

      // Planet orbit
      const pa = 1.18 + t * 0.032;
      const pr = 3.7;
      const pz = Math.sin(pa) * pr;
      planet.position.set(Math.cos(pa) * pr, 0.78 + pz * 0.17, pz);
      planet.rotation.y = pa * 1.4;

      // Dim overlay once the hero scrolls away (fully covering by ~55% scroll
      // so the disk never competes with section text)
      const dim = THREE.MathUtils.smoothstep(h, 0.2, 0.62);
      if (Math.abs(dim - lastDim) > 0.004) {
        lastDim = dim;
        dimEl.style.opacity = dim.toFixed(3);
      }

      composer.render();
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

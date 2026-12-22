# Gargantua Software Solutions

An interactive 3D company website for **Gargantua Software Solutions** — built with **Next.js** and **Three.js**, themed around a golden-black-hole / galaxy aesthetic.

The whole page is layered over one real-time WebGL black hole: the **"Black Hole" 3D model by Nestaeric** (CC BY 4.0) with a self-lit accretion ring, glowing lensed light arcs, a black event horizon, a drifting planet and a 2,200-star field with bloom post-processing. The scene is choreographed to your scroll (hero → manifesto → lab → content) and reacts to pointer movement and drag.

## Highlights

- **Immersive scroll choreography** — keyframed camera poses blend between sections; the pinned "manifesto" chapter sequence rotates the black hole live as you scroll, and the 3D loop pauses on hidden tabs and skips post-processing when fully dimmed
- **Interactive Singularity Lab** — drive the live scene yourself: three physics presets (Gargantua, Eclipse, Quasar), Spin / Heat / Lensing sliders, drag or arrow-key orbit with a live HUD readout, auto-orbit toggle and reset
- **Multi-layer parallax** — scroll parallax (`data-parallax`), pointer depth parallax (`data-depth`), a cursor glow and 3D-tilt card visuals across the page
- **Three.js black hole** — the FBX model is loaded at runtime with `FBXLoader`, normalised and centred, with self-lit basic materials, additive light arcs, a spinning accretion ring and HDR bloom (`EffectComposer` + `UnrealBloomPass`)
- **Static export** — `output: "export"`, deployable to GitHub Pages or any static host
- **Fully responsive** — dedicated compositions for desktop, tablet and mobile (down to 320px)
- **Accessible** — semantic markup, skip link, keyboard-friendly full-screen mobile menu (scroll lock, Escape closes and restores focus), scroll-spy nav + reading-progress bar, `prefers-reduced-motion` static fallbacks (including the pinned manifesto), focus styles and 44–48px touch targets
- **CSS-only fallback** — a gradient black hole is shown if WebGL is unavailable, and a `<noscript>` fallback reveals all content
- **No UI framework** — hand-written CSS with an editorial design system (black / gold / amber tokens, Space Grotesk + Inter + JetBrains Mono), scroll-reveal animations and pointer-following spotlight cards
- **Working contact form** — builds a pre-filled `mailto:` email draft (no backend required), with inline validation errors (`aria-describedby`/`role="alert"`) and focus management

## Page sections

Hero · Technology marquee · Pinned manifesto (Event Horizon, Accretion Disk, Gravitational Lens) · Singularity Lab · Capabilities (stats band + accordion) · Selected work (tilt showcase rows) · Process (sticky intro + scroll-spy steps) · Toolkit (bento grid) · Signals (testimonial slider) · Contact · Footer

## Getting started

Requires **Node.js 20.9+**.

```bash
npm install
npm run dev        # start dev server at http://localhost:3000
npm run build      # production build → static files in ./out
npm run typecheck  # TypeScript check
```

To preview the static export locally:

```bash
npx serve out
```

## Project structure

```
app/
  layout.tsx           fonts, metadata, viewport
  page.tsx             page composition
  globals.css          all styles & design tokens
  icon.svg             favicon
components/
  BlackHoleScene.tsx   the Three.js scene + scroll choreography (client)
  ScrollFX.tsx         scroll/pointer parallax + cursor glow
  TiltCard.tsx         3D pointer-tilt wrapper
  Navbar.tsx           glass pill nav, scroll-spy, progress bar + mobile menu
  Logo.tsx             SVG black-hole logo
  Reveal.tsx           IntersectionObserver scroll reveal
  SpotlightCard.tsx    pointer-following spotlight card
  Icons.tsx            inline SVG icon set
  sections/            Hero, Marquee, About (pinned manifesto), Lab,
                       Services, Work, Process, Stack, Testimonials,
                       Contact, Footer
lib/
  content.ts           all editable text, services, projects, links
  sceneControls.ts     shared live-scene state, presets and slider limits
public/
  black-hole/
    source/black hole.fbx  "Black Hole" 3D model by Nestaeric (CC BY 4.0)
    textures/              model colour / alpha maps
  .nojekyll            tells GitHub Pages not to run Jekyll
.github/workflows/
  deploy.yml           builds & deploys ./out to GitHub Pages
```

## Customising

- **Text, services, projects, testimonials, contact details** — edit `lib/content.ts`
- **Colours, spacing, typography** — edit the custom properties at the top of `app/globals.css`
- **Black hole look** — `tuneModelMaterial()` in `components/BlackHoleScene.tsx` maps the FBX materials to self-lit basic materials; star shader, bloom settings and per-part brightness (ring / light arcs) live in the same file
- **Scene poses & lab** — camera keyframes and scroll anchors are in `components/BlackHoleScene.tsx`; lab presets, slider limits and default controls live in `lib/sceneControls.ts`

> **Note:** the contact email, phone number, social links, project names and testimonials are placeholders — update them in `lib/content.ts` with your real details.

## Credits

- **"Black Hole" 3D model** by [Nestaeric](https://sketchfab.com/3d-models/black-hole-e410da98b1e545ae2acafaaa53587d) on Sketchfab — licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The model was normalised, re-materialled for the site's bloom pipeline and integrated into the scroll-driven scene; the attribution is also shown in the site footer.

## Deployment (GitHub Pages)

The repository includes a GitHub Actions workflow (`.github/workflows/deploy.yml`) that builds the site and publishes it to GitHub Pages:

1. Push/merge to `main`.
2. On GitHub, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. The workflow builds with `GITHUB_PAGES=true`, which switches `basePath` to `/Gargantua` (see `next.config.ts`).
4. Your site will be available at `https://sahan-gr25.github.io/Gargantua/`.

You can also deploy the `out/` folder to Vercel, Netlify, Cloudflare Pages or any static host. When hosting at a domain root, build **without** `GITHUB_PAGES` set.

## Branches

- `main` — production branch (auto-deploys to GitHub Pages)
- `Kavishka-Dev` — development branch where the site is built and refined

# Gargantua Software Solutions

An interactive 3D company website for **Gargantua Software Solutions** — built with **Next.js** and **Three.js**, themed around a golden-black-hole / galaxy aesthetic.

The hero features a real-time WebGL black hole: an event horizon, a procedurally shaded accretion disk, gravitational-lensing arcs, a photon ring, a drifting planet and a 2,000+ star field with bloom post-processing. It reacts to your cursor and to page scroll.

## Highlights

- **Three.js black hole** — custom GLSL simplex-noise shaders, additive blending, HDR bloom (`EffectComposer` + `UnrealBloomPass`), pointer parallax and scroll-driven camera choreography
- **Static export** — `output: "export"`, deployable to GitHub Pages or any static host
- **Fully responsive** — dedicated compositions for desktop, tablet and mobile
- **Accessible** — semantic markup, keyboard-friendly mobile menu, `prefers-reduced-motion` support, focus styles
- **CSS-only fallback** — a gradient black hole is shown if WebGL is unavailable
- **No UI framework** — hand-written CSS with design tokens, scroll-reveal animations and pointer-following spotlight cards
- **Working contact form** — builds a pre-filled `mailto:` email draft (no backend required), with inline validation errors (`aria-describedby`/`role="alert"`) and focus management
- **UI/UX polish (redesign pass)** — scroll-spy active nav state + reading-progress bar, skip-to-content link, keyboard-friendly mobile menu (scroll lock, Escape closes and restores focus, auto-close on desktop resize), hero text scrim + glass stat panel for guaranteed contrast over the 3D scene, unified gold palette for Work visuals, 48px touch targets, brighter AA-contrast muted text, and a 3D loop that pauses on hidden tabs / throttles past the hero to save battery

## Page sections

Hero · Technology marquee · About & pillars · Stats · Services · Selected work · Process · Tech stack · Testimonials · Contact · Footer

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
  BlackHoleScene.tsx   the Three.js scene (client component)
  Navbar.tsx           sticky nav + mobile menu
  Logo.tsx             SVG black-hole logo
  Reveal.tsx           IntersectionObserver scroll reveal
  SpotlightCard.tsx    pointer-following spotlight card
  Icons.tsx            inline SVG icon set
  sections/            Hero, Marquee, About, Services, Work,
                       Process, Stack, Testimonials, Contact, Footer
lib/
  content.ts           all editable text, services, projects, links
public/
  sample.html          earlier plain-HTML sample page (kept for reference)
  .nojekyll            tells GitHub Pages not to run Jekyll
.github/workflows/
  deploy.yml           builds & deploys ./out to GitHub Pages
```

## Customising

- **Text, services, projects, testimonials, contact details** — edit `lib/content.ts`
- **Colours, spacing, typography** — edit the custom properties at the top of `app/globals.css`
- **Black hole look** — shader colours/intensity live in `components/BlackHoleScene.tsx` (`diskUniforms`, `haloUniforms`, bloom settings)

> **Note:** the contact email, phone number, social links, project names and testimonials are placeholders — update them in `lib/content.ts` with your real details.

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

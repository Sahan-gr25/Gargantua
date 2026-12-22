import { heroStats } from "@/lib/content";

export default function Hero() {
  return (
    <section className="hero" id="top" aria-label="Introduction">
      <div className="hero-bg-word" aria-hidden="true" data-parallax="-0.24">
        GARGANTUA
      </div>
      <div className="hero-scrim" aria-hidden="true" />

      <div className="container hero-container">
        <div className="hero-inner">
          <span className="eyebrow hero-eyebrow" data-depth="0.2">
            <span className="pulse-dot" aria-hidden="true" />
            Orbital software studio — Colombo → worldwide
          </span>

          <h1 data-depth="0.45">
            We build software
            <br />
            with <span className="grad">gravitational&nbsp;pull.</span>
          </h1>

          <p className="hero-lead" data-depth="0.7">
            From high-performance web platforms to immersive 3D experiences and
            AI-driven products — we design and engineer digital systems that
            pull people in, and keep them orbiting.
          </p>

          <div className="hero-actions" data-depth="0.95">
            <a href="#services" className="btn btn-primary">
              Explore our universe
              <span aria-hidden="true">↓</span>
            </a>
            <a href="#lab" className="btn btn-ghost">
              Try the singularity lab
            </a>
          </div>

          <p className="hero-note">
            No commitment needed <span aria-hidden="true">·</span> Reply within
            one business day
          </p>
        </div>

        <div className="hero-foot" data-depth="0.3">
          <div className="hero-stats" aria-label="Company highlights">
            {heroStats.map((stat) => (
              <div className="hero-stat" key={stat.label}>
                <span className="stat-value">{stat.value}</span>
                <span className="stat-label">{stat.label}</span>
              </div>
            ))}
          </div>
          <div className="hero-meta mono" aria-hidden="true">
            <span>
              <span className="pulse-dot" /> SYS // ONLINE
            </span>
            <span>LIVE WEBGL · REAL-TIME</span>
          </div>
        </div>
      </div>

      <a className="scroll-hint" href="#about" aria-label="Scroll down to About section">
        <span className="scroll-mouse" aria-hidden="true">
          <span />
        </span>
        <span className="mono">Scroll to explore</span>
      </a>
    </section>
  );
}

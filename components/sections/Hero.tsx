import { heroStats } from "@/lib/content";

export default function Hero() {
  return (
    <section className="hero" id="top" aria-label="Introduction">
      <div className="hero-scrim" aria-hidden="true" />
      <div className="container">
        <div className="hero-inner">
          <span className="eyebrow">
            <span className="pulse-dot" aria-hidden="true" />
            Gargantua Software Solutions
          </span>

          <h1>
            We build software
            <br />
            with <span className="grad">gravitational pull.</span>
          </h1>

          <p className="hero-lead">
            From high-performance web platforms to immersive 3D experiences and
            AI-driven products — we design and engineer digital systems that
            pull people in, and keep them orbiting.
          </p>

          <div className="hero-actions">
            <a href="#services" className="btn btn-primary">
              Explore our universe
              <span aria-hidden="true">↓</span>
            </a>
            <a href="#contact" className="btn btn-ghost">
              Start a project
            </a>
          </div>

          <p className="hero-note">
            No commitment needed <span aria-hidden="true">·</span> Reply within
            one business day
          </p>

          <div className="hero-stats" aria-label="Company highlights">
            {heroStats.map((stat) => (
              <div className="hero-stat" key={stat.label}>
                <span className="stat-value">{stat.value}</span>
                <span className="stat-label">{stat.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <a className="scroll-hint" href="#about" aria-label="Scroll down to About section">
        <span className="scroll-mouse" aria-hidden="true">
          <span />
        </span>
        <span>Scroll to explore</span>
      </a>
    </section>
  );
}

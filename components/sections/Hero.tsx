import { heroHighlights, site } from "@/lib/content";

export default function Hero() {
  return (
    <section className="hero" id="top" aria-label="Introduction">
      <div className="hero-bg-word" aria-hidden="true" data-parallax="-0.24">
        GARGANTUA
      </div>
      <div className="hero-scrim" aria-hidden="true" />

      <div className="container hero-container">
        <div className="hero-inner">
          <span className="eyebrow hero-eyebrow" data-depth="0.3">
            Gargantua Software Solutions
          </span>

          <h1 data-depth="0.45">
            Accounting &amp; financial
            <br />
            <span className="grad">software, built for you.</span>
          </h1>

          <p className="hero-lead" data-depth="0.7">
            We build accounting systems, automate financial workflows, and
            connect business platforms for finance teams and growing companies.
          </p>

          <div className="hero-actions" data-depth="0.95">
            <a href="#services" className="btn btn-primary">
              Explore our services
              <span aria-hidden="true">↓</span>
            </a>
            <a href="#products" className="btn btn-ghost">
              Discover BOOKKEEPER
            </a>
          </div>

          <p className="hero-note">
            {site.positioning} <span aria-hidden="true">·</span> {site.industry}
          </p>
        </div>

        <div className="hero-foot" data-depth="0.3">
          <div className="hero-stats" aria-label="Company focus highlights">
            {heroHighlights.map((item) => (
              <div className="hero-stat" key={item.label}>
                <span className="stat-value">{item.value}</span>
                <span className="stat-label">{item.label}</span>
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

      <a className="scroll-hint" href="#services" aria-label="Scroll down to services">
        <span className="scroll-mouse" aria-hidden="true">
          <span />
        </span>
        <span className="mono">Scroll to explore</span>
      </a>
    </section>
  );
}

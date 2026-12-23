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
            Financial Technology &amp; Software Innovation
          </span>

          <h1 data-depth="0.45">
            Engineering the
            <br />
            <span className="grad">Future of Finance.</span>
          </h1>

          <p className="hero-lead" data-depth="0.7">
            We develop intelligent accounting software, financial management
            systems, and innovative FinTech solutions that empower businesses
            and financial professionals to manage their finances with accuracy,
            confidence, and efficiency.
          </p>

          <div className="hero-actions" data-depth="0.95">
            <a href="#services" className="btn btn-primary">
              Explore Our Solutions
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

      <a className="scroll-hint" href="#about" aria-label="Scroll down to About section">
        <span className="scroll-mouse" aria-hidden="true">
          <span />
        </span>
        <span className="mono">Scroll to explore</span>
      </a>
    </section>
  );
}

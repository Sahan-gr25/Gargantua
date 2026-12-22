import Icon from "../Icons";
import Reveal from "../Reveal";
import SpotlightCard from "../SpotlightCard";
import { pillars, stats } from "@/lib/content";

export default function About() {
  return (
    <section id="about" className="section about">
      <div className="section-glow glow-left" aria-hidden="true" />
      <div className="container">
        <div className="about-grid">
          <Reveal className="about-intro">
            <span className="eyebrow">01 · Who we are</span>
            <h2 className="section-title">
              A studio built to <span className="grad">bend expectations</span>
            </h2>
            <p className="section-lead">
              Gargantua Software Solutions is a full-stack product studio. We
              partner with startups and enterprises to turn ambitious ideas into
              fast, beautiful, reliable software.
            </p>
            <p className="about-copy">
              Our name comes from the largest black hole we know — a reminder
              that the right product doesn&apos;t chase attention. It creates its
              own gravity. That is the standard we hold every line of code,
              every pixel and every interaction to.
            </p>
            <a href="#process" className="text-link">
              See how we work
              <Icon name="arrowRight" size={18} />
            </a>
          </Reveal>

          <div className="pillar-list">
            {pillars.map((pillar, index) => (
              <Reveal key={pillar.number} delay={index * 90}>
                <SpotlightCard className="card pillar-card">
                  <span className="pillar-num" aria-hidden="true">
                    {pillar.number}
                  </span>
                  <div>
                    <h3>
                      {pillar.title}{" "}
                      <span className="pillar-sub">— {pillar.subtitle}</span>
                    </h3>
                    <p>{pillar.description}</p>
                  </div>
                </SpotlightCard>
              </Reveal>
            ))}
          </div>
        </div>

        <Reveal>
          <div className="stats-band card">
            {stats.map((stat) => (
              <div className="stats-item" key={stat.label}>
                <span className="stat-value">{stat.value}</span>
                <span className="stat-label">{stat.label}</span>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

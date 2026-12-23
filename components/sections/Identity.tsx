import Reveal from "../Reveal";
import SpotlightCard from "../SpotlightCard";
import {
  coreValues,
  targetAudiences,
  visionMissionPurpose,
} from "@/lib/content";

export default function Identity() {
  const { vision, mission, purpose } = visionMissionPurpose;

  return (
    <section
      id="identity"
      className="section identity"
      aria-label="Vision, mission, purpose, core values, and audience"
    >
      <div className="section-glow glow-a" aria-hidden="true" />
      <div className="container">
        {/* Vision & Mission */}
        <div className="vmp-grid">
          <Reveal className="vmp-cell">
            <SpotlightCard className="vmp-card">
              <span className="eyebrow">{vision.label}</span>
              <p className="vmp-statement">{vision.statement}</p>
            </SpotlightCard>
          </Reveal>

          <Reveal className="vmp-cell" delay={80}>
            <SpotlightCard className="vmp-card">
              <span className="eyebrow">{mission.label}</span>
              <p className="vmp-statement">{mission.statement}</p>
            </SpotlightCard>
          </Reveal>
        </div>

        {/* Purpose */}
        <Reveal delay={100}>
          <SpotlightCard className="purpose-card">
            <span className="eyebrow">{purpose.label}</span>
            <h2 className="purpose-lead">{purpose.lead}</h2>
            <p className="purpose-body">{purpose.body}</p>
          </SpotlightCard>
        </Reveal>

        {/* Core Values */}
        <div className="identity-block">
          <Reveal className="section-head">
            <span className="eyebrow">Core Values</span>
            <h2 className="section-title">
              The Principles Behind{" "}
              <span className="grad">Our Technology</span>
            </h2>
          </Reveal>

          <div className="values-grid">
            {coreValues.map((item, i) => (
              <Reveal key={item.title} delay={(i % 4) * 50} className="values-cell">
                <SpotlightCard className="value-card">
                  <span className="value-num mono" aria-hidden="true">
                    {item.number}
                  </span>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </SpotlightCard>
              </Reveal>
            ))}
          </div>
        </div>

        {/* Target Audience */}
        <div className="identity-block">
          <Reveal className="section-head">
            <span className="eyebrow">Who We Build For</span>
            <h2 className="section-title">
              Built for Financial Professionals{" "}
              <span className="grad">and Growing Businesses</span>
            </h2>
            <p className="section-lead">
              Our financial technology solutions are designed around the
              operational needs of accounting professionals, firms, SMEs, and
              enterprise finance teams.
            </p>
          </Reveal>

          <ul className="audience-grid">
            {targetAudiences.map((aud, i) => (
              <li key={aud.title} className="audience-cell">
                <Reveal delay={(i % 3) * 50}>
                  <SpotlightCard className="audience-card">
                    <span className="audience-idx mono" aria-hidden="true">
                      0{i + 1}
                    </span>
                    <h3>{aud.title}</h3>
                    <p>{aud.description}</p>
                  </SpotlightCard>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

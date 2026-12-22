import Reveal from "../Reveal";
import SpotlightCard from "../SpotlightCard";
import { stackGroups } from "@/lib/content";

export default function Stack() {
  return (
    <section id="stack" className="section stack">
      <div className="container">
        <Reveal className="section-head center">
          <span className="eyebrow">06 — Toolkit</span>
          <h2 className="section-title">
            Modern tools, <span className="grad">battle-tested</span>
          </h2>
          <p className="section-lead">
            We choose boring, reliable technology where it matters — and
            cutting-edge tools where it creates an edge.
          </p>
        </Reveal>

        <div className="stack-grid">
          {stackGroups.map((group, index) => (
            <Reveal
              key={group.label}
              className="stack-cell"
              delay={(index % 3) * 80}
            >
              <SpotlightCard className="stack-card">
                <div className="stack-card-head">
                  <span className="stack-num mono" aria-hidden="true">
                    0{index + 1}
                  </span>
                  <h3>{group.label}</h3>
                </div>
                <ul className="chip-row">
                  {group.items.map((item) => (
                    <li className="chip" key={item}>
                      {item}
                    </li>
                  ))}
                </ul>
              </SpotlightCard>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

import Reveal from "../Reveal";
import SpotlightCard from "../SpotlightCard";
import { stackGroups } from "@/lib/content";

export default function Stack() {
  return (
    <section id="stack" className="section stack">
      <div className="container">
        <Reveal className="section-head center">
          <span className="eyebrow">05 · Our toolkit</span>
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
            <Reveal key={group.label} delay={index * 70}>
              <SpotlightCard className="card stack-card">
                <h3>{group.label}</h3>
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

import Icon from "../Icons";
import ProjectCosmicCanvas from "../ProjectCosmicCanvas";
import Reveal from "../Reveal";
import SpotlightCard from "../SpotlightCard";
import TiltCard from "../TiltCard";
import { capabilityShowcases, flagshipProduct } from "@/lib/content";

export default function Work() {
  return (
    <section id="products" className="section work">
      <div className="section-glow glow-b" aria-hidden="true" />
      <div className="container">
        {/* Flagship Product — BOOKKEEPER */}
        <Reveal className="bookkeeper-wrap">
          <SpotlightCard className="bookkeeper-card">
            <div className="bookkeeper-copy">
              <span className="eyebrow">{flagshipProduct.eyebrow}</span>
              <div className="bookkeeper-name mono">{flagshipProduct.name}</div>
              <h2 className="section-title bookkeeper-title">
                {flagshipProduct.headlineTop}
                <br />
                <span className="grad">{flagshipProduct.headlineAccent}</span>
              </h2>
              <p className="bookkeeper-desc">{flagshipProduct.description}</p>
              <p className="bookkeeper-objective">{flagshipProduct.objective}</p>

              <ul className="chip-row" aria-label="BOOKKEEPER focus areas">
                {flagshipProduct.focusTags.map((tag) => (
                  <li className="chip" key={tag}>
                    {tag}
                  </li>
                ))}
              </ul>

              <div className="bookkeeper-actions">
                <a href="#contact" className="btn btn-primary">
                  Discover BOOKKEEPER
                  <Icon name="arrowUpRight" size={17} />
                </a>
                <a href="#contact" className="btn btn-ghost">
                  Contact Us About BOOKKEEPER
                </a>
              </div>
            </div>

            <div className="bookkeeper-emblem" aria-hidden="true">
              <span className="bk-ring bk-ring-outer" />
              <span className="bk-ring bk-ring-mid" />
              <span className="bk-ring bk-ring-inner" />
              <span className="bk-beam" />
              <span className="bk-core">
                <span className="mono">BK</span>
              </span>
              <span className="bk-label mono">FLAGSHIP FINTECH ECOSYSTEM</span>
            </div>
          </SpotlightCard>
        </Reveal>

        {/* Three Real-Time Cosmic FinTech Capability Showcases */}
        <Reveal className="section-head capabilities-head">
          <span className="eyebrow">04 — FinTech Capabilities</span>
          <h2 className="section-title">
            Powering Finance <span className="grad">Through Technology</span>
          </h2>
          <p className="section-lead">
            Core financial software capabilities engineered by Gargantua
            Software Solutions to support modern accounting, connected systems,
            and intelligent automation.
          </p>
        </Reveal>

        <div className="showcase-list">
          {capabilityShowcases.map((item, index) => (
            <Reveal
              key={item.title}
              className={`showcase ${index % 2 === 1 ? "is-flipped" : ""}`}
            >
              <article className="showcase-article">
                <TiltCard className={`showcase-visual work-${item.variant}`}>
                  <ProjectCosmicCanvas variant={item.variant} />
                  <span className="visual-index" aria-hidden="true">
                    {item.index}
                  </span>
                  <span className="visual-tag mono" aria-hidden="true">
                    {item.category} · {item.index} / 0{capabilityShowcases.length}
                  </span>
                  <span className="visual-metric">
                    <strong>{item.badgeTitle}</strong>
                    <small>{item.badgeSub}</small>
                  </span>
                </TiltCard>

                <div className="showcase-body">
                  <ul className="chip-row" aria-label={`${item.title} areas`}>
                    {item.tags.map((tag) => (
                      <li className="chip" key={tag}>
                        {tag}
                      </li>
                    ))}
                  </ul>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                  <a
                    className="text-link"
                    href="#contact"
                    aria-label={`Inquire about ${item.title}`}
                  >
                    Discuss this capability
                    <Icon name="arrowUpRight" size={17} />
                  </a>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

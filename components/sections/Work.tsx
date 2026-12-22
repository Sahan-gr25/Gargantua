import Icon from "../Icons";
import Reveal from "../Reveal";
import TiltCard from "../TiltCard";
import { projects } from "@/lib/content";

export default function Work() {
  return (
    <section id="work" className="section work">
      <div className="section-glow glow-b" aria-hidden="true" />
      <div className="container">
        <Reveal className="section-head">
          <span className="eyebrow">04 — Selected work</span>
          <h2 className="section-title">
            Products in <span className="grad">stable orbit</span>
          </h2>
          <p className="section-lead">
            A few missions we are proud of — each one designed, built and scaled
            by the Gargantua crew.
          </p>
        </Reveal>

        <div className="showcase-list">
          {projects.map((project, index) => (
            <Reveal
              key={project.title}
              className={`showcase ${index % 2 === 1 ? "is-flipped" : ""}`}
            >
              <article className="showcase-article">
                <TiltCard className={`showcase-visual work-${project.variant}`}>
                  <div className="visual-stars" aria-hidden="true" />
                  <div className="visual-glow" aria-hidden="true" data-depth="1.2" />
                  <div className="visual-disk disk-back" aria-hidden="true" data-depth="0.65" />
                  <div className="visual-orb" aria-hidden="true" data-depth="0.45" />
                  <div className="visual-disk disk-front" aria-hidden="true" data-depth="0.95" />
                  <span className="visual-index" aria-hidden="true">
                    {project.index}
                  </span>
                  <span className="visual-tag mono" aria-hidden="true">
                    Mission {project.index} / 0{projects.length}
                  </span>
                  <span className="visual-metric">
                    <strong>{project.metric}</strong>
                    <small>{project.metricLabel}</small>
                  </span>
                </TiltCard>

                <div className="showcase-body">
                  <ul className="chip-row" aria-label="Project technologies">
                    {project.tags.map((tag) => (
                      <li className="chip" key={tag}>
                        {tag}
                      </li>
                    ))}
                  </ul>
                  <h3>{project.title}</h3>
                  <p>{project.description}</p>
                  <a
                    className="text-link"
                    href="#contact"
                    aria-label={`Ask about ${project.title}`}
                  >
                    Ask about this project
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

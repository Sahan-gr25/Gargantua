import Icon from "../Icons";
import Reveal from "../Reveal";
import SpotlightCard from "../SpotlightCard";
import { projects } from "@/lib/content";

export default function Work() {
  return (
    <section id="work" className="section work">
      <div className="section-glow glow-left" aria-hidden="true" />
      <div className="container">
        <Reveal className="section-head">
          <span className="eyebrow">03 · Selected work</span>
          <h2 className="section-title">
            Products in <span className="grad">stable orbit</span>
          </h2>
          <p className="section-lead">
            A few missions we are proud of — each one designed, built and scaled
            by the Gargantua crew.
          </p>
        </Reveal>

        <div className="work-grid">
          {projects.map((project, index) => (
            <Reveal key={project.title} delay={index * 100}>
              <SpotlightCard className="card work-card">
                <div className={`work-visual work-${project.variant}`} aria-hidden="true">
                  <span className="work-halo" />
                  <span className="work-stars" />
                  <span className="work-ring work-ring-back" />
                  <span className="work-orb" />
                  <span className="work-ring" />
                  <span className="work-index">{project.index}</span>
                  <span className="work-metric">
                    <strong>{project.metric}</strong>
                    {project.metricLabel}
                  </span>
                </div>
                <div className="work-body">
                  <ul className="chip-row" aria-label="Project technologies">
                    {project.tags.map((tag) => (
                      <li className="chip" key={tag}>
                        {tag}
                      </li>
                    ))}
                  </ul>
                  <h3>{project.title}</h3>
                  <p>{project.description}</p>
                  <a className="text-link" href="#contact" aria-label={`Ask about ${project.title}`}>
                    Ask about this project
                    <Icon name="arrowUpRight" size={17} />
                  </a>
                </div>
              </SpotlightCard>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

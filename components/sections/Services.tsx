import Icon from "../Icons";
import Reveal from "../Reveal";
import SpotlightCard from "../SpotlightCard";
import { services } from "@/lib/content";

export default function Services() {
  return (
    <section id="services" className="section services">
      <div className="section-glow glow-right" aria-hidden="true" />
      <div className="container">
        <Reveal className="section-head">
          <span className="eyebrow">02 · What we do</span>
          <h2 className="section-title">
            Capabilities engineered for{" "}
            <span className="grad">escape velocity</span>
          </h2>
          <p className="section-lead">
            One senior team, every layer of your product. Strategy, design,
            engineering and scale — without the hand-offs.
          </p>
        </Reveal>

        <div className="services-grid">
          {services.map((service, index) => (
            <Reveal key={service.title} delay={(index % 3) * 90}>
              <SpotlightCard className="card service-card">
                <div className="service-top">
                  <span className="service-icon">
                    <Icon name={service.icon} size={24} />
                  </span>
                  <span className="service-index" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3>{service.title}</h3>
                <p>{service.description}</p>
                <ul className="chip-row" aria-label={`${service.title} technologies`}>
                  {service.tags.map((tag) => (
                    <li className="chip" key={tag}>
                      {tag}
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

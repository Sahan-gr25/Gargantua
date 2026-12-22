"use client";

import { useState } from "react";
import Icon from "../Icons";
import Reveal from "../Reveal";
import { services, stats } from "@/lib/content";

export default function Services() {
  const [open, setOpen] = useState<number>(0);

  return (
    <section id="services" className="section services">
      <div className="section-glow glow-a" aria-hidden="true" />
      <div className="container">
        <Reveal>
          <div className="stats-band" role="list" aria-label="Company numbers">
            {stats.map((stat) => (
              <div className="stats-item" role="listitem" key={stat.label}>
                <span className="stats-value grad">{stat.value}</span>
                <span className="stats-label">{stat.label}</span>
              </div>
            ))}
          </div>
        </Reveal>

        <div className="services-layout">
          <div className="services-intro">
            <Reveal>
              <span className="eyebrow">03 — Capabilities</span>
              <h2 className="section-title">
                Capabilities engineered for{" "}
                <span className="grad">escape velocity</span>
              </h2>
              <p className="section-lead">
                One senior team, every layer of your product. Strategy, design,
                engineering and scale — without the hand-offs.
              </p>
            </Reveal>

            <div className="services-orbit" aria-hidden="true">
              <span className="orbit-ring r1" />
              <span className="orbit-ring r2" />
              <span className="orbit-core" />
              <span className="orbit-moon" />
            </div>

            <Reveal>
              <a href="#contact" className="text-link">
                Start a project
                <Icon name="arrowUpRight" size={18} />
              </a>
            </Reveal>
          </div>

          <ul className="service-list">
            {services.map((service, index) => {
              const isOpen = open === index;
              return (
                <li key={service.title} className={`service-row ${isOpen ? "is-open" : ""}`}>
                  <Reveal delay={Math.min(index, 3) * 60}>
                    <h3 className="service-heading">
                      <button
                        type="button"
                        className="service-toggle"
                        id={`service-btn-${index}`}
                        aria-expanded={isOpen}
                        aria-controls={`service-panel-${index}`}
                        onClick={() => setOpen(isOpen ? -1 : index)}
                      >
                        <span className="service-num mono" aria-hidden="true">
                          0{index + 1}
                        </span>
                        <span className="service-name">{service.title}</span>
                        <span className="service-icon" aria-hidden="true">
                          <Icon name={service.icon} size={22} />
                        </span>
                        <span className="service-plus" aria-hidden="true" />
                      </button>
                    </h3>
                    <div
                      className="service-panel"
                      id={`service-panel-${index}`}
                      role="region"
                      aria-labelledby={`service-btn-${index}`}
                      inert={!isOpen}
                    >
                      <div className="service-panel-inner">
                        <p>{service.description}</p>
                        <ul
                          className="chip-row"
                          aria-label={`${service.title} technologies`}
                        >
                          {service.tags.map((tag) => (
                            <li className="chip" key={tag}>
                              {tag}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </Reveal>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

"use client";

import { useEffect, useState } from "react";
import Icon from "../Icons";
import Reveal from "../Reveal";
import { businessAreas, services as defaultServices, type Service } from "@/lib/content";
import type { ServiceDTO } from "@/lib/service";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export default function Services() {
  const [open, setOpen] = useState<number>(0);
  const [items, setItems] = useState<Service[]>(defaultServices);

  useEffect(() => {
    let active = true;
    fetch(`${BASE_PATH}/api/services`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return;
        const data = (await res.json()) as {
          ok?: boolean;
          services?: ServiceDTO[];
        };
        if (active && data.ok && Array.isArray(data.services)) {
          setItems(
            data.services.map((s) => ({
              icon: s.icon,
              title: s.title,
              description: s.description,
              tags: s.tags,
            }))
          );
        }
      })
      .catch(() => {
        // Keep default static services if API is unavailable (e.g. static export)
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section id="services" className="section services">
      <div className="section-glow glow-a" aria-hidden="true" />
      <div className="container">
        <div className="services-layout">
          <div className="services-intro">
            <Reveal>
              <span className="eyebrow">03 — Official Services</span>
              <h2 className="section-title">
                Specialized FinTech{" "}
                <span className="grad">software solutions</span>
              </h2>
              <p className="section-lead">
                From modern accounting software and cloud platforms to financial
                automation and ERP architecture — engineered for accuracy,
                reliability, and long-term scale.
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
                Discuss your financial system
                <Icon name="arrowUpRight" size={18} />
              </a>
            </Reveal>
          </div>

          <ul className="service-list">
            {items.map((service, index) => {
              const isOpen = open === index;
              const num = String(index + 1).padStart(2, "0");
              return (
                <li
                  key={`${service.title}-${index}`}
                  className={`service-row ${isOpen ? "is-open" : ""}`}
                >
                  <Reveal delay={Math.min(index, 3) * 45}>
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
                          {num}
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
                          aria-label={`${service.title} focus areas`}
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

        {/* Our Business Areas */}
        <div className="areas-block">
          <Reveal className="section-head">
            <span className="eyebrow">Our Business Areas</span>
            <h2 className="section-title">
              Core Financial Technology{" "}
              <span className="grad">Domains</span>
            </h2>
          </Reveal>

          <ul className="areas-grid">
            {businessAreas.map((area, i) => (
              <li key={area} className="area-item">
                <span className="area-num mono" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="area-name">{area}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

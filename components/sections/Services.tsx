"use client";

import { useEffect, useState } from "react";
import Icon from "../Icons";
import { services as defaultServices, type Service } from "@/lib/content";
import type { ServiceDTO } from "@/lib/service";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export default function Services() {
  const [items, setItems] = useState<Service[]>(defaultServices);

  useEffect(() => {
    let active = true;
    fetch(`${BASE_PATH}/api/services`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return;
        const data = (await res.json()) as { ok?: boolean; services?: ServiceDTO[] };
        if (active && data.ok && Array.isArray(data.services) && data.services.length > 0) {
          setItems(data.services);
        }
      })
      .catch(() => {
        // Keep the static services when the API is unavailable.
      });
    return () => { active = false; };
  }, []);

  return (
    <section id="services" className="section services service-directory">
      <div className="container">
        <header className="directory-heading">
          <div>
            <span className="eyebrow">01 — Our Services</span>
            <h2 className="section-title">What we can build for you</h2>
          </div>
          <p className="section-lead">
            Explore our accounting and financial software services. Choose an
            offering to start a conversation about your needs.
          </p>
        </header>
        <ul className="directory-grid">
          {items.map((service, index) => (
            <li className="directory-card" key={`${service.title}-${index}`}>
              <div className="directory-card-top">
                <span className="directory-icon"><Icon name={service.icon} size={24} /></span>
                <span className="mono directory-number" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>
              <h3>{service.title}</h3>
              <p>{service.description}</p>
              {service.tags.length > 0 && (
                <ul className="chip-row" aria-label="Focus areas">
                  {service.tags.map((tag, i) => <li className="chip" key={`${tag}-${i}`}>{tag}</li>)}
                </ul>
              )}
              <a
                className="directory-link"
                href="#contact"
                aria-label={`Enquire about ${service.title}`}
                onClick={() => window.dispatchEvent(new CustomEvent("gargantua:service-inquiry", {
                  detail: service.title,
                }))}
              >
                Enquire about this service <Icon name="arrowUpRight" size={17} />
              </a>
            </li>
          ))}
        </ul>
        <div className="directory-help">
          <div>
            <h3>Not sure what you need?</h3>
            <p>Tell us about your goals and we can discuss the right approach.</p>
          </div>
          <a href="#contact" className="btn btn-primary">Contact our team <span aria-hidden="true">→</span></a>
        </div>
      </div>
    </section>
  );
}

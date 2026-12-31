"use client";

import { useEffect, useState } from "react";
import Icon from "../Icons";
import ProductCard from "../ProductCard";
import ProjectCosmicCanvas from "../ProjectCosmicCanvas";
import Reveal from "../Reveal";
import TiltCard from "../TiltCard";
import { capabilityShowcases, flagshipProduct } from "@/lib/content";
import type { ProductDTO } from "@/lib/product";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const FALLBACK_PRODUCTS: ProductDTO[] = [
  {
    id: "default-bookkeeper",
    name: flagshipProduct.name,
    slug: "bookkeeper",
    eyebrow: flagshipProduct.eyebrow,
    headlineTop: flagshipProduct.headlineTop,
    headlineAccent: flagshipProduct.headlineAccent,
    description: flagshipProduct.description,
    objective: flagshipProduct.objective,
    focusTags: flagshipProduct.focusTags,
    emblemCode: "BK",
    emblemLabel: "FLAGSHIP FINTECH ECOSYSTEM",
    primaryCtaLabel: `Discover ${flagshipProduct.name}`,
    primaryCtaHref: "#contact",
    secondaryCtaLabel: `Contact Us About ${flagshipProduct.name}`,
    secondaryCtaHref: "#contact",
    displayOrder: 1,
    isActive: true,
    isFeatured: true,
  },
];

export default function Work() {
  const [products, setProducts] = useState<ProductDTO[]>(FALLBACK_PRODUCTS);

  useEffect(() => {
    let active = true;
    fetch(`${BASE_PATH}/api/products`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return;
        const data = (await res.json()) as {
          ok?: boolean;
          products?: ProductDTO[];
        };
        if (
          active &&
          data.ok &&
          Array.isArray(data.products) &&
          data.products.length > 0
        ) {
          setProducts(data.products);
        }
      })
      .catch(() => {
        // Keep fallback flagship product if API is unavailable
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section id="products" className="section work">
      <div className="section-glow glow-b" aria-hidden="true" />
      <div className="container">
        {/* Dynamic Products */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "clamp(1.75rem, 3.5vw, 2.75rem)",
          }}
        >
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        {/* Three Real-Time Cosmic FinTech Capability Showcases */}
        <Reveal className="section-head capabilities-head">
          <span className="eyebrow">02 — FinTech Capabilities</span>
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

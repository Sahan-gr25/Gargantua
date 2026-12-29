import Icon from "./Icons";
import Reveal from "./Reveal";
import SpotlightCard from "./SpotlightCard";
import type { ProductDTO } from "@/lib/product";

interface ProductCardProps {
  product: ProductDTO;
}

function isExternalHref(href: string): boolean {
  return /^https?:\/\//i.test(href);
}

export default function ProductCard({ product }: ProductCardProps) {
  const primaryExternal = isExternalHref(product.primaryCtaHref);
  const secondaryExternal = isExternalHref(product.secondaryCtaHref);

  return (
    <Reveal className="bookkeeper-wrap">
      <SpotlightCard className="bookkeeper-card">
        <div className="bookkeeper-copy">
          <span className="eyebrow">{product.eyebrow}</span>
          <div className="bookkeeper-name mono">{product.name}</div>
          <h2 className="section-title bookkeeper-title">
            {product.headlineTop}
            {product.headlineAccent ? (
              <>
                {" "}
                <br />
                <span className="grad">{product.headlineAccent}</span>
              </>
            ) : null}
          </h2>
          <p className="bookkeeper-desc">{product.description}</p>
          {product.objective ? (
            <p className="bookkeeper-objective">{product.objective}</p>
          ) : null}

          {product.focusTags.length > 0 ? (
            <ul className="chip-row" aria-label={`${product.name} focus areas`}>
              {product.focusTags.map((tag) => (
                <li className="chip" key={tag}>
                  {tag}
                </li>
              ))}
            </ul>
          ) : null}

          <div className="bookkeeper-actions">
            <a
              href={product.primaryCtaHref}
              className="btn btn-primary"
              {...(primaryExternal
                ? { target: "_blank", rel: "noopener noreferrer" }
                : {})}
            >
              {product.primaryCtaLabel}
              <Icon name="arrowUpRight" size={17} />
            </a>
            {product.secondaryCtaLabel ? (
              <a
                href={product.secondaryCtaHref}
                className="btn btn-ghost"
                {...(secondaryExternal
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
              >
                {product.secondaryCtaLabel}
              </a>
            ) : null}
          </div>
        </div>

        <div className="bookkeeper-emblem" aria-hidden="true">
          <span className="bk-ring bk-ring-outer" />
          <span className="bk-ring bk-ring-mid" />
          <span className="bk-ring bk-ring-inner" />
          <span className="bk-beam" />
          <span className="bk-core">
            <span className="mono">{product.emblemCode}</span>
          </span>
          <span className="bk-label mono">{product.emblemLabel}</span>
        </div>
      </SpotlightCard>
    </Reveal>
  );
}

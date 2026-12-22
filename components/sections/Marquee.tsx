import { marqueeItems } from "@/lib/content";

export default function Marquee() {
  return (
    <div className="marquee" aria-label="Technologies we work with">
      <div className="marquee-track">
        {[0, 1].map((copy) => (
          <ul
            className="marquee-group"
            key={copy}
            aria-hidden={copy === 1 ? true : undefined}
          >
            {marqueeItems.map((item) => (
              <li key={item}>
                <span className="spark" aria-hidden="true">
                  ✦
                </span>
                {item}
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}

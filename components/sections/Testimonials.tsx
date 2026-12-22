import Icon from "../Icons";
import Reveal from "../Reveal";
import SpotlightCard from "../SpotlightCard";
import { testimonials } from "@/lib/content";

export default function Testimonials() {
  return (
    <section id="testimonials" className="section testimonials">
      <div className="section-glow glow-left" aria-hidden="true" />
      <div className="container">
        <Reveal className="section-head">
          <span className="eyebrow">✦ Client signals</span>
          <h2 className="section-title">
            Trusted by teams who <span className="grad">ship boldly</span>
          </h2>
        </Reveal>

        <div className="testimonials-grid">
          {testimonials.map((item, index) => (
            <Reveal key={item.name} delay={index * 90}>
              <SpotlightCard className="card quote-card">
                <span className="quote-mark" aria-hidden="true">
                  <Icon name="quote" size={26} />
                </span>
                <blockquote>
                  <p>{item.quote}</p>
                </blockquote>
                <footer className="quote-author">
                  <span className="avatar" aria-hidden="true">
                    {item.initials}
                  </span>
                  <span>
                    <strong>{item.name}</strong>
                    <small>{item.role}</small>
                  </span>
                </footer>
              </SpotlightCard>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

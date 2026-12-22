"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import Icon from "../Icons";
import Reveal from "../Reveal";
import { testimonials } from "@/lib/content";

const AUTOPLAY_MS = 7000;
const N = testimonials.length;

export default function Testimonials() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const drag = useRef<{ x: number } | null>(null);

  const go = (next: number) => setIndex(((next % N) + N) % N);

  /* Autoplay — paused on hover / focus, disabled for reduced motion */
  useEffect(() => {
    if (paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setTimeout(() => setIndex((i) => (i + 1) % N), AUTOPLAY_MS);
    return () => window.clearTimeout(id);
  }, [index, paused]);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    drag.current = { x: e.clientX };
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 45) go(dx < 0 ? index + 1 : index - 1);
  };

  return (
    <section id="testimonials" className="section testimonials">
      <div className="section-glow glow-b" aria-hidden="true" />
      <div className="container">
        <Reveal className="section-head">
          <span className="eyebrow">07 — Client signals</span>
          <h2 className="section-title">
            Trusted by teams who <span className="grad">ship boldly</span>
          </h2>
        </Reveal>

        <Reveal delay={100}>
          <div
            className="testimonial-shell"
            role="region"
            aria-roledescription="carousel"
            aria-label="Client testimonials"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocusCapture={() => setPaused(true)}
            onBlurCapture={() => setPaused(false)}
          >
            <span className="testimonial-mark" aria-hidden="true">
              <Icon name="quote" size={34} />
            </span>

            <div
              className="testimonial-viewport"
              aria-live="polite"
              onPointerDown={onPointerDown}
              onPointerUp={onPointerUp}
              onPointerCancel={() => {
                drag.current = null;
              }}
            >
              <div
                className="testimonial-track"
                style={{ transform: `translate3d(-${index * 100}%, 0, 0)` }}
              >
                {testimonials.map((item, i) => (
                  <figure
                    className="testimonial-slide"
                    key={item.name}
                    aria-hidden={i !== index}
                    inert={i !== index}
                  >
                    <blockquote>
                      <p>{item.quote}</p>
                    </blockquote>
                    <figcaption className="quote-author">
                      <span className="avatar" aria-hidden="true">
                        {item.initials}
                      </span>
                      <span className="quote-author-text">
                        <strong>{item.name}</strong>
                        <small>{item.role}</small>
                      </span>
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>

            <div className="testimonial-controls">
              <div className="testimonial-dots" role="group" aria-label="Choose testimonial">
                {testimonials.map((item, i) => (
                  <button
                    key={item.name}
                    type="button"
                    className={`dot ${i === index ? "is-active" : ""}`}
                    aria-label={`Show testimonial ${i + 1} of ${N}: ${item.name}`}
                    aria-current={i === index ? "true" : undefined}
                    onClick={() => go(i)}
                  />
                ))}
              </div>
              <span className="testimonial-count mono" aria-hidden="true">
                0{index + 1} / 0{N}
              </span>
              <div className="testimonial-arrows">
                <button
                  type="button"
                  className="btn-icon"
                  aria-label="Previous testimonial"
                  onClick={() => go(index - 1)}
                >
                  <Icon name="arrowRight" size={19} style={{ transform: "rotate(180deg)" }} />
                </button>
                <button
                  type="button"
                  className="btn-icon"
                  aria-label="Next testimonial"
                  onClick={() => go(index + 1)}
                >
                  <Icon name="arrowRight" size={19} />
                </button>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

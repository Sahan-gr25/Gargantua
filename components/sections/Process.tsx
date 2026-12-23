"use client";

import { useEffect, useRef, useState } from "react";
import { processSteps } from "@/lib/content";

const N = processSteps.length;

export default function Process() {
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLOListElement>(null);

  /* Light up the step crossing the middle of the viewport */
  useEffect(() => {
    const list = listRef.current;
    if (!list || typeof IntersectionObserver === "undefined") return;
    const steps = Array.from(list.querySelectorAll<HTMLElement>(".process-step"));

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = steps.indexOf(entry.target as HTMLElement);
            if (idx >= 0) setActive(idx);
          }
        });
      },
      { rootMargin: "-42% 0px -42% 0px", threshold: 0 }
    );
    steps.forEach((step) => io.observe(step));
    return () => io.disconnect();
  }, []);

  return (
    <section id="process" className="section process">
      <div className="section-glow glow-a" aria-hidden="true" />
      <div className="container process-layout">
        <div className="process-intro">
          <span className="eyebrow">05 — Engineering Process</span>
          <h2 className="section-title">
            Disciplined financial{" "}
            <span className="grad">software delivery</span>
          </h2>
          <p className="section-lead">
            A structured engineering lifecycle built around financial accuracy,
            system reliability, and continuous improvement.
          </p>

          <div className="process-meter" aria-hidden="true">
            <span className="process-meter-num" key={active}>
              0{active + 1}
            </span>
            <span className="process-meter-total mono">/ 0{N}</span>
          </div>
          <div className="process-meter-bar" aria-hidden="true">
            <span style={{ transform: `scaleX(${(active + 1) / N})` }} />
          </div>
        </div>

        <ol className="process-steps" ref={listRef}>
          {processSteps.map((step, i) => (
            <li
              key={step.number}
              className={`process-step ${i === active ? "is-active" : ""} ${
                i < active ? "is-past" : ""
              }`}
            >
              <div className="process-step-inner">
                <span className="process-orbit-node" aria-hidden="true" />
                <span className="process-step-num mono" aria-hidden="true">
                  {step.number}
                </span>
                <div className="process-step-copy">
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

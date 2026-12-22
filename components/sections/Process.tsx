import Reveal from "../Reveal";
import SpotlightCard from "../SpotlightCard";
import { processSteps } from "@/lib/content";

export default function Process() {
  return (
    <section id="process" className="section process">
      <div className="section-glow glow-right" aria-hidden="true" />
      <div className="container">
        <Reveal className="section-head center">
          <span className="eyebrow">04 · How we work</span>
          <h2 className="section-title">
            From first signal to <span className="grad">liftoff</span>
          </h2>
          <p className="section-lead">
            A clear, collaborative process with no black boxes — you see
            progress every single week.
          </p>
        </Reveal>

        <div className="process-grid">
          {processSteps.map((step, index) => (
            <Reveal key={step.number} delay={index * 90}>
              <SpotlightCard className="card process-step">
                <span className="step-num" aria-hidden="true">
                  {step.number}
                </span>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </SpotlightCard>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

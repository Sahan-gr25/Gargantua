"use client";

import { useState, type FormEvent } from "react";
import Icon from "../Icons";
import Reveal from "../Reveal";
import { budgets, projectTypes, site } from "@/lib/content";

export default function Contact() {
  const [sent, setSent] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);

    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const company = String(data.get("company") ?? "").trim();
    const projectType = String(data.get("projectType") ?? "");
    const budget = String(data.get("budget") ?? "");
    const message = String(data.get("message") ?? "").trim();

    const subject = `Project inquiry from ${name}${company ? ` (${company})` : ""}`;
    const body = [
      "Hi Gargantua team,",
      "",
      message,
      "",
      "—",
      `Name: ${name}`,
      `Email: ${email}`,
      company ? `Company: ${company}` : "",
      projectType ? `Project type: ${projectType}` : "",
      budget ? `Budget: ${budget}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    window.location.href = `mailto:${site.email}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`;
    setSent(true);
  };

  return (
    <section id="contact" className="section contact">
      <div className="section-glow glow-center" aria-hidden="true" />
      <div className="container">
        <div className="contact-grid">
          <Reveal className="contact-info">
            <span className="eyebrow">✦ Contact</span>
            <h2 className="section-title">
              Ready to create your own <span className="grad">gravity?</span>
            </h2>
            <p className="section-lead">
              Tell us about your product, your timeline and your ambition. We
              reply to every serious inquiry within one business day.
            </p>

            <ul className="contact-list">
              <li>
                <span className="contact-icon">
                  <Icon name="mail" size={20} />
                </span>
                <span>
                  <small>Email</small>
                  <a href={`mailto:${site.email}`}>{site.email}</a>
                </span>
              </li>
              <li>
                <span className="contact-icon">
                  <Icon name="phone" size={20} />
                </span>
                <span>
                  <small>Phone</small>
                  <a href={`tel:${site.phone.replace(/\s+/g, "")}`}>{site.phone}</a>
                </span>
              </li>
              <li>
                <span className="contact-icon">
                  <Icon name="pin" size={20} />
                </span>
                <span>
                  <small>Based in</small>
                  <span className="contact-plain">{site.location}</span>
                </span>
              </li>
            </ul>

            <div className="contact-socials">
              <a
                href={site.github}
                target="_blank"
                rel="noopener noreferrer"
                className="social-link"
                aria-label="Gargantua on GitHub"
              >
                <Icon name="github" size={20} />
              </a>
              <a
                href={`mailto:${site.email}`}
                className="social-link"
                aria-label="Email Gargantua"
              >
                <Icon name="mail" size={20} />
              </a>
            </div>
          </Reveal>

          <Reveal delay={120}>
            <div className="card contact-card">
              {sent ? (
                <div className="form-success" role="status" aria-live="polite">
                  <span className="success-icon">
                    <Icon name="check" size={30} />
                  </span>
                  <h3>Transmission received</h3>
                  <p>
                    Your email draft is ready — just hit send in your mail app.
                    If nothing opened, write to us directly at{" "}
                    <a href={`mailto:${site.email}`}>{site.email}</a>.
                  </p>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => setSent(false)}
                  >
                    Send another message
                  </button>
                </div>
              ) : (
                <form className="contact-form" onSubmit={handleSubmit}>
                  <div className="form-row">
                    <div className="field">
                      <label htmlFor="name">Full name</label>
                      <input
                        id="name"
                        name="name"
                        type="text"
                        placeholder="Ada Lovelace"
                        autoComplete="name"
                        required
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="email">Work email</label>
                      <input
                        id="email"
                        name="email"
                        type="email"
                        placeholder="ada@company.com"
                        autoComplete="email"
                        required
                      />
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="field">
                      <label htmlFor="company">
                        Company <span className="optional">(optional)</span>
                      </label>
                      <input
                        id="company"
                        name="company"
                        type="text"
                        placeholder="Acme Corp"
                        autoComplete="organization"
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="projectType">Project type</label>
                      <select id="projectType" name="projectType" defaultValue={projectTypes[0]}>
                        {projectTypes.map((type) => (
                          <option key={type} value={type}>
                            {type}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="field">
                    <label htmlFor="budget">Estimated budget</label>
                    <select id="budget" name="budget" defaultValue={budgets[1]}>
                      {budgets.map((budget) => (
                        <option key={budget} value={budget}>
                          {budget}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="message">Tell us about your project</label>
                    <textarea
                      id="message"
                      name="message"
                      rows={5}
                      placeholder="What are you building, who is it for, and when do you want to launch?"
                      required
                    />
                  </div>

                  <button type="submit" className="btn btn-primary btn-block">
                    Send message
                    <Icon name="arrowUpRight" size={18} />
                  </button>
                  <p className="form-note">
                    This opens your email app with everything pre-filled — no
                    data is stored on this site.
                  </p>
                </form>
              )}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

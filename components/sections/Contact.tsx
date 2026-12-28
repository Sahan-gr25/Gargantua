"use client";

import { Confirmation, ContactControls } from "../ContactControls";
import Icon from "../Icons";
import Reveal from "../Reveal";
import { budgets, projectTypes, site } from "@/lib/content";
import { useContactForm } from "../useContactForm";

export default function Contact() {
  const form = useContactForm("page");
  const { errors, handleSubmit, clearError, fieldProps } = form;

  return (
    <section id="contact" className="section contact">
      <div className="section-glow glow-center" aria-hidden="true" />
      <div className="container">
        <div className="contact-grid">
          <Reveal className="contact-info">
            <span className="eyebrow">07 — Contact</span>
            <h2 className="section-title">
              Let&apos;s Build the{" "}
              <span className="grad">Future of Finance.</span>
            </h2>
            <p className="section-lead">
              Connect with Gargantua Software Solutions to discuss accounting
              software, financial management systems, financial automation, and
              specialized FinTech solutions.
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
              {form.confirmation ? <Confirmation form={form} /> : (
                <form method="post" action="/api/contact/" className="contact-form" onSubmit={handleSubmit} noValidate>
                  <div className="form-row">
                    <div className="field">
                      <label htmlFor="name">Full name</label>
                      <input readOnly={!!form.pending}
                        id="name"
                        name="name"
                        type="text"
                        placeholder="Ada Lovelace"
                        autoComplete="name"
                        required
                        onInput={() => clearError("name")}
                        {...fieldProps("name")}
                      />
                      {errors.name && (
                        <p className="field-error" id="name-error" role="alert">
                          {errors.name}
                        </p>
                      )}
                    </div>
                    <div className="field">
                      <label htmlFor="email">Work email</label>
                      <input readOnly={!!form.pending}
                        id="email"
                        name="email"
                        type="email"
                        placeholder="ada@company.com"
                        autoComplete="email"
                        required
                        onInput={() => clearError("email")}
                        {...fieldProps("email")}
                      />
                      {errors.email && (
                        <p className="field-error" id="email-error" role="alert">
                          {errors.email}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="field">
                      <label htmlFor="company">
                        Company <span className="optional">(optional)</span>
                      </label>
                      <input readOnly={!!form.pending}
                        id="company"
                        name="company"
                        type="text"
                        placeholder="Acme Corp"
                        autoComplete="organization"
                        onInput={() => clearError("company")}
                        {...fieldProps("company")}
                      />
                      {errors.company && <p className="field-error" id="company-error" role="alert">{errors.company}</p>}
                    </div>
                    <div className="field">
                      <label htmlFor="projectType">FinTech service / inquiry</label>
                      <select disabled={!!form.pending} id="projectType" name="projectType" defaultValue={projectTypes[0]}>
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
                    <select disabled={!!form.pending} id="budget" name="budget" defaultValue={budgets[1]}>
                      {budgets.map((budget) => (
                        <option key={budget} value={budget}>
                          {budget}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="message">Tell us about your project</label>
                    <textarea readOnly={!!form.pending}
                      id="message"
                      name="message"
                      rows={5}
                      placeholder="What are you building, who is it for, and when do you want to launch?"
                      required
                      onInput={() => clearError("message")}
                      {...fieldProps("message")}
                    />
                    {errors.message && (
                      <p className="field-error" id="message-error" role="alert">
                        {errors.message}
                      </p>
                    )}
                  </div>

                  <ContactControls form={form} button="btn btn-primary btn-block" note="form-note" />
                </form>
              )}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

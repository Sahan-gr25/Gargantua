"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Confirmation, ContactControls } from "../ContactControls";
import Icon from "../Icons";
import Reveal from "../Reveal";
import { budgets, projectTypes, site } from "@/lib/content";
import { useContactForm } from "../useContactForm";

export default function Contact() {
  const form = useContactForm("page");
  const { errors, handleSubmit, clearError, fieldProps } = form;
  const [projectType, setProjectType] = useState("Not sure yet");
  const [customService, setCustomService] = useState("");
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const resetForm = form.reset;
  const confirmed = Boolean(form.confirmation);

  function submitInquiry(event: FormEvent<HTMLFormElement>) {
    const message = messageRef.current;
    if (customService && projectType === "Other service" && message) {
      const prefix = `I’d like to discuss ${customService}.`;
      if (!message.value.startsWith(prefix)) message.value = `${prefix}\n\n${message.value}`;
    }
    void handleSubmit(event);
  }

  useEffect(() => {
    const selectService = (event: Event) => {
      const title = (event as CustomEvent<string>).detail;
      if (typeof title !== "string") return;
      const known = projectTypes.includes(title);
      setProjectType(known ? title : "Other service");
      setCustomService(known ? "" : title);
      if (confirmed) resetForm();
      if (!known && messageRef.current && !messageRef.current.value.trim()) {
        messageRef.current.value = `I’d like to discuss ${title}. `;
      }
    };
    window.addEventListener("gargantua:service-inquiry", selectService);
    return () => window.removeEventListener("gargantua:service-inquiry", selectService);
  }, [confirmed, resetForm]);

  return (
    <section id="contact" className="section contact">
      <div className="section-glow glow-center" aria-hidden="true" />
      <div className="container">
        <div className="contact-grid">
          <Reveal className="contact-info">
            <span className="eyebrow">06 — Contact</span>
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
                href={site.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="social-link"
                aria-label="Gargantua on LinkedIn"
              >
                <Icon name="linkedin" size={20} />
              </a>
              <a
                href={site.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="social-link"
                aria-label="Gargantua on Facebook"
              >
                <Icon name="facebook" size={20} />
              </a>
              <a
                href={site.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="social-link"
                aria-label="Chat with Gargantua on WhatsApp"
              >
                <Icon name="whatsapp" size={19} />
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
                <form method="post" action="/api/contact/" className="contact-form" onSubmit={submitInquiry} noValidate>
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
                      <select disabled={!!form.pending} id="projectType" name="projectType"
                        value={projectType} onChange={(event) => {
                          setProjectType(event.target.value);
                          setCustomService("");
                        }}>
                        {projectTypes.map((type) => (
                          <option key={type} value={type}>
                            {type}
                          </option>
                        ))}
                      </select>
                      {customService && projectType === "Other service" && (
                        <p className="field-hint">Selected service: {customService}</p>
                      )}
                    </div>
                  </div>

                  <div className="field">
                    <label htmlFor="budget">Estimated budget</label>
                    <select disabled={!!form.pending} id="budget" name="budget" defaultValue="Not sure yet">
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
                    ref={messageRef}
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

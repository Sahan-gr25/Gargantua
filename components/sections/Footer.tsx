import Icon from "../Icons";
import Logo from "../Logo";
import { services, site } from "@/lib/content";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <a href="#top" aria-label="Gargantua Software Solutions — back to top">
              <Logo id="footer-logo" />
            </a>
            <p>
              We design and engineer software with gravitational pull — web,
              mobile, AI and immersive 3D experiences.
            </p>
            <div className="footer-socials">
              <a
                href={site.github}
                target="_blank"
                rel="noopener noreferrer"
                className="social-link"
                aria-label="Gargantua on GitHub"
              >
                <Icon name="github" size={19} />
              </a>
              <a
                href={`mailto:${site.email}`}
                className="social-link"
                aria-label="Email Gargantua"
              >
                <Icon name="mail" size={19} />
              </a>
            </div>
          </div>

          <div className="footer-col">
            <h4>Company</h4>
            <ul>
              <li>
                <a href="#about">About</a>
              </li>
              <li>
                <a href="#work">Work</a>
              </li>
              <li>
                <a href="#process">Process</a>
              </li>
              <li>
                <a href="#contact">Contact</a>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Services</h4>
            <ul>
              {services.slice(0, 4).map((service) => (
                <li key={service.title}>
                  <a href="#services">{service.title}</a>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-col">
            <h4>Get in touch</h4>
            <ul>
              <li>
                <a href={`mailto:${site.email}`}>{site.email}</a>
              </li>
              <li>
                <a href={`tel:${site.phone.replace(/\s+/g, "")}`}>{site.phone}</a>
              </li>
              <li>
                <span className="footer-muted">{site.location}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <p>
            © {new Date().getFullYear()} {site.name}. All rights reserved.
          </p>
          <p className="footer-tag">
            Built among the stars <span aria-hidden="true">✦</span>
          </p>
          <a href="#top" className="back-top">
            Back to top
            <Icon name="arrowUp" size={16} />
          </a>
        </div>
      </div>
    </footer>
  );
}

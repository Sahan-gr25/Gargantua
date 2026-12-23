import Icon from "../Icons";
import Logo from "../Logo";
import { navLinks, services, site } from "@/lib/content";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-glow" aria-hidden="true" />
      <div className="container">
        <div className="footer-top">
          <div className="footer-brand">
            <a href="#top" className="footer-logo-link" aria-label="Gargantua Software Solutions — back to top">
              <Logo id="footer-logo" variant="full" />
            </a>
            <p className="footer-slogan mono">{site.slogan}</p>
            <p>
              A specialized Financial Technology company focused on accounting
              software, financial management systems, and innovative FinTech
              solutions.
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
            <h4 className="mono">Explore</h4>
            <ul>
              {navLinks.map((link) => (
                <li key={link.href}>
                  <a href={link.href}>{link.label}</a>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-col">
            <h4 className="mono">Services</h4>
            <ul>
              {services.slice(0, 5).map((service) => (
                <li key={service.title}>
                  <a href="#services">{service.title}</a>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-col">
            <h4 className="mono">Get in touch</h4>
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
      </div>

      <div className="footer-word" aria-hidden="true">
        GARGANTUA
      </div>

      <div className="container">
        <div className="footer-bottom">
          <div className="footer-legal">
            <p>
              © {new Date().getFullYear()} {site.name}. All rights reserved.
            </p>
            <p className="footer-credit">
              Black hole 3D model:{" "}
              <a
                href="https://sketchfab.com/3d-models/black-hole-e410da98b1e545ae2acafaaa53587d"
                target="_blank"
                rel="noopener noreferrer"
              >
                “Black Hole” by Nestaeric
              </a>{" "}
              · CC BY 4.0
            </p>
          </div>
          <p className="footer-tag">
            {site.slogan} <span aria-hidden="true">✦</span>
          </p>
          <a href="#top" className="back-top">
            Back to top
            <span className="back-top-icon" aria-hidden="true">
              <Icon name="arrowUp" size={16} />
            </span>
          </a>
        </div>
      </div>
    </footer>
  );
}

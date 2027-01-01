import Icon from "../Icons";
import Logo from "../Logo";
import FooterExploreLinks from "../FooterExploreLinks";
import { services, site } from "@/lib/content";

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
                href={site.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="social-link"
                aria-label="Gargantua on LinkedIn"
              >
                <Icon name="linkedin" size={19} />
              </a>
              <a
                href={site.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="social-link"
                aria-label="Gargantua on Facebook"
              >
                <Icon name="facebook" size={19} />
              </a>
              <a
                href={site.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="social-link"
                aria-label="Chat with Gargantua on WhatsApp"
              >
                <Icon name="whatsapp" size={18} />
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
            <FooterExploreLinks />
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

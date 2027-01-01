import { site } from "./content";

/* The live domain is the default so copies of the site (GitHub Pages, previews)
   name it as the canonical address instead of competing with it. */
export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://gargantuasoftwaresolutions.com"
).replace(/\/+$/, "");

export const seoTitle = `Accounting & Financial Software | ${site.name}`;

export const seoDescription =
  "We build accounting systems, automate financial workflows, and connect business platforms for finance teams and growing companies. Based in Colombo, Sri Lanka.";

/* Only facts shown on the site. */
export const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${siteUrl}/#organization`,
      name: site.name,
      alternateName: site.shortName,
      url: `${siteUrl}/`,
      logo: `${siteUrl}/brand/gargantua-logo-square.png`,
      description: seoDescription,
      slogan: site.slogan,
      sameAs: [site.linkedin, site.facebook],
      address: {
        "@type": "PostalAddress",
        addressLocality: "Colombo",
        addressCountry: "LK",
      },
    },
    {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      name: site.name,
      alternateName: site.shortName,
      url: `${siteUrl}/`,
      inLanguage: "en",
      publisher: { "@id": `${siteUrl}/#organization` },
    },
  ],
};

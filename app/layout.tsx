import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

const display = localFont({
  src: "./fonts/space-grotesk-latin.woff2",
  weight: "500 700",
  variable: "--font-display",
  display: "swap",
});

const body = localFont({
  src: "./fonts/inter-latin.woff2",
  weight: "100 900",
  variable: "--font-body",
  display: "swap",
});

const mono = localFont({
  src: "./fonts/jetbrains-mono-latin.woff2",
  weight: "400 500",
  variable: "--font-mono",
  display: "swap",
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://sahan-gr25.github.io/Gargantua";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Gargantua Software Solutions | Engineering the Future of Finance",
    template: "%s | Gargantua Software Solutions",
  },
  description:
    "Gargantua Software Solutions is a specialized FinTech company developing accounting software, financial management systems, financial automation, and innovative financial technology solutions.",
  keywords: [
    "FinTech Software Development",
    "Accounting Software",
    "Financial Management Systems",
    "Financial Automation",
    "Cloud Accounting Solutions",
    "ERP Financial Systems",
    "BOOKKEEPER",
    "Gargantua Software Solutions",
  ],
  authors: [{ name: "Gargantua Software Solutions" }],
  openGraph: {
    type: "website",
    siteName: "Gargantua Software Solutions",
    title: "Gargantua Software Solutions | Engineering the Future of Finance",
    description:
      "Gargantua Software Solutions is a specialized FinTech company developing accounting software, financial management systems, financial automation, and innovative financial technology solutions.",
    url: "/",
    images: [
      {
        url: "/brand/gargantua-logo-full.png?v=3",
        width: 728,
        height: 246,
        alt: "Gargantua Software Solutions",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Gargantua Software Solutions | Engineering the Future of Finance",
    description:
      "Gargantua Software Solutions is a specialized FinTech company developing accounting software, financial management systems, financial automation, and innovative financial technology solutions.",
    images: ["/brand/gargantua-logo-full.png?v=3"],
  },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var e=performance.getEntriesByType&&performance.getEntriesByType("navigation")[0];var r=e?e.type==="reload":(performance.navigation&&performance.navigation.type===1);if(r){if("scrollRestoration"in history)history.scrollRestoration="manual";if(location.hash)history.replaceState(null,"",location.pathname+location.search);window.__GARGANTUA_RELOAD=true;window.__GARGANTUA_RELOAD_LOCK=true;var z=function(){if(window.__GARGANTUA_RELOAD_LOCK){document.documentElement.scrollTop=0;if(document.body)document.body.scrollTop=0;window.scrollTo(0,0);}};z();document.addEventListener("DOMContentLoaded",z,{once:true});window.addEventListener("load",z,{once:true});window.addEventListener("pageshow",z,{once:true});}}catch(_){}})();`,
          }}
        />
        <link
          rel="preload"
          as="image"
          href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/brand/gargantua-logo-symbol.png?v=3`}
        />
      </head>
      <body>
        {children}
        {/* Without JS the intro overlay and scroll-reveal would leave content invisible */}
        <noscript>
          <style>{`.intro-screen{display:none!important}.reveal{opacity:1!important;transform:none!important}.manifesto{height:auto!important}.manifesto-pin{position:static!important;height:auto!important}.manifesto-stage{position:relative!important;inset:auto!important;height:auto!important}.manifesto .chapters{display:flex!important;flex-direction:column!important;gap:2.5rem}.manifesto .chapter{grid-area:auto!important;opacity:1!important;transform:none!important;pointer-events:auto!important}.manifesto .chapter-bar,.manifesto .chapter-rail,.manifesto .manifesto-scroll{display:none!important}`}</style>
        </noscript>
      </body>
    </html>
  );
}

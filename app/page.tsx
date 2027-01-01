import type { Metadata } from "next";
import WhatsAppButton from "@/components/WhatsAppButton";
import BackToTop from "@/components/BackToTop";
import BlackHoleScene from "@/components/BlackHoleScene";
import IntroOverlay from "@/components/IntroOverlay";
import ScrollFX from "@/components/ScrollFX";
import Navbar from "@/components/Navbar";
import Hero from "@/components/sections/Hero";
import Marquee from "@/components/sections/Marquee";
import About from "@/components/sections/About";
import Identity from "@/components/sections/Identity";
import Services from "@/components/sections/Services";
import Work from "@/components/sections/Work";
import Process from "@/components/sections/Process";
import Team from "@/components/sections/Team";
import Contact from "@/components/sections/Contact";
import Footer from "@/components/sections/Footer";
import { structuredData } from "@/lib/seo";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <BlackHoleScene />
      <IntroOverlay />
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div className="site">
        <ScrollFX />
        <Navbar />
        <main id="main" tabIndex={-1}>
          <Hero />
          <Marquee />
          <Services />
          <Work />
          <About />
          <Identity />
          <Process />
          <Team />
          <Contact />
        </main>
        <Footer />
      </div>
      <WhatsAppButton />
      <BackToTop />
    </>
  );
}

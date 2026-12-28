import QuickContact from "@/components/QuickContact";
import BlackHoleScene from "@/components/BlackHoleScene";
import IntroOverlay from "@/components/IntroOverlay";
import ScrollFX from "@/components/ScrollFX";
import Navbar from "@/components/Navbar";
import Hero from "@/components/sections/Hero";
import Marquee from "@/components/sections/Marquee";
import About from "@/components/sections/About";
import Identity from "@/components/sections/Identity";
import Lab from "@/components/sections/Lab";
import Services from "@/components/sections/Services";
import Work from "@/components/sections/Work";
import Process from "@/components/sections/Process";
import Stack from "@/components/sections/Stack";
import Team from "@/components/sections/Team";
import Contact from "@/components/sections/Contact";
import Footer from "@/components/sections/Footer";

export default function HomePage() {
  return (
    <>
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
          <About />
          <Identity />
          <Lab />
          <Services />
          <Work />
          <Process />
          <Stack />
          <Team />
          <Contact />
        </main>
        <Footer />
      </div>
      <QuickContact />
    </>
  );
}

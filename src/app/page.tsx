import { Background } from "@/components/gl/background";
import { Cursor } from "@/components/cursor";
import { Nav } from "@/components/nav";
import { Preloader } from "@/components/preloader";
import { SmoothScroll } from "@/components/smooth-scroll";
import { About } from "@/components/sections/about";
import { Clients } from "@/components/sections/clients";
import { Contact } from "@/components/sections/contact";
import { Footer } from "@/components/sections/footer";
import { Hero } from "@/components/sections/hero";
import { Process } from "@/components/sections/process";
import { Services } from "@/components/sections/services";
import { Work } from "@/components/sections/work";

export default function Home() {
  return (
    <SmoothScroll>
      <Preloader />
      <Background />
      <Cursor />
      <Nav />
      <main id="main">
        <Hero />
        <About />
        <Work />
        <Services />
        <Process />
        <Clients />
        <Contact />
      </main>
      <Footer />
    </SmoothScroll>
  );
}

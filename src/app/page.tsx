import Hero from "./components/home/Hero";
import BrandsShowcase from "./components/home/BrandsShowcase";
import TimelessCarousel from "./components/home/TimelessCarousel";
import ExclusiveSection from "./components/home/ExclusiveSection";
import OurStory from "./components/home/OurStory";
import TestimonialsSection from "./components/home/TestimonialsSection";
import CollectionsSection from "./components/home/CollectionSection";
import WhyCustomersLoveUs from "./components/home/WhyCustomersLoveUs";
import VideoHero from "./components/home/VideoHero";

export default function Home() {
  return (
    <main className="">
      <Hero />
      <TimelessCarousel />
      <ExclusiveSection/>
      <OurStory />
      {/* <TestimonialsSection /> */}
      <CollectionsSection />
      {/* <WhyCustomersLoveUs /> */}
      <VideoHero />
      {/* <BrandsShowcase /> */}
    </main>
  );
}

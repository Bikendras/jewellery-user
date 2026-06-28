import AboutHero from "../components/about/AboutHero";
import AboutTimeline from "../components/about/AboutTimeline";
import CoreValuesSection from "../components/about/CoreValuesSection";
import JewelryCTASection from "../components/about/JewelryCTASection";
import ValuesMarquee from "../components/about/ValuesMarquee";
import VisionSection from "../components/about/VisionSection";
import VideoHero from "../components/home/VideoHero";

export default function AboutPage() {
  return (
    <main className="bg-main-background">
      <AboutHero />
      <AboutTimeline />
      <VisionSection />
      <ValuesMarquee />
      <CoreValuesSection />
      <JewelryCTASection />
      <VideoHero/>
    </main>
  );
}

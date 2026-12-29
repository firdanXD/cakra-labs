import Hero from "@/components/home/Hero";
import Directions from "@/components/home/Directions";
import Comparison from "@/components/home/Comparison";
import Install from "@/components/home/Install";
import Pricing from "@/components/home/Pricing";
import Testimonials from "@/components/home/Testimonials";
import Questions from "@/components/home/Questions";

export default function Home() {
  return (
    <main>
      <Hero />
      <Directions />
      <Comparison />
      <Pricing />
      <Testimonials />
      <Questions />
      <Install />
    </main>
  );
}

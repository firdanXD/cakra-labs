import Hero from "@/components/home/Hero";
import Directions from "@/components/home/Directions";
import Comparison from "@/components/home/Comparison";
import Install from "@/components/home/Install";
import Questions from "@/components/home/Questions";
import Motion from "@/components/Motion";

export default function Home() {
  return (
    <main>
      <Hero />
      <Directions />
      <Comparison />
      <Questions />
      <Install />
      <Motion />
    </main>
  );
}

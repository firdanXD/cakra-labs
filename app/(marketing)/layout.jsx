import "@/styles/sky.css";
import "@/styles/sections.css";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import Motion from "@/components/Motion";

export default function MarketingLayout({ children }) {
  return (
    <>
      <Navigation />
      {children}
      <Footer />
      <Motion />
    </>
  );
}

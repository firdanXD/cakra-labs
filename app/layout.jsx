import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/styles/sky.css";
import "@/styles/sections.css";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import Motion from "@/components/Motion";
export const metadata = {
  title: "Cakra Labs | Jasa Pembuatan Website dan Aplikasi",
  description:
    "Cakra Labs mengerjakan website bisnis, toko online, dashboard, dan aplikasi sesuai kebutuhan.",
  icons: {
    icon: "/favicon.webp",
    apple: "/apple-touch-icon.webp",
  },
};
export default function Layout({ children }) {
  return (
    <html
      lang="id"
      style={{
        "--font-code": '"Google Sans Code"',
        "--font-flex": '"Google Sans Flex"',
      }}
    >
      {/* Browser extensions can add attributes to body before hydration. */}
      <body suppressHydrationWarning>
        <Navigation />
        {children}
        <Footer />
        <Motion />
      </body>
    </html>
  );
}

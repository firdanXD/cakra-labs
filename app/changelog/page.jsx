import DetailPage from "@/components/DetailPage";
import { projects } from "@/components/showcase";

export const metadata = { title: "Contoh | Cakra Labs" };

export default function Page() {
  return (
    <DetailPage
      label="Contoh"
      title="Contoh desain website"
      description="Lihat contoh website untuk wisata, toko elektronik, dan properti."
      sections={projects}
    />
  );
}

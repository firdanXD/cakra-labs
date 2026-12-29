import DetailPage from "@/components/DetailPage";
import { projectQuestions } from "@/components/project-questions";

export const metadata = { title: "FAQ | Cakra Labs" };

export default function Page() {
  return (
    <DetailPage
      label="FAQ"
      title="Pertanyaan seputar proyek"
      description="Hal yang bisa Anda pertimbangkan sebelum memulai website atau aplikasi."
      sections={projectQuestions}
    />
  );
}

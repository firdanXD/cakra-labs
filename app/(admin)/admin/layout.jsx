import "@/styles/admin.css";

export const metadata = {
  title: {
    default: "Admin | Cakra Labs",
    template: "%s | Admin Cakra Labs",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({ children }) {
  return <div className="admin-root">{children}</div>;
}

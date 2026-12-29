import "@/styles/billing.css";

export const metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export default function PublicBillingLayout({ children }) {
  return <div className="billing-root">{children}</div>;
}

import PaymentResultView from "@/components/billing/PaymentResultView";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Pembayaran Tertunda | Cakra Labs",
  robots: { index: false, follow: false },
};

export default async function PaymentPendingPage({ searchParams }) {
  const params = await searchParams;
  return (
    <PaymentResultView
      variant="pending"
      orderId={String(params?.order_id || "")}
    />
  );
}

import PaymentResultView from "@/components/billing/PaymentResultView";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Pembayaran Gagal | Cakra Labs",
  robots: { index: false, follow: false },
};

export default async function PaymentFailedPage({ searchParams }) {
  const params = await searchParams;
  return (
    <PaymentResultView
      variant="failed"
      orderId={String(params?.order_id || "")}
    />
  );
}

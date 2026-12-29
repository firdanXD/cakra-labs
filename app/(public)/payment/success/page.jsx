import PaymentResultView from "@/components/billing/PaymentResultView";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Status Pembayaran | Cakra Labs",
  robots: { index: false, follow: false },
};

export default async function PaymentSuccessPage({ searchParams }) {
  const params = await searchParams;
  return (
    <PaymentResultView
      variant="success"
      orderId={String(params?.order_id || "")}
    />
  );
}

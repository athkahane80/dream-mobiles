import AdminInvoicePage from "@/components/admin-invoice-page";

export const metadata = {
  title: "Dream Mobiles Invoice Preview",
  description: "Admin invoice preview for Dream Mobiles sales records.",
};

export default async function Page({ params }) {
  const { saleId } = await params;

  return <AdminInvoicePage saleId={saleId} />;
}

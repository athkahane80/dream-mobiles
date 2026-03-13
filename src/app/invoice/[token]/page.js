import PublicInvoicePage from "@/components/public-invoice-page";

export const metadata = {
  title: "Dream Mobiles Invoice",
  description: "Shared invoice from Dream Mobiles.",
};

export default async function Page({ params }) {
  const { token } = await params;

  return <PublicInvoicePage token={token} />;
}

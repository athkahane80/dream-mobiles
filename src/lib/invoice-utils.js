import { digitsOnly, formatCurrency } from "@/lib/formatters";

export function buildPublicInvoiceUrl(origin, shareToken) {
  if (!origin || !shareToken) {
    return "";
  }

  return `${origin}/invoice/${shareToken}`;
}

export function buildAdminInvoiceUrl(origin, saleId) {
  if (!origin || !saleId) {
    return "";
  }

  return `${origin}/admin/invoices/${saleId}`;
}

export function createInvoiceItemLabel(item = {}) {
  return item.device_snapshot || [item.brand, item.model, item.storage].filter(Boolean).join(" ").trim() || "Mobile device";
}

export function createInvoiceWhatsAppUrl({ origin, invoice, phoneNumber = "" }) {
  const invoiceUrl = buildPublicInvoiceUrl(origin, invoice?.share_token);
  const recipient = digitsOnly(phoneNumber || invoice?.customer?.phone || "");
  const customerName = invoice?.customer?.name || "Customer";
  const shopName = invoice?.settings?.shop_name || "Dream Mobiles";
  const amount = formatCurrency(invoice?.total_amount || invoice?.subtotal || 0);
  const message = [
    `Hello ${customerName},`,
    `Thank you for shopping with ${shopName}.`,
    `Your invoice ${invoice?.invoice_no || ""} for ${amount} is ready.`,
    invoiceUrl ? `View or download invoice: ${invoiceUrl}` : null,
    invoice?.settings?.phone_primary ? `Support: ${invoice.settings.phone_primary}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const base = recipient ? `https://wa.me/${recipient}` : "https://wa.me/";
  return `${base}?text=${encodeURIComponent(message)}`;
}

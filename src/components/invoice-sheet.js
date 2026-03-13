import Link from "next/link";
import ProductImage from "@/components/product-image";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/formatters";
import { createInvoiceItemLabel } from "@/lib/invoice-utils";

export default function InvoiceSheet({
  invoice,
  backHref,
  backLabel = "Back",
  modeLabel = "Invoice",
  actions = null,
}) {
  return (
    <div className="invoice-page-shell">
      <div className="invoice-toolbar screen-only">
        <div className="invoice-toolbar-left">
          {backHref ? (
            <Link href={backHref} className="button secondary">
              {backLabel}
            </Link>
          ) : null}
          <span className="mode-badge">{modeLabel}</span>
        </div>
        <div className="invoice-toolbar-actions">{actions}</div>
      </div>

      <article className="invoice-card">
        <header className="invoice-hero">
          <div className="invoice-branding">
            <div className="invoice-mark">DM</div>
            <div>
              <span className="eyebrow">Professional Invoice</span>
              <h1>{invoice.settings.shop_name}</h1>
              <p>{invoice.settings.tagline}</p>
            </div>
          </div>

          <div className="invoice-hero-meta">
            <div className="invoice-number-chip">Invoice #{invoice.invoice_no}</div>
            <dl>
              <div>
                <dt>Date</dt>
                <dd>{formatDateTime(invoice.sold_at)}</dd>
              </div>
              <div>
                <dt>Payment</dt>
                <dd>{invoice.payment_mode || "-"}</dd>
              </div>
              <div>
                <dt>Total</dt>
                <dd>{formatCurrency(invoice.total_amount)}</dd>
              </div>
            </dl>
          </div>
        </header>

        <section className="invoice-grid-section">
          <article className="invoice-info-card">
            <span className="eyebrow">Bill From</span>
            <strong>{invoice.settings.shop_name}</strong>
            <p>
              {invoice.settings.address_line}
              <br />
              {invoice.settings.city}
            </p>
            <p>
              {invoice.settings.phone_primary}
              {invoice.settings.phone_secondary ? ` / ${invoice.settings.phone_secondary}` : ""}
              <br />
              {invoice.settings.email || "owner@dreammobiles.in"}
            </p>
          </article>

          <article className="invoice-info-card">
            <span className="eyebrow">Bill To</span>
            <strong>{invoice.customer.name}</strong>
            <p>
              {invoice.customer.phone || "Phone not provided"}
              <br />
              {invoice.customer.city || "City not provided"}
            </p>
            <p>Thank you for choosing Dream Mobiles for your mobile purchase.</p>
          </article>

          <article className="invoice-info-card">
            <span className="eyebrow">Invoice Notes</span>
            <strong>Showroom record</strong>
            <p>{invoice.notes || "Device delivered in checked condition with billing-ready showroom documentation."}</p>
            <p>Generated on {formatDate(invoice.sold_at)}.</p>
          </article>
        </section>

        <section className="invoice-table-section">
          <div className="invoice-section-head">
            <div>
              <span className="eyebrow">Line Items</span>
              <h2>Mobile sale details</h2>
            </div>
          </div>

          <div className="invoice-table-wrap">
            <table className="invoice-table">
              <thead>
                <tr>
                  <th>Device</th>
                  <th>Details</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="invoice-item-cell">
                        <ProductImage src={item.image_url} alt={createInvoiceItemLabel(item)} className="invoice-item-thumb" />
                        <div>
                          <strong>{createInvoiceItemLabel(item)}</strong>
                          <span>{item.brand || item.model ? [item.brand, item.model].filter(Boolean).join(" ") : "Dream Mobiles stock"}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span>
                        {item.color || "-"} {item.condition_grade ? `• ${item.condition_grade}` : ""}
                      </span>
                      <span>
                        {item.imei ? `IMEI: ${item.imei}` : "IMEI not recorded"}
                        {item.warranty_days ? ` • ${item.warranty_days} day warranty` : ""}
                      </span>
                    </td>
                    <td>
                      <strong>{formatCurrency(item.unit_price)}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="invoice-summary-section">
          <div className="invoice-summary-card">
            <div>
              <span>Subtotal</span>
              <strong>{formatCurrency(invoice.subtotal)}</strong>
            </div>
            <div>
              <span>Grand total</span>
              <strong>{formatCurrency(invoice.total_amount)}</strong>
            </div>
          </div>
        </section>

        <footer className="invoice-footer-note">
          <div>
            <strong>{invoice.settings.shop_name}</strong>
            <span>
              {invoice.settings.address_line}, {invoice.settings.city}
            </span>
          </div>
          <div>
            <strong>Need help?</strong>
            <span>
              {invoice.settings.phone_primary}
              {invoice.settings.phone_secondary ? ` / ${invoice.settings.phone_secondary}` : ""}
            </span>
          </div>
          <p>This is a computer-generated invoice issued by Dream Mobiles.</p>
        </footer>
      </article>
    </div>
  );
}

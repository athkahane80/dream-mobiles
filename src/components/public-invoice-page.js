"use client";

import { useEffect, useMemo, useState } from "react";
import { Download } from "lucide-react";
import InvoiceSheet from "@/components/invoice-sheet";
import { fetchInvoiceByShareToken } from "@/lib/data-service";

export default function PublicInvoicePage({ token }) {
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    if (!token) {
      setError("Invoice token is missing from the URL.");
      setLoading(false);
      return () => {
        ignore = true;
      };
    }

    async function loadInvoice() {
      try {
        setLoading(true);
        const result = await fetchInvoiceByShareToken(token);

        if (!ignore) {
          setInvoice(result.invoice);
          setError("");
        }
      } catch (loadError) {
        if (!ignore) {
          setError(loadError.message || "Unable to load shared invoice.");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadInvoice();

    return () => {
      ignore = true;
    };
  }, [token]);

  const modeLabel = useMemo(() => (invoice ? `Shared invoice • ${invoice.invoice_no}` : "Shared invoice"), [invoice]);

  if (loading) {
    return <div className="invoice-status-shell">Loading your Dream Mobiles invoice...</div>;
  }

  if (error || !invoice) {
    return <div className="invoice-status-shell">{error || "Invoice not found."}</div>;
  }

  return (
    <InvoiceSheet
      invoice={invoice}
      backHref="/"
      backLabel="Back to Dream Mobiles"
      modeLabel={modeLabel}
      actions={
        <button className="button" onClick={() => window.print()}>
          <Download size={18} />
          Save as PDF
        </button>
      }
    />
  );
}

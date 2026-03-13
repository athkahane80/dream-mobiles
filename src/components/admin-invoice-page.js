"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Download, MessageCircle } from "lucide-react";
import InvoiceSheet from "@/components/invoice-sheet";
import { fetchInvoiceBySaleId, getAdminSession, subscribeToAdminSession } from "@/lib/data-service";
import { createInvoiceWhatsAppUrl } from "@/lib/invoice-utils";

export default function AdminInvoicePage({ saleId }) {
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [hasSession, setHasSession] = useState(false);

  useEffect(() => {
    let ignore = false;

    if (!saleId) {
      setError("Invoice id is missing from the URL.");
      setLoading(false);
      setHasSession(true);
      return () => {
        ignore = true;
      };
    }

    async function loadInvoice() {
      try {
        const result = await fetchInvoiceBySaleId(saleId);

        if (!ignore) {
          setInvoice(result.invoice);
          setError("");
        }
      } catch (loadError) {
        if (!ignore) {
          setError(loadError.message || "Unable to load invoice.");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    async function boot() {
      try {
        setLoading(true);
        const sessionResult = await getAdminSession();

        if (ignore) {
          return;
        }

        setHasSession(Boolean(sessionResult.session));

        if (!sessionResult.session) {
          setLoading(false);
          return;
        }

        await loadInvoice();
      } catch (loadError) {
        if (!ignore) {
          setError(loadError.message || "Unable to load invoice.");
          setLoading(false);
        }
      }
    }

    boot();

    const unsubscribe = subscribeToAdminSession((session) => {
      if (ignore) {
        return;
      }

      setHasSession(Boolean(session));

      if (session) {
        setLoading(true);
        loadInvoice();
      } else {
        setInvoice(null);
      }
    });

    return () => {
      ignore = true;
      unsubscribe();
    };
  }, [saleId]);

  const origin = useMemo(() => (typeof window !== "undefined" ? window.location.origin : ""), []);

  if (loading) {
    return <div className="invoice-status-shell">Loading invoice preview...</div>;
  }

  if (error) {
    return (
      <div className="invoice-status-shell">
        <div className="invoice-status-stack">
          <p>{error}</p>
          <Link href="/admin" className="button secondary">
            Back to admin
          </Link>
        </div>
      </div>
    );
  }

  if (!hasSession) {
    return (
      <div className="invoice-status-shell">
        <div className="invoice-status-stack">
          <p>Sign in to the Dream Mobiles admin panel to open invoice previews.</p>
          <Link href="/admin" className="button secondary">
            Go to admin login
          </Link>
        </div>
      </div>
    );
  }

  if (!invoice) {
    return <div className="invoice-status-shell">Invoice not found.</div>;
  }

  return (
    <InvoiceSheet
      invoice={invoice}
      backHref="/admin"
      backLabel="Back to admin"
      modeLabel="Admin invoice preview"
      actions={
        <>
          <button className="button secondary" onClick={() => window.print()}>
            <Download size={18} />
            Download / Print
          </button>
          <button
            className="button"
            onClick={() => window.open(createInvoiceWhatsAppUrl({ origin, invoice }), "_blank", "noopener,noreferrer")}
          >
            <MessageCircle size={18} />
            Share on WhatsApp
          </button>
        </>
      }
    />
  );
}

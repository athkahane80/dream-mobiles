"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Boxes,
  Clock3,
  IndianRupee,
  LayoutDashboard,
  MapPin,
  MessageCircle,
  PhoneCall,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Store,
  TrendingUp,
} from "lucide-react";
import {
  DEFAULT_SETTINGS,
  MANAGEMENT_MODULES,
  SERVICE_CARDS,
  SHOWCASE_NOTES,
  WORKFLOW_STEPS,
} from "@/lib/demo-data";
import ProductImage from "@/components/product-image";
import { fetchPublicSiteData, submitInquiry } from "@/lib/data-service";
import { digitsOnly, formatCurrency } from "@/lib/formatters";

const EMPTY_FORM = {
  inquiry_type: "buy_preowned",
  full_name: "",
  phone: "",
  preferred_device: "",
  budget: "",
  message: "",
};

export default function HomePage() {
  const [siteData, setSiteData] = useState({ settings: DEFAULT_SETTINGS, inventory: [] });
  const [mode, setMode] = useState("demo");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [filters, setFilters] = useState({ type: "all", search: "" });
  const [formState, setFormState] = useState(EMPTY_FORM);
  const [formStatus, setFormStatus] = useState({ type: "idle", message: "" });

  useEffect(() => {
    async function loadPublicData() {
      try {
        setLoading(true);
        const result = await fetchPublicSiteData();
        setSiteData({
          settings: { ...DEFAULT_SETTINGS, ...result.settings },
          inventory: result.inventory || [],
        });
        setMode(result.mode);
        setError("");
      } catch (loadError) {
        setError(loadError.message || "Unable to load live inventory right now.");
      } finally {
        setLoading(false);
      }
    }

    loadPublicData();
  }, []);

  const settings = { ...DEFAULT_SETTINGS, ...siteData.settings };
  const phonePrimary = digitsOnly(settings.phone_primary);
  const phoneSecondary = digitsOnly(settings.phone_secondary);
  const whatsappNumber = digitsOnly(settings.whatsapp_number || settings.phone_primary);

  const filteredInventory = useMemo(() => {
    const searchTerm = filters.search.trim().toLowerCase();

    return (siteData.inventory || []).filter((item) => {
      const typeMatches = filters.type === "all" ? true : item.device_type === filters.type;
      const searchMatches =
        !searchTerm ||
        [item.brand, item.model, item.storage, item.ram, item.condition_grade]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(searchTerm);

      return typeMatches && searchMatches;
    });
  }, [filters, siteData.inventory]);

  const featuredInventory = useMemo(() => {
    const featured = (siteData.inventory || []).filter((item) => item.featured);
    return (featured.length ? featured : siteData.inventory || []).slice(0, 3);
  }, [siteData.inventory]);

  const stats = useMemo(() => {
    const inventory = siteData.inventory || [];
    const secondHandCount = inventory.filter((item) => item.device_type === "second_hand").length;

    return [
      {
        label: "Live catalog",
        value: `${inventory.length}+`,
        icon: Store,
      },
      {
        label: "Pre-owned picks",
        value: `${secondHandCount}+`,
        icon: Smartphone,
      },
      {
        label: "Fast buyback offers",
        value: "Same day",
        icon: IndianRupee,
      },
      {
        label: "Management software",
        value: "Included",
        icon: LayoutDashboard,
      },
    ];
  }, [siteData.inventory]);

  async function handleSubmit(event) {
    event.preventDefault();

    try {
      setFormStatus({ type: "loading", message: "Sending your request..." });
      await submitInquiry(formState);
      setFormState(EMPTY_FORM);
      setFormStatus({
        type: "success",
        message: "Request sent. Dream Mobiles can now contact you by call or WhatsApp.",
      });
    } catch (submitError) {
      setFormStatus({
        type: "error",
        message: submitError.message || "Something went wrong while sending your request.",
      });
    }
  }

  function createWhatsAppUrl(text) {
    return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}`;
  }

  return (
    <div className="site-shell">
      <header className="topbar">
        <div className="brand-lockup">
          <div className="brand-mark">DM</div>
          <div>
            <p className="brand-title">Dream Mobiles</p>
            <p className="brand-subtitle">New mobiles, second-hand mobiles, and smart showroom records</p>
          </div>
        </div>

        <button className="menu-toggle" onClick={() => setMenuOpen((value) => !value)}>
          Menu
        </button>

        <nav className={`nav-links ${menuOpen ? "open" : ""}`}>
          <Link href="#catalog">Catalog</Link>
          <Link href="#software">Software</Link>
          <Link href="#sell">Sell Mobile</Link>
          <Link href="#contact">Contact</Link>
          <Link href="/admin" className="nav-button ghost">
            Admin
          </Link>
          <a className="nav-button" href={`tel:${phonePrimary}`}>
            Call Now
          </a>
        </nav>
      </header>

      <main>
        <section className="hero section section-tight">
          <div className="hero-copy">
            <span className="eyebrow">Dream Mobiles showroom + management software</span>
            <h1>
              Premium mobile shopping for new launches, trusted second-hand devices, and instant buyback deals.
            </h1>
            <p className="hero-text">{settings.tagline}</p>

            <div className="cta-row">
              <a className="button" href={`tel:${phonePrimary}`}>
                <PhoneCall size={18} />
                Call showroom
              </a>
              <a
                className="button secondary"
                href={createWhatsAppUrl("Hello Dream Mobiles, I want details about your available mobiles.")}
                target="_blank"
                rel="noreferrer"
              >
                <MessageCircle size={18} />
                WhatsApp inquiry
              </a>
            </div>

            <div className="hero-chips">
              <span className="chip">
                <MapPin size={14} />
                {settings.address_line}, {settings.city}
              </span>
              <span className="chip">
                <Clock3 size={14} />
                {settings.business_hours}
              </span>
              <span className="chip">
                <ShieldCheck size={14} />
                Buyback, catalog, billing, customer history
              </span>
            </div>

            <div className="hero-note-grid">
              {SHOWCASE_NOTES.map((note) => (
                <div className="hero-note" key={note}>
                  <BadgeCheck size={18} />
                  <span>{note}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="hero-visual">
            <div className="brand-poster-card">
              <Image
                src="/dream-mobiles-brand.jpeg"
                alt="Dream Mobiles brand poster"
                width={720}
                height={1280}
                className="brand-poster"
                priority
              />
              <div className="poster-glow" />
            </div>

            <div className="floating-panel">
              <div>
                <span className="eyebrow">Today at Dream Mobiles</span>
                <p className="floating-title">Public catalog outside, secure shop dashboard inside.</p>
              </div>
              <div className="floating-stats">
                <div>
                  <strong>{siteData.inventory.length || 0}</strong>
                  <span>available models</span>
                </div>
                <div>
                  <strong>{mode === "supabase" ? "Live" : "Demo"}</strong>
                  <span>data mode</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section stat-strip-wrap">
          <div className="stat-strip">
            {stats.map(({ label, value, icon: Icon }) => (
              <article className="stat-card" key={label}>
                <div className="stat-icon">
                  <Icon size={18} />
                </div>
                <div>
                  <strong>{value}</strong>
                  <span>{label}</span>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="section" id="services">
          <div className="section-heading">
            <span className="eyebrow">What Dream Mobiles handles</span>
            <h2>Built for the real mobile showroom flow.</h2>
            <p>
              Sell fresh stock, manage pre-owned phones, capture trade-ins, and keep admin records inside the same website.
            </p>
          </div>

          <div className="feature-grid">
            {SERVICE_CARDS.map((card) => (
              <article className="feature-card" key={card.title}>
                <span className="eyebrow">{card.eyebrow}</span>
                <h3>{card.title}</h3>
                <p>{card.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="section" id="catalog">
          <div className="section-heading split-heading">
            <div>
              <span className="eyebrow">Live catalog</span>
              <h2>Show new and second-hand mobiles with a clean showroom presentation.</h2>
            </div>
            <div className="section-actions">
              <a className="button tertiary" href={`tel:${phonePrimary}`}>
                Reserve by phone
              </a>
              <Link href="/admin" className="button secondary">
                Open admin
              </Link>
            </div>
          </div>

          <div className="toolbar-card">
            <div className="toolbar-toggle-group">
              {[
                { label: "All stock", value: "all" },
                { label: "New mobiles", value: "new" },
                { label: "Second hand", value: "second_hand" },
              ].map((option) => (
                <button
                  key={option.value}
                  className={`toolbar-toggle ${filters.type === option.value ? "active" : ""}`}
                  onClick={() => setFilters((current) => ({ ...current, type: option.value }))}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <label className="search-field">
              <Search size={16} />
              <input
                type="text"
                placeholder="Search brand, model, storage, condition"
                value={filters.search}
                onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))}
              />
            </label>
          </div>

          {error ? <p className="status-banner error">{error}</p> : null}
          {mode === "demo" ? (
            <p className="status-banner muted">
              Demo mode is active until Supabase keys are added. The layout is live, and admin changes are stored locally in this browser.
            </p>
          ) : null}

          <div className="inventory-grid">
            {(loading ? featuredInventory : filteredInventory).map((item) => (
              <article className="inventory-card" key={item.id}>
                <div className="inventory-image-frame">
                  <ProductImage
                    src={item.image_url || "/dream-mobiles-brand.jpeg"}
                    alt={`${item.brand} ${item.model}`}
                    className="inventory-image"
                  />
                  <span className={`inventory-badge ${item.device_type === "new" ? "new" : "preowned"}`}>
                    {item.device_type === "new" ? "New" : "Second hand"}
                  </span>
                </div>

                <div className="inventory-body">
                  <div className="inventory-topline">
                    <span>{item.brand}</span>
                    <span>{item.condition_grade}</span>
                  </div>
                  <h3>
                    {item.model} {item.storage ? `• ${item.storage}` : ""}
                  </h3>
                  <p>{item.notes || "Ready stock with showroom verification and customer support."}</p>

                  <div className="spec-pill-row">
                    {item.ram ? <span>{item.ram} RAM</span> : null}
                    {item.storage ? <span>{item.storage}</span> : null}
                    {item.warranty_days ? <span>{item.warranty_days} day warranty</span> : null}
                    {item.battery_health ? <span>{item.battery_health}% battery</span> : null}
                    {item.image_urls?.length > 1 ? <span>{item.image_urls.length} photos</span> : null}
                  </div>

                  <div className="inventory-footer">
                    <div>
                      <strong>{formatCurrency(item.sell_price)}</strong>
                      <span>Call for final availability</span>
                    </div>
                    <a
                      className="inline-link"
                      href={createWhatsAppUrl(
                        `Hello Dream Mobiles, I want details for ${item.brand} ${item.model} ${item.storage || ""}.`,
                      )}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Ask now
                      <ArrowRight size={16} />
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {!loading && filteredInventory.length === 0 ? (
            <p className="empty-copy">No phones match your current filter. Try another brand or choose a different stock type.</p>
          ) : null}
        </section>

        <section className="section" id="software">
          <div className="section-heading">
            <span className="eyebrow">Management software inside the website</span>
            <h2>Operate Dream Mobiles like a proper digital showroom.</h2>
            <p>
              The admin side is designed for daily counter work: stock entry, buyback records, customer details, sales billing, and catalog publishing.
            </p>
          </div>

          <div className="software-grid">
            <div className="software-panel large">
              <div className="module-grid">
                {MANAGEMENT_MODULES.map((module) => (
                  <article className="module-card" key={module.title}>
                    <Sparkles size={18} />
                    <h3>{module.title}</h3>
                    <p>{module.description}</p>
                  </article>
                ))}
              </div>
            </div>

            <div className="software-panel">
              <span className="eyebrow">Daily showroom workflow</span>
              <div className="workflow-list">
                {WORKFLOW_STEPS.map((step, index) => (
                  <article className="workflow-item" key={step.title}>
                    <strong>{String(index + 1).padStart(2, "0")}</strong>
                    <div>
                      <h3>{step.title}</h3>
                      <p>{step.text}</p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>

          <div className="proof-grid">
            <article className="proof-card">
              <Boxes size={20} />
              <h3>Inventory ready</h3>
              <p>Track IMEI, condition, battery health, pricing, and website visibility from one place.</p>
            </article>
            <article className="proof-card">
              <TrendingUp size={20} />
              <h3>Buy and sell flow</h3>
              <p>Purchase old phones from customers, restock them, and close the sale with invoice-ready records.</p>
            </article>
            <article className="proof-card">
              <ShieldCheck size={20} />
              <h3>Supabase backend</h3>
              <p>Auth, database, and public catalog rules are prepared for live deployment with Supabase.</p>
            </article>
          </div>
        </section>

        <section className="section inquiry-section" id="sell">
          <div className="inquiry-layout">
            <div className="inquiry-copy">
              <span className="eyebrow">Buyback and showroom inquiries</span>
              <h2>Want to buy, sell, or exchange a mobile?</h2>
              <p>
                Send your requirement now. Dream Mobiles can respond on call or WhatsApp with price confirmation and stock availability.
              </p>

              <div className="contact-stack">
                <a className="contact-card" href={`tel:${phonePrimary}`}>
                  <PhoneCall size={18} />
                  <div>
                    <strong>{settings.phone_primary}</strong>
                    <span>Primary showroom number</span>
                  </div>
                </a>
                <a className="contact-card" href={`tel:${phoneSecondary || phonePrimary}`}>
                  <Smartphone size={18} />
                  <div>
                    <strong>{settings.phone_secondary || settings.phone_primary}</strong>
                    <span>Alternate support number</span>
                  </div>
                </a>
                <a
                  className="contact-card"
                  href={createWhatsAppUrl("Hello Dream Mobiles, I want to sell or buy a mobile.")}
                  target="_blank"
                  rel="noreferrer"
                >
                  <MessageCircle size={18} />
                  <div>
                    <strong>WhatsApp Dream Mobiles</strong>
                    <span>Share model name, budget, or sell request instantly</span>
                  </div>
                </a>
              </div>
            </div>

            <form className="lead-form" onSubmit={handleSubmit}>
              <div className="form-grid two-column">
                <label>
                  <span>Request type</span>
                  <select
                    value={formState.inquiry_type}
                    onChange={(event) => setFormState((current) => ({ ...current, inquiry_type: event.target.value }))}
                  >
                    <option value="buy_new">Buy new mobile</option>
                    <option value="buy_preowned">Buy second-hand mobile</option>
                    <option value="sell_device">Sell my mobile</option>
                    <option value="general">General inquiry</option>
                  </select>
                </label>

                <label>
                  <span>Phone number</span>
                  <input
                    type="tel"
                    required
                    value={formState.phone}
                    onChange={(event) => setFormState((current) => ({ ...current, phone: event.target.value }))}
                    placeholder="Enter your mobile number"
                  />
                </label>

                <label>
                  <span>Your name</span>
                  <input
                    type="text"
                    required
                    value={formState.full_name}
                    onChange={(event) => setFormState((current) => ({ ...current, full_name: event.target.value }))}
                    placeholder="Enter your name"
                  />
                </label>

                <label>
                  <span>Budget or price expectation</span>
                  <input
                    type="text"
                    value={formState.budget}
                    onChange={(event) => setFormState((current) => ({ ...current, budget: event.target.value }))}
                    placeholder="Ex. 15000 or Sell around 18000"
                  />
                </label>
              </div>

              <label>
                <span>Preferred model or your current device</span>
                <input
                  type="text"
                  value={formState.preferred_device}
                  onChange={(event) => setFormState((current) => ({ ...current, preferred_device: event.target.value }))}
                  placeholder="Ex. iPhone 13 128GB / Redmi Note 12 6GB"
                />
              </label>

              <label>
                <span>Message</span>
                <textarea
                  rows="5"
                  value={formState.message}
                  onChange={(event) => setFormState((current) => ({ ...current, message: event.target.value }))}
                  placeholder="Mention color, storage, condition, or any exchange details."
                />
              </label>

              <button className="button" type="submit">
                <ArrowRight size={18} />
                Send request
              </button>

              {formStatus.message ? (
                <p className={`status-banner ${formStatus.type === "error" ? "error" : formStatus.type === "success" ? "success" : "muted"}`}>
                  {formStatus.message}
                </p>
              ) : null}
            </form>
          </div>
        </section>
      </main>

      <footer className="site-footer section" id="contact">
        <div>
          <span className="eyebrow">Visit Dream Mobiles</span>
          <h2>Storefront presence with showroom-ready backend.</h2>
          <p>{settings.announcement}</p>
        </div>

        <div className="footer-grid">
          <article className="footer-card">
            <MapPin size={18} />
            <div>
              <strong>Address</strong>
              <span>
                {settings.address_line}, {settings.city}
              </span>
            </div>
          </article>
          <article className="footer-card">
            <PhoneCall size={18} />
            <div>
              <strong>Call</strong>
              <span>
                {settings.phone_primary}
                {settings.phone_secondary ? ` / ${settings.phone_secondary}` : ""}
              </span>
            </div>
          </article>
          <article className="footer-card">
            <Clock3 size={18} />
            <div>
              <strong>Timing</strong>
              <span>{settings.business_hours}</span>
            </div>
          </article>
          <article className="footer-card">
            <LayoutDashboard size={18} />
            <div>
              <strong>Admin software</strong>
              <span>Inventory, buyback, billing, and customer records</span>
            </div>
          </article>
        </div>

        <div className="footer-actions">
          <a className="button secondary" href={settings.google_maps_url} target="_blank" rel="noreferrer">
            Open map
          </a>
          <a
            className="button"
            href={createWhatsAppUrl("Hello Dream Mobiles, I want more details about your mobile stock.")}
            target="_blank"
            rel="noreferrer"
          >
            Start WhatsApp chat
          </a>
        </div>
      </footer>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  BadgeCheck,
  Boxes,
  Clock3,
  IndianRupee,
  KeyRound,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  Mail,
  MessageCircle,
  PlusCircle,
  ReceiptText,
  RefreshCcw,
  Settings2,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Users,
  WalletCards,
} from "lucide-react";
import ProductImage from "@/components/product-image";
import { DEFAULT_SETTINGS, DEMO_CREDENTIALS } from "@/lib/demo-data";
import {
  fetchAdminSnapshot,
  getAdminSession,
  getBackendLabel,
  recordPurchase,
  recordSale,
  saveCustomer,
  saveInventoryItem,
  saveSettings,
  signInAdmin,
  signOutAdmin,
  subscribeToAdminSession,
  updateInventoryItem,
} from "@/lib/data-service";
import { formatCurrency, formatDate } from "@/lib/formatters";
import { getImageUrlsHint, normalizeImageUrls } from "@/lib/image-utils";
import { createInvoiceWhatsAppUrl } from "@/lib/invoice-utils";

const EMPTY_SNAPSHOT = {
  settings: DEFAULT_SETTINGS,
  customers: [],
  inventory: [],
  purchases: [],
  sales: [],
  sale_items: [],
  inquiries: [],
};

const DEFAULT_LOGIN = {
  email: DEMO_CREDENTIALS.email,
  password: DEMO_CREDENTIALS.password,
};

const DEFAULT_INVENTORY_FORM = {
  device_type: "new",
  brand: "",
  model: "",
  variant: "",
  ram: "",
  storage: "",
  color: "",
  imei: "",
  condition_grade: "Brand New",
  battery_health: "100",
  buy_price: "",
  sell_price: "",
  stock_status: "available",
  warranty_days: "365",
  is_published: true,
  featured: false,
  source: "supplier",
  image_urls: "",
  notes: "",
};

const DEFAULT_CUSTOMER_FORM = {
  full_name: "",
  phone: "",
  city: "",
  notes: "",
};

const DEFAULT_PURCHASE_FORM = {
  seller_name: "",
  seller_phone: "",
  seller_city: "",
  brand: "",
  model: "",
  variant: "",
  storage: "",
  color: "",
  imei: "",
  condition_grade: "A",
  battery_health: "90",
  buy_price: "",
  sell_price: "",
  warranty_days: "30",
  payment_mode: "cash",
  image_urls: "",
  notes: "",
  is_published: true,
};

const DEFAULT_SALE_FORM = {
  customer_id: "",
  buyer_name: "",
  buyer_phone: "",
  buyer_city: "",
  inventory_item_id: "",
  sale_price: "",
  payment_mode: "upi",
  notes: "",
};

function Field({ label, name, value, onChange, type = "text", required = false, placeholder = "", min, step, hint = "" }) {
  return (
    <label>
      <span>{label}</span>
      <input
        name={name}
        type={type}
        required={required}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        min={min}
        step={step}
      />
      {hint ? <small className="field-hint">{hint}</small> : null}
    </label>
  );
}

function SelectField({ label, name, value, onChange, options, required = false }) {
  return (
    <label>
      <span>{label}</span>
      <select name={name} value={value} onChange={onChange} required={required}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function TextareaField({ label, name, value, onChange, rows = 4, placeholder = "", hint = "" }) {
  return (
    <label>
      <span>{label}</span>
      <textarea name={name} value={value} onChange={onChange} rows={rows} placeholder={placeholder} />
      {hint ? <small className="field-hint">{hint}</small> : null}
    </label>
  );
}

function MetricCard({ label, value, hint, icon: Icon }) {
  return (
    <article className="admin-stat-card">
      <div className="admin-stat-icon">
        <Icon size={18} />
      </div>
      <div>
        <strong>{value}</strong>
        <span>{label}</span>
        <small>{hint}</small>
      </div>
    </article>
  );
}

function ImagePreviewCard({ title, imageUrls }) {
  const previewUrls = normalizeImageUrls(imageUrls);

  return (
    <div className="image-preview-card span-full">
      <div className="image-preview-copy">
        <strong>{title}</strong>
        <p>
          {previewUrls.length
            ? `${previewUrls.length} image${previewUrls.length === 1 ? "" : "s"} ready. The first image becomes the cover image.`
            : "Paste one image link per line. If an image cannot load, the Dream Mobiles poster will be used as a fallback."}
        </p>
      </div>

      <div className="image-preview-grid">
        {(previewUrls.length ? previewUrls : [""]).slice(0, 4).map((imageUrl, index) => (
          <ProductImage
            key={`${title}-${index}-${imageUrl || "fallback"}`}
            src={imageUrl}
            alt={`${title} ${index + 1}`}
            className="image-preview"
          />
        ))}
        {previewUrls.length > 4 ? <div className="image-preview-more">+{previewUrls.length - 4} more</div> : null}
      </div>
    </div>
  );
}

function AuthField({ label, name, value, onChange, type = "text", placeholder, icon: Icon }) {
  return (
    <label className="auth-field">
      <span>{label}</span>
      <div className="auth-input-shell">
        <Icon size={18} />
        <input name={name} type={type} value={value} onChange={onChange} placeholder={placeholder} required />
      </div>
    </label>
  );
}

export default function AdminConsole() {
  const [mode, setMode] = useState(getBackendLabel());
  const [session, setSession] = useState(null);
  const [snapshot, setSnapshot] = useState(EMPTY_SNAPSHOT);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const [authError, setAuthError] = useState("");
  const [notice, setNotice] = useState(null);
  const [loginForm, setLoginForm] = useState(DEFAULT_LOGIN);
  const [inventoryForm, setInventoryForm] = useState(DEFAULT_INVENTORY_FORM);
  const [customerForm, setCustomerForm] = useState(DEFAULT_CUSTOMER_FORM);
  const [purchaseForm, setPurchaseForm] = useState(DEFAULT_PURCHASE_FORM);
  const [saleForm, setSaleForm] = useState(DEFAULT_SALE_FORM);
  const [settingsForm, setSettingsForm] = useState(DEFAULT_SETTINGS);

  async function loadSnapshot() {
    try {
      setLoading(true);
      const result = await fetchAdminSnapshot();
      setMode(result.mode);
      setSnapshot(result.data);
      setSettingsForm({ ...DEFAULT_SETTINGS, ...result.data.settings });
      setAuthError("");
    } catch (loadError) {
      setAuthError(loadError.message || "Unable to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let ignore = false;

    async function boot() {
      try {
        const result = await getAdminSession();

        if (ignore) {
          return;
        }

        setMode(result.mode);
        setSession(result.session);

        if (result.session) {
          await loadSnapshot();
        } else {
          setLoading(false);
        }
      } catch (error) {
        if (!ignore) {
          setAuthError(error.message || "Unable to initialize admin session.");
          setLoading(false);
        }
      }
    }

    boot();

    const unsubscribe = subscribeToAdminSession(async (nextSession) => {
      if (ignore) {
        return;
      }

      setSession(nextSession);

      if (nextSession) {
        await loadSnapshot();
      } else {
        setSnapshot(EMPTY_SNAPSHOT);
        setLoading(false);
      }
    });

    return () => {
      ignore = true;
      unsubscribe();
    };
  }, []);

  const availableInventory = useMemo(
    () => snapshot.inventory.filter((item) => item.stock_status !== "sold"),
    [snapshot.inventory],
  );

  const publishedInventory = useMemo(
    () => snapshot.inventory.filter((item) => item.is_published && item.stock_status === "available"),
    [snapshot.inventory],
  );

  const origin = useMemo(() => (typeof window !== "undefined" ? window.location.origin : ""), []);

  const overviewMetrics = useMemo(() => {
    const stockValue = snapshot.inventory
      .filter((item) => item.stock_status === "available")
      .reduce((total, item) => total + Number(item.sell_price || 0), 0);
    const buybackSpend = snapshot.purchases.reduce((total, item) => total + Number(item.buy_price || 0), 0);
    const totalSales = snapshot.sales.reduce((total, item) => total + Number(item.subtotal || 0), 0);

    return [
      {
        label: "Available stock",
        value: snapshot.inventory.filter((item) => item.stock_status === "available").length,
        hint: "Units ready for counter sale",
        icon: Boxes,
      },
      {
        label: "Stock value",
        value: formatCurrency(stockValue),
        hint: "Based on current sell price",
        icon: IndianRupee,
      },
      {
        label: "Sales recorded",
        value: formatCurrency(totalSales),
        hint: "All registered sales entries",
        icon: WalletCards,
      },
      {
        label: "Buyback spend",
        value: formatCurrency(buybackSpend),
        hint: "Amount spent on second-hand purchases",
        icon: Smartphone,
      },
      {
        label: "Customers",
        value: snapshot.customers.length,
        hint: "Buyer and seller records",
        icon: Users,
      },
      {
        label: "Public catalog",
        value: publishedInventory.length,
        hint: "Phones visible on the website",
        icon: ShoppingBag,
      },
    ];
  }, [publishedInventory.length, snapshot.customers.length, snapshot.inventory, snapshot.purchases, snapshot.sales]);

  const recentPurchases = useMemo(
    () => snapshot.purchases.slice(0, 5),
    [snapshot.purchases],
  );

  const salesWithDetails = useMemo(() => {
    return snapshot.sales.map((sale) => {
      const saleItem = snapshot.sale_items.find((item) => item.sale_id === sale.id);
      const inventoryItem = snapshot.inventory.find((item) => item.id === saleItem?.inventory_item_id);
      const customer = snapshot.customers.find((item) => item.id === sale.customer_id);

      return {
        ...sale,
        inventoryLabel:
          saleItem?.device_snapshot || (inventoryItem ? `${inventoryItem.brand} ${inventoryItem.model}` : "Device linked"),
        customerLabel: sale.customer_name || customer?.full_name || "Walk-in customer",
        customerPhone: sale.customer_phone || customer?.phone || "",
      };
    });
  }, [snapshot.customers, snapshot.inventory, snapshot.sale_items, snapshot.sales]);

  const recentSales = useMemo(() => salesWithDetails.slice(0, 5), [salesWithDetails]);

  const navItems = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "inventory", label: "Inventory", icon: Boxes },
    { id: "customers", label: "Customers", icon: Users },
    { id: "purchases", label: "Buyback", icon: Smartphone },
    { id: "sales", label: "Sales", icon: ReceiptText },
    { id: "settings", label: "Settings", icon: Settings2 },
  ];

  function handleInventoryFormChange(event) {
    const { name, value, type, checked } = event.target;
    setInventoryForm((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
  }

  function handleCustomerFormChange(event) {
    const { name, value } = event.target;
    setCustomerForm((current) => ({ ...current, [name]: value }));
  }

  function handlePurchaseFormChange(event) {
    const { name, value, type, checked } = event.target;
    setPurchaseForm((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
  }

  function handleSaleFormChange(event) {
    const { name, value } = event.target;

    if (name === "inventory_item_id") {
      const matched = availableInventory.find((item) => item.id === value);
      setSaleForm((current) => ({
        ...current,
        inventory_item_id: value,
        sale_price: matched ? String(matched.sell_price) : current.sale_price,
      }));
      return;
    }

    setSaleForm((current) => ({ ...current, [name]: value }));
  }

  function handleSettingsFormChange(event) {
    const { name, value } = event.target;
    setSettingsForm((current) => ({ ...current, [name]: value }));
  }

  function handleWhatsAppShare(sale) {
    const shareUrl = createInvoiceWhatsAppUrl({
      origin,
      invoice: {
        ...sale,
        total_amount: sale.subtotal,
        customer: {
          name: sale.customerLabel,
          phone: sale.customerPhone,
        },
        settings: snapshot.settings,
      },
      phoneNumber: sale.customerPhone,
    });

    window.open(shareUrl, "_blank", "noopener,noreferrer");
  }

  async function runAction(action, successMessage, afterSuccess) {
    try {
      setNotice(null);
      await action();
      await loadSnapshot();
      setNotice({ type: "success", text: successMessage });

      if (afterSuccess) {
        afterSuccess();
      }
    } catch (error) {
      setNotice({ type: "error", text: error.message || "Something went wrong." });
    }
  }

  async function handleLogin(event) {
    event.preventDefault();

    try {
      setAuthError("");
      const result = await signInAdmin(loginForm);
      setMode(result.mode);
      setSession(result.session);
      await loadSnapshot();
    } catch (error) {
      setAuthError(error.message || "Unable to sign in.");
    }
  }

  async function handleLogout() {
    try {
      await signOutAdmin();
      setSession(null);
      setSnapshot(EMPTY_SNAPSHOT);
      setNotice({ type: "success", text: "Signed out successfully." });
    } catch (error) {
      setNotice({ type: "error", text: error.message || "Unable to sign out." });
    }
  }

  if (!session) {
    return (
      <div className="admin-auth-page">
        <div className="admin-auth-card">
          <div className="admin-auth-copy">
            <span className="eyebrow">Dream Mobiles admin</span>
            <h1>Manage stock, buyback entries, customers, and billing from one place.</h1>
            <p>
              This dashboard is prepared for Supabase auth and database records. Until live keys are connected, it runs in demo mode locally.
            </p>

            <div className="admin-auth-points">
              <div>
                <BadgeCheck size={18} />
                <span>Inventory and public catalog sync</span>
              </div>
              <div>
                <ShieldCheck size={18} />
                <span>Supabase auth and RLS-ready schema</span>
              </div>
              <div>
                <WalletCards size={18} />
                <span>Buyback records and invoice-ready sales</span>
              </div>
            </div>
          </div>

          <form className="admin-login-panel" onSubmit={handleLogin}>
            <div className="admin-panel-head">
              <div className="admin-panel-orb">
                <LockKeyhole size={20} />
              </div>
              <div className="admin-panel-head-copy">
                <div className="admin-live-pill">{mode === "supabase" ? "Supabase live mode" : "Demo mode"}</div>
                <strong>Secure admin sign in</strong>
                <span>Access inventory, invoices, WhatsApp-ready billing, and showroom records.</span>
              </div>
            </div>

            <div className="admin-login-badges">
              <span className="admin-login-badge">Encrypted session</span>
              <span className="admin-login-badge">Owner and staff access</span>
              <span className="admin-login-badge">Invoice control</span>
            </div>

            <AuthField
              label="Email"
              name="email"
              placeholder="owner@dreammobiles.in"
              type="email"
              value={loginForm.email}
              onChange={(event) => setLoginForm((current) => ({ ...current, email: event.target.value }))}
              icon={Mail}
            />
            <AuthField
              label="Password"
              name="password"
              placeholder="Enter your password"
              type="password"
              value={loginForm.password}
              onChange={(event) => setLoginForm((current) => ({ ...current, password: event.target.value }))}
              icon={KeyRound}
            />

            <button className="button admin-login-submit" type="submit">
              <LockKeyhole size={18} />
              Open dashboard
            </button>

            {mode === "demo" ? (
              <p className="status-banner muted admin-login-demo">
                Demo login: {DEMO_CREDENTIALS.email} / {DEMO_CREDENTIALS.password}
              </p>
            ) : null}
            {authError ? <p className="status-banner error">{authError}</p> : null}

            <div className="admin-login-footer">
              <p className="admin-login-note">Use your authorized Supabase account to manage Dream Mobiles safely.</p>
              <Link href="/" className="inline-link">
                Back to website
              </Link>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <aside className="admin-sidebar">
        <div>
          <span className="eyebrow">Dream Mobiles</span>
          <h1>Shop control room</h1>
          <p>{mode === "supabase" ? "Live Supabase data" : "Demo data stored in browser"}</p>
        </div>

        <div className="admin-profile-card">
          <div>
            <strong>{session.user?.email || "Dream Mobiles admin"}</strong>
            <span>{mode === "supabase" ? "Authenticated session" : "Demo owner access"}</span>
          </div>
        </div>

        <nav className="admin-nav">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={`admin-nav-item ${activeTab === id ? "active" : ""}`}
              onClick={() => setActiveTab(id)}
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
        </nav>

        <div className="admin-sidebar-actions">
          <button className="button secondary full-width" onClick={loadSnapshot}>
            <RefreshCcw size={18} />
            Refresh data
          </button>
          <button className="button tertiary full-width" onClick={handleLogout}>
            <LogOut size={18} />
            Sign out
          </button>
          <Link href="/" className="inline-link">
            View public website
          </Link>
        </div>
      </aside>

      <main className="admin-main">
        <div className="admin-main-head">
          <div>
            <span className="eyebrow">Dashboard</span>
            <h2>{snapshot.settings.shop_name}</h2>
            <p>
              Inventory, sales, customers, and website publishing for Dream Mobiles in one panel.
            </p>
          </div>
          <div className="mode-badge">{mode === "supabase" ? "Supabase connected" : "Demo mode active"}</div>
        </div>

        {notice ? <p className={`status-banner ${notice.type === "error" ? "error" : "success"}`}>{notice.text}</p> : null}
        {authError ? <p className="status-banner error">{authError}</p> : null}
        {loading ? <p className="status-banner muted">Loading dashboard data...</p> : null}

        {activeTab === "overview" ? (
          <section className="admin-section-stack">
            <div className="admin-stat-grid">
              {overviewMetrics.map((metric) => (
                <MetricCard key={metric.label} {...metric} />
              ))}
            </div>

            <div className="admin-grid two-up">
              <article className="panel-card">
                <div className="panel-card-head">
                  <h3>Recent buyback entries</h3>
                  <span>{snapshot.purchases.length} total</span>
                </div>
                <div className="mini-list">
                  {recentPurchases.length ? (
                    recentPurchases.map((purchase) => (
                      <div className="mini-list-item" key={purchase.id}>
                        <div>
                          <strong>{purchase.device_snapshot}</strong>
                          <span>{formatDate(purchase.purchased_at)}</span>
                        </div>
                        <strong>{formatCurrency(purchase.buy_price)}</strong>
                      </div>
                    ))
                  ) : (
                    <p className="empty-copy">No purchase entries yet.</p>
                  )}
                </div>
              </article>

              <article className="panel-card">
                <div className="panel-card-head">
                  <h3>Recent sales</h3>
                  <span>{snapshot.sales.length} total</span>
                </div>
                <div className="mini-list">
                  {recentSales.length ? (
                    recentSales.map((sale) => (
                      <div className="mini-list-item" key={sale.id}>
                        <div>
                          <strong>{sale.inventoryLabel}</strong>
                          <span>
                            {sale.customerLabel} • {sale.invoice_no}
                          </span>
                        </div>
                        <strong>{formatCurrency(sale.subtotal)}</strong>
                      </div>
                    ))
                  ) : (
                    <p className="empty-copy">No sales recorded yet.</p>
                  )}
                </div>
              </article>
            </div>

            <div className="admin-grid two-up">
              <article className="panel-card">
                <div className="panel-card-head">
                  <h3>New website inquiries</h3>
                  <span>{snapshot.inquiries.length} received</span>
                </div>
                <div className="mini-list">
                  {snapshot.inquiries.length ? (
                    snapshot.inquiries.slice(0, 5).map((inquiry) => (
                      <div className="mini-list-item" key={inquiry.id}>
                        <div>
                          <strong>{inquiry.full_name}</strong>
                          <span>
                            {inquiry.inquiry_type} • {inquiry.phone}
                          </span>
                        </div>
                        <strong>{formatDate(inquiry.created_at)}</strong>
                      </div>
                    ))
                  ) : (
                    <p className="empty-copy">No customer inquiries yet.</p>
                  )}
                </div>
              </article>

              <article className="panel-card">
                <div className="panel-card-head">
                  <h3>Public website sync</h3>
                  <span>{publishedInventory.length} live</span>
                </div>
                <div className="mini-list compact">
                  {publishedInventory.length ? (
                    publishedInventory.slice(0, 5).map((item) => (
                      <div className="mini-list-item" key={item.id}>
                        <div>
                          <strong>
                            {item.brand} {item.model}
                          </strong>
                          <span>{item.device_type === "new" ? "New mobile" : "Second hand"}</span>
                        </div>
                        <strong>{formatCurrency(item.sell_price)}</strong>
                      </div>
                    ))
                  ) : (
                    <p className="empty-copy">Publish inventory items to show them on the public catalog.</p>
                  )}
                </div>
              </article>
            </div>
          </section>
        ) : null}

        {activeTab === "inventory" ? (
          <section className="admin-section-stack">
            <article className="panel-card">
              <div className="panel-card-head">
                <h3>Add inventory</h3>
                <span>New or manual stock entry</span>
              </div>

              <form
                className="admin-form-grid"
                onSubmit={(event) => {
                  event.preventDefault();
                  runAction(
                    () => saveInventoryItem(inventoryForm),
                    "Inventory item saved.",
                    () => setInventoryForm(DEFAULT_INVENTORY_FORM),
                  );
                }}
              >
                <SelectField
                  label="Device type"
                  name="device_type"
                  value={inventoryForm.device_type}
                  onChange={handleInventoryFormChange}
                  options={[
                    { label: "New mobile", value: "new" },
                    { label: "Second hand", value: "second_hand" },
                  ]}
                />
                <Field label="Brand" name="brand" value={inventoryForm.brand} onChange={handleInventoryFormChange} required />
                <Field label="Model" name="model" value={inventoryForm.model} onChange={handleInventoryFormChange} required />
                <Field label="Variant" name="variant" value={inventoryForm.variant} onChange={handleInventoryFormChange} />
                <Field label="RAM" name="ram" value={inventoryForm.ram} onChange={handleInventoryFormChange} />
                <Field label="Storage" name="storage" value={inventoryForm.storage} onChange={handleInventoryFormChange} />
                <Field label="Color" name="color" value={inventoryForm.color} onChange={handleInventoryFormChange} />
                <Field label="IMEI" name="imei" value={inventoryForm.imei} onChange={handleInventoryFormChange} />
                <Field label="Condition" name="condition_grade" value={inventoryForm.condition_grade} onChange={handleInventoryFormChange} />
                <Field
                  label="Battery health"
                  name="battery_health"
                  type="number"
                  value={inventoryForm.battery_health}
                  onChange={handleInventoryFormChange}
                  min="0"
                  step="1"
                />
                <Field
                  label="Buy price"
                  name="buy_price"
                  type="number"
                  value={inventoryForm.buy_price}
                  onChange={handleInventoryFormChange}
                  min="0"
                  step="0.01"
                />
                <Field
                  label="Sell price"
                  name="sell_price"
                  type="number"
                  value={inventoryForm.sell_price}
                  onChange={handleInventoryFormChange}
                  min="0"
                  step="0.01"
                  required
                />
                <Field
                  label="Warranty days"
                  name="warranty_days"
                  type="number"
                  value={inventoryForm.warranty_days}
                  onChange={handleInventoryFormChange}
                  min="0"
                  step="1"
                />
                <SelectField
                  label="Source"
                  name="source"
                  value={inventoryForm.source}
                  onChange={handleInventoryFormChange}
                  options={[
                    { label: "Supplier", value: "supplier" },
                    { label: "Buyback", value: "buyback" },
                    { label: "Walk-in", value: "walk_in" },
                    { label: "Other", value: "other" },
                  ]}
                />
                <TextareaField
                  label="Image URLs"
                  name="image_urls"
                  value={inventoryForm.image_urls}
                  onChange={handleInventoryFormChange}
                  rows={4}
                  placeholder={"https://.../front.jpg\nhttps://.../back.jpg\nhttps://.../side.jpg"}
                  hint={getImageUrlsHint(inventoryForm.image_urls)}
                />
                <div className="checkbox-row span-full">
                  <label className="checkbox-item">
                    <input
                      type="checkbox"
                      name="is_published"
                      checked={inventoryForm.is_published}
                      onChange={handleInventoryFormChange}
                    />
                    <span>Show on public website</span>
                  </label>
                  <label className="checkbox-item">
                    <input
                      type="checkbox"
                      name="featured"
                      checked={inventoryForm.featured}
                      onChange={handleInventoryFormChange}
                    />
                    <span>Mark as featured item</span>
                  </label>
                </div>
                <ImagePreviewCard title="Inventory image preview" imageUrls={inventoryForm.image_urls} />
                <TextareaField
                  label="Notes"
                  name="notes"
                  value={inventoryForm.notes}
                  onChange={handleInventoryFormChange}
                  rows={4}
                  placeholder="Accessories, condition details, warranty notes"
                />

                <button className="button" type="submit">
                  <PlusCircle size={18} />
                  Save inventory item
                </button>
              </form>
            </article>

            <article className="panel-card">
              <div className="panel-card-head">
                <h3>Current stock</h3>
                <span>{snapshot.inventory.length} total items</span>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Device</th>
                      <th>Type</th>
                      <th>Status</th>
                      <th>Sell price</th>
                      <th>Website</th>
                      <th>Quick actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {snapshot.inventory.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div className="table-device-cell">
                            <ProductImage
                              src={item.image_url}
                              alt={`${item.brand} ${item.model}`}
                              className="table-thumb"
                            />
                            <div>
                              <strong>
                                {item.brand} {item.model}
                              </strong>
                              <span>
                                {item.storage || item.variant || item.imei || "No extra detail"}
                                {item.image_urls?.length ? ` • ${item.image_urls.length} photo${item.image_urls.length === 1 ? "" : "s"}` : ""}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td>{item.device_type === "new" ? "New" : "Second hand"}</td>
                        <td>{item.stock_status}</td>
                        <td>{formatCurrency(item.sell_price)}</td>
                        <td>{item.is_published ? "Live" : "Hidden"}</td>
                        <td>
                          <div className="table-actions">
                            <button
                              onClick={() =>
                                runAction(
                                  () => updateInventoryItem(item.id, { is_published: !item.is_published }),
                                  item.is_published ? "Item hidden from website." : "Item published on website.",
                                )
                              }
                            >
                              {item.is_published ? "Hide" : "Publish"}
                            </button>
                            {item.stock_status !== "sold" ? (
                              <button
                                onClick={() =>
                                  runAction(
                                    () =>
                                      updateInventoryItem(item.id, {
                                        stock_status: item.stock_status === "available" ? "reserved" : "available",
                                      }),
                                    item.stock_status === "available"
                                      ? "Item moved to reserved."
                                      : "Item moved to available.",
                                  )
                                }
                              >
                                {item.stock_status === "available" ? "Reserve" : "Make available"}
                              </button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>
          </section>
        ) : null}

        {activeTab === "customers" ? (
          <section className="admin-section-stack">
            <article className="panel-card">
              <div className="panel-card-head">
                <h3>Add customer</h3>
                <span>Buyer or seller record</span>
              </div>

              <form
                className="admin-form-grid compact"
                onSubmit={(event) => {
                  event.preventDefault();
                  runAction(
                    () => saveCustomer(customerForm),
                    "Customer record saved.",
                    () => setCustomerForm(DEFAULT_CUSTOMER_FORM),
                  );
                }}
              >
                <Field label="Full name" name="full_name" value={customerForm.full_name} onChange={handleCustomerFormChange} required />
                <Field label="Phone" name="phone" value={customerForm.phone} onChange={handleCustomerFormChange} />
                <Field label="City" name="city" value={customerForm.city} onChange={handleCustomerFormChange} />
                <TextareaField
                  label="Notes"
                  name="notes"
                  value={customerForm.notes}
                  onChange={handleCustomerFormChange}
                  rows={3}
                  placeholder="Follow-up note, budget, or trade-in detail"
                />
                <button className="button" type="submit">
                  <PlusCircle size={18} />
                  Save customer
                </button>
              </form>
            </article>

            <article className="panel-card">
              <div className="panel-card-head">
                <h3>Customer records</h3>
                <span>{snapshot.customers.length} contacts</span>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Phone</th>
                      <th>City</th>
                      <th>Notes</th>
                      <th>Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {snapshot.customers.map((customer) => (
                      <tr key={customer.id}>
                        <td>{customer.full_name}</td>
                        <td>{customer.phone || "-"}</td>
                        <td>{customer.city || "-"}</td>
                        <td>{customer.notes || "-"}</td>
                        <td>{formatDate(customer.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>
          </section>
        ) : null}

        {activeTab === "purchases" ? (
          <section className="admin-section-stack">
            <article className="panel-card">
              <div className="panel-card-head">
                <h3>Record second-hand purchase</h3>
                <span>This creates both purchase entry and inventory stock</span>
              </div>

              <form
                className="admin-form-grid"
                onSubmit={(event) => {
                  event.preventDefault();
                  runAction(
                    () => recordPurchase(purchaseForm),
                    "Buyback entry saved and added to stock.",
                    () => setPurchaseForm(DEFAULT_PURCHASE_FORM),
                  );
                }}
              >
                <Field label="Seller name" name="seller_name" value={purchaseForm.seller_name} onChange={handlePurchaseFormChange} />
                <Field label="Seller phone" name="seller_phone" value={purchaseForm.seller_phone} onChange={handlePurchaseFormChange} />
                <Field label="Seller city" name="seller_city" value={purchaseForm.seller_city} onChange={handlePurchaseFormChange} />
                <Field label="Brand" name="brand" value={purchaseForm.brand} onChange={handlePurchaseFormChange} required />
                <Field label="Model" name="model" value={purchaseForm.model} onChange={handlePurchaseFormChange} required />
                <Field label="Variant" name="variant" value={purchaseForm.variant} onChange={handlePurchaseFormChange} />
                <Field label="Storage" name="storage" value={purchaseForm.storage} onChange={handlePurchaseFormChange} />
                <Field label="Color" name="color" value={purchaseForm.color} onChange={handlePurchaseFormChange} />
                <Field label="IMEI" name="imei" value={purchaseForm.imei} onChange={handlePurchaseFormChange} />
                <Field label="Condition" name="condition_grade" value={purchaseForm.condition_grade} onChange={handlePurchaseFormChange} />
                <Field
                  label="Battery health"
                  name="battery_health"
                  type="number"
                  value={purchaseForm.battery_health}
                  onChange={handlePurchaseFormChange}
                  min="0"
                  step="1"
                />
                <Field
                  label="Buy price"
                  name="buy_price"
                  type="number"
                  value={purchaseForm.buy_price}
                  onChange={handlePurchaseFormChange}
                  min="0"
                  step="0.01"
                  required
                />
                <Field
                  label="Planned sell price"
                  name="sell_price"
                  type="number"
                  value={purchaseForm.sell_price}
                  onChange={handlePurchaseFormChange}
                  min="0"
                  step="0.01"
                  required
                />
                <Field
                  label="Warranty days"
                  name="warranty_days"
                  type="number"
                  value={purchaseForm.warranty_days}
                  onChange={handlePurchaseFormChange}
                  min="0"
                  step="1"
                />
                <SelectField
                  label="Payment mode"
                  name="payment_mode"
                  value={purchaseForm.payment_mode}
                  onChange={handlePurchaseFormChange}
                  options={[
                    { label: "Cash", value: "cash" },
                    { label: "UPI", value: "upi" },
                    { label: "Card", value: "card" },
                    { label: "Bank transfer", value: "bank_transfer" },
                  ]}
                />
                <TextareaField
                  label="Image URLs"
                  name="image_urls"
                  value={purchaseForm.image_urls}
                  onChange={handlePurchaseFormChange}
                  rows={4}
                  placeholder={"https://.../front.jpg\nhttps://.../back.jpg\nhttps://.../about.jpg"}
                  hint={getImageUrlsHint(purchaseForm.image_urls)}
                />
                <div className="checkbox-row span-full">
                  <label className="checkbox-item">
                    <input
                      type="checkbox"
                      name="is_published"
                      checked={purchaseForm.is_published}
                      onChange={handlePurchaseFormChange}
                    />
                    <span>Show on public website after entry</span>
                  </label>
                </div>
                <ImagePreviewCard title="Buyback image preview" imageUrls={purchaseForm.image_urls} />
                <TextareaField
                  label="Notes"
                  name="notes"
                  value={purchaseForm.notes}
                  onChange={handlePurchaseFormChange}
                  rows={4}
                />

                <button className="button" type="submit">
                  <PlusCircle size={18} />
                  Save buyback entry
                </button>
              </form>
            </article>

            <article className="panel-card">
              <div className="panel-card-head">
                <h3>Buyback history</h3>
                <span>{snapshot.purchases.length} entries</span>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Device</th>
                      <th>Buy price</th>
                      <th>Payment</th>
                      <th>IMEI</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {snapshot.purchases.map((purchase) => (
                      <tr key={purchase.id}>
                        <td>{purchase.device_snapshot}</td>
                        <td>{formatCurrency(purchase.buy_price)}</td>
                        <td>{purchase.payment_mode}</td>
                        <td>{purchase.imei || "-"}</td>
                        <td>{formatDate(purchase.purchased_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>
          </section>
        ) : null}

        {activeTab === "sales" ? (
          <section className="admin-section-stack">
            <article className="panel-card">
              <div className="panel-card-head">
                <h3>Record sale</h3>
                <span>Marks inventory item as sold and hides it from website</span>
              </div>

              <form
                className="admin-form-grid compact"
                onSubmit={(event) => {
                  event.preventDefault();
                  runAction(
                    () => recordSale(saleForm),
                    "Sale recorded and stock updated.",
                    () => setSaleForm(DEFAULT_SALE_FORM),
                  );
                }}
              >
                <SelectField
                  label="Inventory item"
                  name="inventory_item_id"
                  value={saleForm.inventory_item_id}
                  onChange={handleSaleFormChange}
                  required
                  options={[
                    { label: "Select available stock", value: "" },
                    ...availableInventory.map((item) => ({
                      label: `${item.brand} ${item.model} • ${formatCurrency(item.sell_price)}`,
                      value: item.id,
                    })),
                  ]}
                />
                <SelectField
                  label="Existing customer"
                  name="customer_id"
                  value={saleForm.customer_id}
                  onChange={handleSaleFormChange}
                  options={[
                    { label: "Walk-in or new customer", value: "" },
                    ...snapshot.customers.map((customer) => ({
                      label: `${customer.full_name}${customer.phone ? ` • ${customer.phone}` : ""}`,
                      value: customer.id,
                    })),
                  ]}
                />
                <Field label="Buyer name" name="buyer_name" value={saleForm.buyer_name} onChange={handleSaleFormChange} />
                <Field label="Buyer phone" name="buyer_phone" value={saleForm.buyer_phone} onChange={handleSaleFormChange} />
                <Field label="Buyer city" name="buyer_city" value={saleForm.buyer_city} onChange={handleSaleFormChange} />
                <Field
                  label="Sale price"
                  name="sale_price"
                  type="number"
                  value={saleForm.sale_price}
                  onChange={handleSaleFormChange}
                  min="0"
                  step="0.01"
                  required
                />
                <SelectField
                  label="Payment mode"
                  name="payment_mode"
                  value={saleForm.payment_mode}
                  onChange={handleSaleFormChange}
                  options={[
                    { label: "UPI", value: "upi" },
                    { label: "Cash", value: "cash" },
                    { label: "Card", value: "card" },
                    { label: "Bank transfer", value: "bank_transfer" },
                  ]}
                />
                <TextareaField label="Notes" name="notes" value={saleForm.notes} onChange={handleSaleFormChange} rows={4} />

                <button className="button" type="submit" disabled={!availableInventory.length}>
                  <PlusCircle size={18} />
                  Save sale entry
                </button>
              </form>
            </article>

            <article className="panel-card">
              <div className="panel-card-head">
                <h3>Sales history</h3>
                <span>{snapshot.sales.length} invoices</span>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Invoice</th>
                      <th>Customer</th>
                      <th>Device</th>
                      <th>Amount</th>
                      <th>Date</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {salesWithDetails.length ? (
                      salesWithDetails.map((sale) => (
                        <tr key={sale.id}>
                          <td>{sale.invoice_no}</td>
                          <td>{sale.customerLabel}</td>
                          <td>{sale.inventoryLabel}</td>
                          <td>{formatCurrency(sale.subtotal)}</td>
                          <td>{formatDate(sale.sold_at)}</td>
                          <td>
                            <div className="table-actions">
                              <Link href={`/admin/invoices/${sale.id}`}>View invoice</Link>
                              <button onClick={() => handleWhatsAppShare(sale)}>
                                <MessageCircle size={16} />
                                WhatsApp
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="6">No sale records yet.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </article>
          </section>
        ) : null}

        {activeTab === "settings" ? (
          <section className="admin-section-stack">
            <article className="panel-card">
              <div className="panel-card-head">
                <h3>Store settings</h3>
                <span>Public website contact details and branding copy</span>
              </div>

              <form
                className="admin-form-grid"
                onSubmit={(event) => {
                  event.preventDefault();
                  runAction(() => saveSettings(settingsForm), "Store settings updated.");
                }}
              >
                <Field label="Shop name" name="shop_name" value={settingsForm.shop_name} onChange={handleSettingsFormChange} required />
                <Field label="Primary phone" name="phone_primary" value={settingsForm.phone_primary} onChange={handleSettingsFormChange} required />
                <Field label="Secondary phone" name="phone_secondary" value={settingsForm.phone_secondary} onChange={handleSettingsFormChange} />
                <Field label="WhatsApp number" name="whatsapp_number" value={settingsForm.whatsapp_number} onChange={handleSettingsFormChange} />
                <Field label="Email" name="email" type="email" value={settingsForm.email} onChange={handleSettingsFormChange} />
                <Field label="Address line" name="address_line" value={settingsForm.address_line} onChange={handleSettingsFormChange} />
                <Field label="City" name="city" value={settingsForm.city} onChange={handleSettingsFormChange} />
                <Field label="Business hours" name="business_hours" value={settingsForm.business_hours} onChange={handleSettingsFormChange} />
                <Field
                  label="Google Maps URL"
                  name="google_maps_url"
                  value={settingsForm.google_maps_url}
                  onChange={handleSettingsFormChange}
                />
                <TextareaField label="Tagline" name="tagline" value={settingsForm.tagline} onChange={handleSettingsFormChange} rows={3} />
                <TextareaField
                  label="Announcement"
                  name="announcement"
                  value={settingsForm.announcement}
                  onChange={handleSettingsFormChange}
                  rows={4}
                />

                <button className="button" type="submit">
                  <Settings2 size={18} />
                  Save settings
                </button>
              </form>
            </article>

            <article className="panel-card compact-note">
              <div className="panel-card-head">
                <h3>Supabase notes</h3>
                <span>For live deployment</span>
              </div>
              <ul className="note-list">
                <li>Run `supabase/schema.sql` once in the Supabase SQL editor.</li>
                <li>Create your admin account in Supabase Auth.</li>
                <li>Set your first `public.profiles.role` value to `owner`.</li>
                <li>Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local`.</li>
              </ul>
            </article>
          </section>
        ) : null}
      </main>
    </div>
  );
}

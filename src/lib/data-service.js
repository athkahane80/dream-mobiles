import { DEFAULT_SETTINGS } from "@/lib/demo-data";
import {
  DEMO_CREDENTIALS,
  clearDemoSession,
  readDemoSession,
  readDemoState,
  writeDemoSession,
  writeDemoState,
} from "@/lib/demo-store";
import { createId, createInvoiceNumber, createShareToken, digitsOnly } from "@/lib/formatters";
import {
  getPrimaryImageUrl,
  normalizeImageUrls,
  normalizeInventoryImages,
} from "@/lib/image-utils";
import { getSupabaseBrowserClient, hasSupabaseEnv } from "@/lib/supabase/client";

function cleanText(value) {
  return String(value || "").trim();
}

function cleanNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function mergeSettings(settings) {
  return {
    ...DEFAULT_SETTINGS,
    ...(settings || {}),
  };
}

function ensureCustomerPayload(values = {}) {
  return {
    full_name: cleanText(values.full_name || values.customer_name || values.seller_name || values.buyer_name),
    phone: cleanText(values.phone || values.customer_phone || values.seller_phone || values.buyer_phone),
    city: cleanText(values.city || values.customer_city || values.seller_city || values.buyer_city),
    notes: cleanText(values.notes),
  };
}

async function resolveSupabaseCustomer(client, values = {}) {
  if (values.customer_id) {
    return values.customer_id;
  }

  const payload = ensureCustomerPayload(values);

  if (!payload.full_name && !payload.phone) {
    return null;
  }

  const { data, error } = await client.from("customers").insert([payload]).select().single();

  if (error) {
    throw new Error(error.message);
  }

  return data.id;
}

function resolveDemoCustomer(state, values = {}) {
  if (values.customer_id) {
    return values.customer_id;
  }

  const payload = ensureCustomerPayload(values);

  if (!payload.full_name && !payload.phone) {
    return null;
  }

  const customer = {
    id: createId("cust"),
    ...payload,
    created_at: new Date().toISOString(),
  };

  state.customers.unshift(customer);
  return customer.id;
}

function inventoryPayloadFromForm(values = {}) {
  const imageUrls = normalizeImageUrls(values.image_urls || values.image_url);

  return {
    device_type: cleanText(values.device_type || "new") || "new",
    brand: cleanText(values.brand),
    model: cleanText(values.model),
    variant: cleanText(values.variant),
    ram: cleanText(values.ram),
    storage: cleanText(values.storage),
    color: cleanText(values.color),
    imei: cleanText(values.imei),
    condition_grade: cleanText(values.condition_grade || "Brand New"),
    battery_health: values.battery_health === "" ? null : cleanNumber(values.battery_health, null),
    buy_price: cleanNumber(values.buy_price),
    sell_price: cleanNumber(values.sell_price),
    stock_status: cleanText(values.stock_status || "available") || "available",
    warranty_days: cleanNumber(values.warranty_days),
    is_published: Boolean(values.is_published),
    featured: Boolean(values.featured),
    source: cleanText(values.source || "supplier") || "supplier",
    notes: cleanText(values.notes),
    image_url: getPrimaryImageUrl(imageUrls, values.image_url),
    image_urls: imageUrls,
  };
}

function buildDeviceSnapshot(item = {}) {
  return [item.brand, item.model, item.storage].filter(Boolean).join(" ").trim();
}

function createCustomerSnapshot(customer = {}, values = {}) {
  return {
    customer_name: cleanText(values.buyer_name || values.full_name || customer.full_name || customer.customer_name),
    customer_phone: cleanText(values.buyer_phone || values.phone || customer.phone || customer.customer_phone),
    customer_city: cleanText(values.buyer_city || values.city || customer.city || customer.customer_city),
  };
}

function createSaleItemSnapshot(item = {}, saleAmount, now) {
  const normalizedItem = normalizeInventoryImages(item);

  return {
    inventory_item_id: normalizedItem.id,
    unit_price: cleanNumber(saleAmount),
    device_snapshot: buildDeviceSnapshot(normalizedItem),
    brand: cleanText(normalizedItem.brand),
    model: cleanText(normalizedItem.model),
    storage: cleanText(normalizedItem.storage),
    color: cleanText(normalizedItem.color),
    imei: cleanText(normalizedItem.imei),
    condition_grade: cleanText(normalizedItem.condition_grade),
    warranty_days: cleanNumber(normalizedItem.warranty_days),
    image_url: cleanText(normalizedItem.image_url),
    created_at: now,
  };
}

async function fetchSupabaseCustomerRecord(client, customerId) {
  if (!customerId) {
    return null;
  }

  const { data, error } = await client.from("customers").select("*").eq("id", customerId).maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

async function fetchSupabaseInventoryRecord(client, inventoryItemId) {
  const { data, error } = await client.from("inventory_items").select("*").eq("id", inventoryItemId).single();

  if (error) {
    throw new Error(error.message);
  }

  return normalizeInventoryImages(data);
}

function getDemoCustomerRecord(state, customerId) {
  return state.customers.find((item) => item.id === customerId) || null;
}

function getDemoInventoryRecord(state, inventoryItemId) {
  return normalizeInventoryImages(state.inventory.find((item) => item.id === inventoryItemId) || {});
}

function buildInvoiceDocument({ sale, saleItems = [], settings, customer, inventory = [] }) {
  const inventoryMap = new Map(
    inventory.map((item) => {
      const normalizedItem = normalizeInventoryImages(item);
      return [normalizedItem.id, normalizedItem];
    }),
  );

  const items = saleItems.map((item) => {
    const inventoryItem = inventoryMap.get(item.inventory_item_id) || {};
    const imageUrl = getPrimaryImageUrl(item.image_url, inventoryItem.image_url);

    return {
      id: item.id,
      unit_price: cleanNumber(item.unit_price),
      device_snapshot: cleanText(item.device_snapshot || buildDeviceSnapshot(inventoryItem)),
      brand: cleanText(item.brand || inventoryItem.brand),
      model: cleanText(item.model || inventoryItem.model),
      storage: cleanText(item.storage || inventoryItem.storage),
      color: cleanText(item.color || inventoryItem.color),
      imei: cleanText(item.imei || inventoryItem.imei),
      condition_grade: cleanText(item.condition_grade || inventoryItem.condition_grade),
      warranty_days: cleanNumber(item.warranty_days ?? inventoryItem.warranty_days),
      image_url: imageUrl,
    };
  });

  const subtotal = cleanNumber(
    sale.subtotal,
    items.reduce((total, item) => total + cleanNumber(item.unit_price), 0),
  );

  return {
    id: sale.id,
    invoice_no: sale.invoice_no,
    sold_at: sale.sold_at,
    payment_mode: sale.payment_mode,
    notes: sale.notes,
    share_token: sale.share_token || "",
    subtotal,
    total_amount: subtotal,
    customer: {
      name: cleanText(sale.customer_name || customer?.full_name) || "Walk-in customer",
      phone: cleanText(sale.customer_phone || customer?.phone),
      city: cleanText(sale.customer_city || customer?.city),
    },
    items,
    settings: mergeSettings(settings),
  };
}

export function getBackendLabel() {
  return hasSupabaseEnv ? "supabase" : "demo";
}

export async function fetchPublicSiteData() {
  const client = getSupabaseBrowserClient();

  if (client) {
    const [settingsResponse, inventoryResponse] = await Promise.all([
      client.from("settings").select("*").eq("id", "primary").maybeSingle(),
      client
        .from("inventory_items")
        .select("*")
        .eq("is_published", true)
        .eq("stock_status", "available")
        .order("created_at", { ascending: false }),
    ]);

    if (settingsResponse.error) {
      throw new Error(settingsResponse.error.message);
    }

    if (inventoryResponse.error) {
      throw new Error(inventoryResponse.error.message);
    }

    return {
      mode: "supabase",
      settings: mergeSettings(settingsResponse.data),
      inventory: (inventoryResponse.data || []).map((item) => normalizeInventoryImages(item)),
    };
  }

  const state = readDemoState();

  return {
    mode: "demo",
    settings: mergeSettings(state.settings),
    inventory: (state.inventory || [])
      .map((item) => normalizeInventoryImages(item))
      .filter((item) => item.is_published && item.stock_status === "available"),
  };
}

export async function submitInquiry(values) {
  const payload = {
    inquiry_type: cleanText(values.inquiry_type || "general"),
    full_name: cleanText(values.full_name),
    phone: cleanText(values.phone),
    preferred_device: cleanText(values.preferred_device),
    budget: cleanText(values.budget),
    message: cleanText(values.message),
    status: "new",
    created_at: new Date().toISOString(),
  };

  const client = getSupabaseBrowserClient();

  if (client) {
    const { error } = await client.from("inquiries").insert([payload]);

    if (error) {
      throw new Error(error.message);
    }

    return { mode: "supabase" };
  }

  const state = readDemoState();
  state.inquiries.unshift({ id: createId("inq"), ...payload });
  writeDemoState(state);
  return { mode: "demo" };
}

export async function getAdminSession() {
  const client = getSupabaseBrowserClient();

  if (client) {
    const {
      data: { session },
      error,
    } = await client.auth.getSession();

    if (error) {
      throw new Error(error.message);
    }

    return { mode: "supabase", session };
  }

  return { mode: "demo", session: readDemoSession() };
}

export function subscribeToAdminSession(callback) {
  const client = getSupabaseBrowserClient();

  if (!client) {
    return () => {};
  }

  const {
    data: { subscription },
  } = client.auth.onAuthStateChange((_, session) => {
    callback(session);
  });

  return () => subscription.unsubscribe();
}

export async function signInAdmin({ email, password }) {
  const client = getSupabaseBrowserClient();

  if (client) {
    const { data, error } = await client.auth.signInWithPassword({ email, password });

    if (error) {
      throw new Error(error.message);
    }

    return { mode: "supabase", session: data.session };
  }

  if (cleanText(email).toLowerCase() !== DEMO_CREDENTIALS.email || password !== DEMO_CREDENTIALS.password) {
    throw new Error(`Use demo login: ${DEMO_CREDENTIALS.email} / ${DEMO_CREDENTIALS.password}`);
  }

  const session = {
    user: {
      id: "demo-owner",
      email: DEMO_CREDENTIALS.email,
    },
    expires_at: Date.now() + 1000 * 60 * 60 * 12,
  };

  writeDemoSession(session);
  return { mode: "demo", session };
}

export async function signOutAdmin() {
  const client = getSupabaseBrowserClient();

  if (client) {
    const { error } = await client.auth.signOut();

    if (error) {
      throw new Error(error.message);
    }

    return;
  }

  clearDemoSession();
}

export async function fetchAdminSnapshot() {
  const client = getSupabaseBrowserClient();

  if (client) {
    const [settingsResponse, customersResponse, inventoryResponse, purchasesResponse, salesResponse, saleItemsResponse, inquiriesResponse] =
      await Promise.all([
        client.from("settings").select("*").eq("id", "primary").maybeSingle(),
        client.from("customers").select("*").order("created_at", { ascending: false }),
        client.from("inventory_items").select("*").order("created_at", { ascending: false }),
        client.from("purchase_transactions").select("*").order("purchased_at", { ascending: false }),
        client.from("sales_transactions").select("*").order("sold_at", { ascending: false }),
        client.from("sale_items").select("*").order("created_at", { ascending: false }),
        client.from("inquiries").select("*").order("created_at", { ascending: false }),
      ]);

    const responses = [
      settingsResponse,
      customersResponse,
      inventoryResponse,
      purchasesResponse,
      salesResponse,
      saleItemsResponse,
      inquiriesResponse,
    ];

    const failed = responses.find((response) => response.error);

    if (failed?.error) {
      throw new Error(failed.error.message);
    }

    return {
      mode: "supabase",
      data: {
        settings: mergeSettings(settingsResponse.data),
        customers: customersResponse.data || [],
        inventory: (inventoryResponse.data || []).map((item) => normalizeInventoryImages(item)),
        purchases: purchasesResponse.data || [],
        sales: salesResponse.data || [],
        sale_items: saleItemsResponse.data || [],
        inquiries: inquiriesResponse.data || [],
      },
    };
  }

  const state = readDemoState();

  return {
    mode: "demo",
    data: {
      ...state,
      settings: mergeSettings(state.settings),
      inventory: (state.inventory || []).map((item) => normalizeInventoryImages(item)),
      sale_items: state.sale_items || [],
    },
  };
}

export async function saveCustomer(values) {
  const payload = ensureCustomerPayload(values);
  const client = getSupabaseBrowserClient();

  if (client) {
    const { error } = await client.from("customers").insert([payload]);

    if (error) {
      throw new Error(error.message);
    }

    return;
  }

  const state = readDemoState();
  state.customers.unshift({ id: createId("cust"), ...payload, created_at: new Date().toISOString() });
  writeDemoState(state);
}

export async function saveInventoryItem(values) {
  const payload = {
    ...inventoryPayloadFromForm(values),
    created_at: new Date().toISOString(),
  };

  const client = getSupabaseBrowserClient();

  if (client) {
    const { error } = await client.from("inventory_items").insert([payload]);

    if (error) {
      throw new Error(error.message);
    }

    return;
  }

  const state = readDemoState();
  state.inventory.unshift({ id: createId("inv"), ...payload });
  writeDemoState(state);
}

export async function updateInventoryItem(id, patch) {
  const normalizedPatch =
    patch.image_url !== undefined || patch.image_urls !== undefined
      ? normalizeInventoryImages(patch)
      : patch;
  const client = getSupabaseBrowserClient();

  if (client) {
    const { error } = await client.from("inventory_items").update(normalizedPatch).eq("id", id);

    if (error) {
      throw new Error(error.message);
    }

    return;
  }

  const state = readDemoState();
  state.inventory = state.inventory.map((item) =>
    item.id === id ? normalizeInventoryImages({ ...item, ...normalizedPatch }) : item,
  );
  writeDemoState(state);
}

export async function recordPurchase(values) {
  const now = new Date().toISOString();
  const inventoryPayload = {
    ...inventoryPayloadFromForm({
      ...values,
      device_type: "second_hand",
      source: "buyback",
      stock_status: "available",
    }),
    created_at: now,
  };

  const purchasePayload = {
    device_snapshot: `${cleanText(values.brand)} ${cleanText(values.model)} ${cleanText(values.storage)}`.trim(),
    imei: cleanText(values.imei),
    buy_price: cleanNumber(values.buy_price),
    payment_mode: cleanText(values.payment_mode || "cash") || "cash",
    purchased_at: now,
    notes: cleanText(values.notes),
    created_at: now,
  };

  const client = getSupabaseBrowserClient();

  if (client) {
    const customerId = await resolveSupabaseCustomer(client, values);
    const { data: inventoryData, error: inventoryError } = await client
      .from("inventory_items")
      .insert([inventoryPayload])
      .select()
      .single();

    if (inventoryError) {
      throw new Error(inventoryError.message);
    }

    const { error: purchaseError } = await client.from("purchase_transactions").insert([
      {
        customer_id: customerId,
        inventory_item_id: inventoryData.id,
        ...purchasePayload,
      },
    ]);

    if (purchaseError) {
      throw new Error(purchaseError.message);
    }

    return;
  }

  const state = readDemoState();
  const customerId = resolveDemoCustomer(state, values);
  const inventoryId = createId("inv");
  state.inventory.unshift({ id: inventoryId, ...inventoryPayload });
  state.purchases.unshift({
    id: createId("pur"),
    customer_id: customerId,
    inventory_item_id: inventoryId,
    ...purchasePayload,
  });
  writeDemoState(state);
}

export async function recordSale(values) {
  const now = new Date().toISOString();
  const client = getSupabaseBrowserClient();

  if (client) {
    const customerId = await resolveSupabaseCustomer(client, values);
    const [customerRecord, inventoryRecord] = await Promise.all([
      fetchSupabaseCustomerRecord(client, customerId),
      fetchSupabaseInventoryRecord(client, values.inventory_item_id),
    ]);
    const saleAmount = cleanNumber(values.sale_price || inventoryRecord.sell_price);
    const customerSnapshot = createCustomerSnapshot(customerRecord || {}, values);
    const shareToken = createShareToken();
    const { data: saleData, error: saleError } = await client
      .from("sales_transactions")
      .insert([
        {
          customer_id: customerId,
          subtotal: saleAmount,
          payment_mode: cleanText(values.payment_mode || "cash") || "cash",
          invoice_no: createInvoiceNumber(),
          ...customerSnapshot,
          share_token: shareToken,
          sold_at: now,
          notes: cleanText(values.notes),
          created_at: now,
        },
      ])
      .select()
      .single();

    if (saleError) {
      throw new Error(saleError.message);
    }

    const { error: saleItemError } = await client.from("sale_items").insert([
      {
        sale_id: saleData.id,
        ...createSaleItemSnapshot(inventoryRecord, saleAmount, now),
      },
    ]);

    if (saleItemError) {
      throw new Error(saleItemError.message);
    }

    const { error: inventoryError } = await client
      .from("inventory_items")
      .update({ stock_status: "sold", is_published: false })
      .eq("id", values.inventory_item_id);

    if (inventoryError) {
      throw new Error(inventoryError.message);
    }

    return {
      sale_id: saleData.id,
      invoice_no: saleData.invoice_no,
      share_token: shareToken,
    };
  }

  const state = readDemoState();
  const customerId = resolveDemoCustomer(state, values);
  const saleId = createId("sale");
  const customerRecord = getDemoCustomerRecord(state, customerId);
  const inventoryRecord = getDemoInventoryRecord(state, values.inventory_item_id);
  const saleAmount = cleanNumber(values.sale_price || inventoryRecord.sell_price);
  const customerSnapshot = createCustomerSnapshot(customerRecord || {}, values);
  const shareToken = createShareToken();
  const invoiceNumber = createInvoiceNumber();

  state.sales.unshift({
    id: saleId,
    customer_id: customerId,
    subtotal: saleAmount,
    payment_mode: cleanText(values.payment_mode || "cash") || "cash",
    invoice_no: invoiceNumber,
    ...customerSnapshot,
    share_token: shareToken,
    sold_at: now,
    notes: cleanText(values.notes),
    created_at: now,
  });

  state.sale_items.unshift({
    id: createId("sitem"),
    sale_id: saleId,
    ...createSaleItemSnapshot(inventoryRecord, saleAmount, now),
  });

  state.inventory = state.inventory.map((item) =>
    item.id === values.inventory_item_id
      ? { ...item, stock_status: "sold", is_published: false }
      : item,
  );

  writeDemoState(state);

  return {
    sale_id: saleId,
    invoice_no: invoiceNumber,
    share_token: shareToken,
  };
}

export async function fetchInvoiceBySaleId(saleId) {
  const client = getSupabaseBrowserClient();

  if (client) {
    const [settingsResponse, saleResponse, saleItemsResponse] = await Promise.all([
      client.from("settings").select("*").eq("id", "primary").maybeSingle(),
      client.from("sales_transactions").select("*").eq("id", saleId).maybeSingle(),
      client.from("sale_items").select("*").eq("sale_id", saleId).order("created_at", { ascending: true }),
    ]);

    const responses = [settingsResponse, saleResponse, saleItemsResponse];
    const failed = responses.find((response) => response.error);

    if (failed?.error) {
      throw new Error(failed.error.message);
    }

    if (!saleResponse.data) {
      throw new Error("Invoice not found.");
    }

    const customerId = saleResponse.data.customer_id;
    const inventoryIds = (saleItemsResponse.data || []).map((item) => item.inventory_item_id).filter(Boolean);

    const [customerResponse, inventoryResponse] = await Promise.all([
      customerId
        ? client.from("customers").select("*").eq("id", customerId).maybeSingle()
        : Promise.resolve({ data: null, error: null }),
      inventoryIds.length
        ? client.from("inventory_items").select("*").in("id", inventoryIds)
        : Promise.resolve({ data: [], error: null }),
    ]);

    if (customerResponse.error) {
      throw new Error(customerResponse.error.message);
    }

    if (inventoryResponse.error) {
      throw new Error(inventoryResponse.error.message);
    }

    return {
      mode: "supabase",
      invoice: buildInvoiceDocument({
        sale: saleResponse.data,
        saleItems: saleItemsResponse.data || [],
        settings: settingsResponse.data,
        customer: customerResponse.data,
        inventory: inventoryResponse.data || [],
      }),
    };
  }

  const state = readDemoState();
  const sale = state.sales.find((item) => item.id === saleId);

  if (!sale) {
    throw new Error("Invoice not found.");
  }

  return {
    mode: "demo",
    invoice: buildInvoiceDocument({
      sale,
      saleItems: (state.sale_items || []).filter((item) => item.sale_id === saleId),
      settings: state.settings,
      customer: getDemoCustomerRecord(state, sale.customer_id),
      inventory: state.inventory || [],
    }),
  };
}

export async function fetchInvoiceByShareToken(token) {
  const client = getSupabaseBrowserClient();

  if (client) {
    const { data, error } = await client.rpc("get_public_invoice", {
      invoice_token: token,
    });

    if (error) {
      throw new Error(error.message);
    }

    if (!data) {
      throw new Error("Invoice not found.");
    }

    return {
      mode: "supabase",
      invoice: {
        ...data,
        settings: mergeSettings(data.settings),
        items: data.items || [],
      },
    };
  }

  const state = readDemoState();
  const sale = state.sales.find((item) => item.share_token === token);

  if (!sale) {
    throw new Error("Invoice not found.");
  }

  return {
    mode: "demo",
    invoice: buildInvoiceDocument({
      sale,
      saleItems: (state.sale_items || []).filter((item) => item.sale_id === sale.id),
      settings: state.settings,
      customer: getDemoCustomerRecord(state, sale.customer_id),
      inventory: state.inventory || [],
    }),
  };
}

export async function saveSettings(values) {
  const payload = {
    id: "primary",
    shop_name: cleanText(values.shop_name),
    tagline: cleanText(values.tagline),
    phone_primary: digitsOnly(values.phone_primary),
    phone_secondary: digitsOnly(values.phone_secondary),
    whatsapp_number: digitsOnly(values.whatsapp_number),
    email: cleanText(values.email),
    address_line: cleanText(values.address_line),
    city: cleanText(values.city),
    google_maps_url: cleanText(values.google_maps_url),
    business_hours: cleanText(values.business_hours),
    announcement: cleanText(values.announcement),
    updated_at: new Date().toISOString(),
  };

  const client = getSupabaseBrowserClient();

  if (client) {
    const { error } = await client.from("settings").upsert(payload, { onConflict: "id" });

    if (error) {
      throw new Error(error.message);
    }

    return;
  }

  const state = readDemoState();
  state.settings = mergeSettings(payload);
  writeDemoState(state);
}

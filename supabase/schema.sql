create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  role text not null default 'staff' check (role in ('owner', 'manager', 'staff')),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    'staff'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_user();

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role in ('owner', 'manager', 'staff')
  );
$$;

create table if not exists public.settings (
  id text primary key default 'primary' check (id = 'primary'),
  shop_name text not null,
  tagline text,
  phone_primary text,
  phone_secondary text,
  whatsapp_number text,
  email text,
  address_line text,
  city text,
  google_maps_url text,
  business_hours text,
  announcement text,
  updated_at timestamptz not null default now()
);

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text,
  city text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  device_type text not null check (device_type in ('new', 'second_hand')),
  brand text not null,
  model text not null,
  variant text,
  ram text,
  storage text,
  color text,
  imei text unique,
  condition_grade text,
  battery_health integer,
  buy_price numeric(12,2) default 0,
  sell_price numeric(12,2) not null,
  stock_status text not null default 'available' check (stock_status in ('available', 'reserved', 'sold')),
  warranty_days integer default 0,
  is_published boolean not null default false,
  featured boolean not null default false,
  source text default 'supplier' check (source in ('supplier', 'buyback', 'walk_in', 'other')),
  notes text,
  image_url text,
  image_urls jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.inventory_items
add column if not exists image_urls jsonb not null default '[]'::jsonb;

update public.inventory_items
set image_urls = case
  when jsonb_typeof(image_urls) = 'array' and jsonb_array_length(image_urls) > 0 then image_urls
  when image_url is not null and btrim(image_url) <> '' then jsonb_build_array(image_url)
  else '[]'::jsonb
end
where image_urls is null
   or image_urls = '[]'::jsonb;

create table if not exists public.purchase_transactions (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references public.customers (id) on delete set null,
  inventory_item_id uuid not null references public.inventory_items (id) on delete cascade,
  device_snapshot text,
  imei text,
  buy_price numeric(12,2) not null,
  payment_mode text default 'cash',
  purchased_at timestamptz not null default now(),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.sales_transactions (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references public.customers (id) on delete set null,
  subtotal numeric(12,2) not null,
  payment_mode text default 'cash',
  invoice_no text not null unique,
  customer_name text,
  customer_phone text,
  customer_city text,
  share_token text,
  sold_at timestamptz not null default now(),
  notes text,
  created_at timestamptz not null default now()
);

alter table public.sales_transactions
add column if not exists customer_name text;

alter table public.sales_transactions
add column if not exists customer_phone text;

alter table public.sales_transactions
add column if not exists customer_city text;

alter table public.sales_transactions
add column if not exists share_token text;

update public.sales_transactions st
set
  customer_name = coalesce(nullif(st.customer_name, ''), c.full_name),
  customer_phone = coalesce(nullif(st.customer_phone, ''), c.phone),
  customer_city = coalesce(nullif(st.customer_city, ''), c.city)
from public.customers c
where st.customer_id = c.id
  and (
    st.customer_name is null
    or st.customer_phone is null
    or st.customer_city is null
    or btrim(coalesce(st.customer_name, '')) = ''
    or btrim(coalesce(st.customer_phone, '')) = ''
    or btrim(coalesce(st.customer_city, '')) = ''
  );

update public.sales_transactions
set share_token = replace(gen_random_uuid()::text, '-', '')
where share_token is null
   or btrim(share_token) = '';

create table if not exists public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales_transactions (id) on delete cascade,
  inventory_item_id uuid not null references public.inventory_items (id) on delete cascade,
  unit_price numeric(12,2) not null,
  device_snapshot text,
  brand text,
  model text,
  storage text,
  color text,
  imei text,
  condition_grade text,
  warranty_days integer,
  image_url text,
  created_at timestamptz not null default now()
);

alter table public.sale_items
add column if not exists device_snapshot text;

alter table public.sale_items
add column if not exists brand text;

alter table public.sale_items
add column if not exists model text;

alter table public.sale_items
add column if not exists storage text;

alter table public.sale_items
add column if not exists color text;

alter table public.sale_items
add column if not exists imei text;

alter table public.sale_items
add column if not exists condition_grade text;

alter table public.sale_items
add column if not exists warranty_days integer;

alter table public.sale_items
add column if not exists image_url text;

update public.sale_items si
set
  device_snapshot = coalesce(nullif(si.device_snapshot, ''), concat_ws(' ', ii.brand, ii.model, ii.storage)),
  brand = coalesce(nullif(si.brand, ''), ii.brand),
  model = coalesce(nullif(si.model, ''), ii.model),
  storage = coalesce(nullif(si.storage, ''), ii.storage),
  color = coalesce(nullif(si.color, ''), ii.color),
  imei = coalesce(nullif(si.imei, ''), ii.imei),
  condition_grade = coalesce(nullif(si.condition_grade, ''), ii.condition_grade),
  warranty_days = coalesce(si.warranty_days, ii.warranty_days),
  image_url = coalesce(nullif(si.image_url, ''), ii.image_url)
from public.inventory_items ii
where ii.id = si.inventory_item_id
  and (
    si.device_snapshot is null
    or si.brand is null
    or si.model is null
    or si.storage is null
    or si.color is null
    or si.imei is null
    or si.condition_grade is null
    or si.warranty_days is null
    or si.image_url is null
    or btrim(coalesce(si.device_snapshot, '')) = ''
  );

create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  inquiry_type text not null default 'general',
  full_name text not null,
  phone text not null,
  preferred_device text,
  budget text,
  message text,
  status text not null default 'new' check (status in ('new', 'contacted', 'closed')),
  created_at timestamptz not null default now()
);

create index if not exists idx_inventory_public on public.inventory_items (is_published, stock_status, created_at desc);
create index if not exists idx_inventory_device_type on public.inventory_items (device_type);
create index if not exists idx_customers_phone on public.customers (phone);
create index if not exists idx_inquiries_created_at on public.inquiries (created_at desc);
create unique index if not exists idx_sales_share_token on public.sales_transactions (share_token);

alter table public.profiles enable row level security;
alter table public.settings enable row level security;
alter table public.customers enable row level security;
alter table public.inventory_items enable row level security;
alter table public.purchase_transactions enable row level security;
alter table public.sales_transactions enable row level security;
alter table public.sale_items enable row level security;
alter table public.inquiries enable row level security;

drop policy if exists "Staff can read profiles" on public.profiles;
create policy "Staff can read profiles"
on public.profiles for select
using (public.is_staff());

drop policy if exists "Staff can manage settings" on public.settings;
create policy "Staff can manage settings"
on public.settings for all
using (public.is_staff())
with check (public.is_staff());

drop policy if exists "Staff can manage customers" on public.customers;
create policy "Staff can manage customers"
on public.customers for all
using (public.is_staff())
with check (public.is_staff());

drop policy if exists "Public can read live inventory" on public.inventory_items;
create policy "Public can read live inventory"
on public.inventory_items for select
using (is_published = true and stock_status = 'available');

drop policy if exists "Staff can manage inventory" on public.inventory_items;
create policy "Staff can manage inventory"
on public.inventory_items for all
using (public.is_staff())
with check (public.is_staff());

drop policy if exists "Staff can manage purchases" on public.purchase_transactions;
create policy "Staff can manage purchases"
on public.purchase_transactions for all
using (public.is_staff())
with check (public.is_staff());

drop policy if exists "Staff can manage sales" on public.sales_transactions;
create policy "Staff can manage sales"
on public.sales_transactions for all
using (public.is_staff())
with check (public.is_staff());

drop policy if exists "Staff can manage sale items" on public.sale_items;
create policy "Staff can manage sale items"
on public.sale_items for all
using (public.is_staff())
with check (public.is_staff());

drop policy if exists "Public can create inquiries" on public.inquiries;
create policy "Public can create inquiries"
on public.inquiries for insert
with check (true);

drop policy if exists "Staff can read inquiries" on public.inquiries;
create policy "Staff can read inquiries"
on public.inquiries for select
using (public.is_staff());

drop policy if exists "Staff can update inquiries" on public.inquiries;
create policy "Staff can update inquiries"
on public.inquiries for update
using (public.is_staff())
with check (public.is_staff());

create or replace function public.get_public_invoice(invoice_token text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'id', st.id,
    'invoice_no', st.invoice_no,
    'sold_at', st.sold_at,
    'payment_mode', st.payment_mode,
    'notes', st.notes,
    'share_token', st.share_token,
    'subtotal', st.subtotal,
    'total_amount', st.subtotal,
    'customer', jsonb_build_object(
      'name', coalesce(nullif(st.customer_name, ''), 'Walk-in customer'),
      'phone', coalesce(st.customer_phone, ''),
      'city', coalesce(st.customer_city, '')
    ),
    'settings', (
      select jsonb_build_object(
        'shop_name', s.shop_name,
        'tagline', s.tagline,
        'phone_primary', s.phone_primary,
        'phone_secondary', s.phone_secondary,
        'whatsapp_number', s.whatsapp_number,
        'email', s.email,
        'address_line', s.address_line,
        'city', s.city,
        'google_maps_url', s.google_maps_url,
        'business_hours', s.business_hours,
        'announcement', s.announcement
      )
      from public.settings s
      where s.id = 'primary'
    ),
    'items', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', si.id,
          'unit_price', si.unit_price,
          'device_snapshot', coalesce(nullif(si.device_snapshot, ''), concat_ws(' ', ii.brand, ii.model, ii.storage)),
          'brand', coalesce(si.brand, ii.brand),
          'model', coalesce(si.model, ii.model),
          'storage', coalesce(si.storage, ii.storage),
          'color', coalesce(si.color, ii.color),
          'imei', coalesce(si.imei, ii.imei),
          'condition_grade', coalesce(si.condition_grade, ii.condition_grade),
          'warranty_days', coalesce(si.warranty_days, ii.warranty_days),
          'image_url', coalesce(si.image_url, ii.image_url)
        )
        order by si.created_at
      )
      from public.sale_items si
      left join public.inventory_items ii on ii.id = si.inventory_item_id
      where si.sale_id = st.id
    ), '[]'::jsonb)
  )
  from public.sales_transactions st
  where st.share_token = invoice_token
  limit 1;
$$;

revoke all on function public.get_public_invoice(text) from public;
grant execute on function public.get_public_invoice(text) to anon, authenticated;

insert into public.settings (
  id,
  shop_name,
  tagline,
  phone_primary,
  phone_secondary,
  whatsapp_number,
  email,
  address_line,
  city,
  google_maps_url,
  business_hours,
  announcement
)
values (
  'primary',
  'Dream Mobiles',
  'Buy new mobiles, sell old devices, and explore certified second-hand phones.',
  '9527562164',
  '9881324832',
  '919527562164',
  'owner@dreammobiles.in',
  'Wada Road, Near Shani Mandir',
  'Khed Rajgurunagar, Pune',
  'https://maps.google.com/?q=Wada+Road+Near+Shani+Mandir+Khed+Rajgurunagar+Pune',
  'Daily 10:00 AM - 9:00 PM',
  'Trusted showroom for new launches, exchange offers, and transparent billing.'
)
on conflict (id) do nothing;

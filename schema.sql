-- =========================================================
-- TEZKOR CHINA — Supabase PostgreSQL to'liq ma'lumotlar bazasi
-- Supabase -> SQL Editor -> New query -> Paste & Run
-- =========================================================

create extension if not exists "pgcrypto";

-- 1. Kargo tariflari (hisob-kitob va yetkazib berish usullari)
create table if not exists public.cargos (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  price_per_kg numeric(12, 0) not null default 0,
  min_days int not null default 3,
  max_days int not null default 5,
  description text default '',
  is_active boolean not null default true,
  sort_order int not null default 1,
  created_at timestamptz not null default now()
);

-- 2. Tovarlar (Market katalogi)
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  image_url text not null,
  base_price numeric(12, 0) not null,
  weight_kg numeric(6, 2) not null default 0.5,
  extra_cargo_fee numeric(12, 0) not null default 0,
  delivery_days int not null check (delivery_days in (3, 4, 5, 15)),
  description text default '',
  stock_status text not null default 'Buyurtma asosida',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. Mijozlar profili
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text unique not null,
  address text not null,
  telegram_username text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Buyurtmalar
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  tracking_code text unique not null,
  customer_name text not null,
  customer_phone text not null,
  customer_address text not null,
  telegram_username text,
  cargo_code text not null references public.cargos(code),
  cargo_name text not null,
  items jsonb not null default '[]'::jsonb,
  subtotal numeric(12, 0) not null default 0,
  cargo_total numeric(12, 0) not null default 0,
  grand_total numeric(12, 0) not null default 0,
  status text not null default 'Xitoyda'
    check (status in ('Xitoyda', 'Chegarada', 'Kuryerda', 'Yetkazildi')),
  estimated_days int not null default 5,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Adminning kunlik izohlari (Tracking tarixi)
create table if not exists public.order_logs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  status text not null,
  note text not null,
  created_at timestamptz not null default now()
);

-- Indekslar
create index if not exists idx_orders_tracking_code on public.orders(tracking_code);
create index if not exists idx_orders_phone on public.orders(customer_phone);
create index if not exists idx_order_logs_order_id on public.order_logs(order_id);

-- RLS (Xavfsizlik): API endpointlar service_role kaliti bilan ishlaydi
alter table public.cargos enable row level security;
alter table public.products enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.order_logs enable row level security;

-- Boshlang'ich kargo tariflari
insert into public.cargos (code, name, price_per_kg, min_days, max_days, description, sort_order) values
  ('ipost', 'iPost Express', 135000, 3, 5, 'Havo orqali tezkor yetkazish va punktlardan olish', 1),
  ('avia', 'Avia Standard', 110000, 4, 6, 'Optimal havo kargo tarifi', 2),
  ('avto', 'Avto Kargo', 58000, 12, 15, 'Katta hajmli va og''ir buyurtmalar uchun tejamkor usul', 3),
  ('vip', 'Tezkor VIP', 180000, 3, 3, 'Ustuvor tekshiruv va eshikkacha ekspress yetkazish', 4)
on conflict (code) do nothing;

-- Boshlang'ich tovarlar
insert into public.products (title, category, image_url, base_price, weight_kg, extra_cargo_fee, delivery_days, description) values
  ('Simsiz ANC Quloqchin Pro X', 'Elektronika', 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80', 340000, 0.40, 0, 3, 'Faol shovqinni bekor qiluvchi zamonaviy Bluetooth 5.4 quloqchin'),
  ('Aqlli Soat Ultra Titanium', 'Elektronika', 'https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=800&q=80', 420000, 0.25, 0, 4, 'AMOLED ekran, suvdan himoya IP68, 10 kunlik batareya'),
  ('Minimalistik Ryukzak 24L', 'Aksessuarlar', 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80', 245000, 0.85, 0, 5, 'Suv o''tkazmaydigan Oxford mato, 16 dyuymli noutbuk bo''limi bilan'),
  ('Portativ Espresso Qahva Tayyorlagich', 'Uy va Oshxona', 'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?auto=format&fit=crop&w=800&q=80', 390000, 0.90, 15000, 5, 'USB-C zaryadlovchi bilan, safar va ofis uchun qulay'),
  ('Mexanik Klaviatura 75% Wireless', 'Kompyuter', 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80', 510000, 1.10, 0, 4, 'Hot-swap tugmalar, yumshoq ovoz va RGB yoritgich'),
  ('LED Stulchali Desk Lampa', 'Uy va Oshxona', 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80', 185000, 0.70, 0, 15, 'Ko''zni charchatmaydigan 3 rejimli iliq/sovuq yorug''lik'),
  ('Krossovka Urban Runner', 'Kiyim-kechak', 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80', 360000, 0.95, 0, 5, 'Yengil, nafas oluvchi taglikli kundalik yugurish poyabzali'),
  ('Professional Gimbal Stabilizator', 'Elektronika', 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80', 690000, 0.65, 20000, 3, 'Blogerlar uchun 3 o''qli barqarorlashtiruvchi qurilma')
;

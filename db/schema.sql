-- Neon Postgres Declarative Schema (Infrastructure-as-Code)
-- Projeto: Xperience Cabeceiras Top Sul
-- Arquitetura (ADR-0001): Catálogo público no Sanity CMS; usuários, leads, pedidos e snapshots no Neon Postgres.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Limpeza opcional para recriação limpa em ambientes de desenvolvimento/homologação
-- DROP TABLE IF EXISTS order_items, orders, users CASCADE;

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  thirdweb_address TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'team', 'admin')),
  name TEXT,
  email TEXT,
  phone TEXT,
  address_street TEXT,
  address_number TEXT,
  address_complement TEXT,
  neighborhood TEXT,
  city TEXT DEFAULT 'São Paulo',
  state TEXT DEFAULT 'SP',
  zip_code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID REFERENCES users(id) ON DELETE SET NULL,
  assigned_to UUID REFERENCES users(id) ON DELETE SET NULL,
  record_type TEXT NOT NULL DEFAULT 'lead' CHECK (record_type IN ('lead', 'order')),
  converted_at TIMESTAMPTZ,
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'partial', 'paid', 'refunded')),
  payment_code TEXT,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  profile TEXT NOT NULL DEFAULT 'reforma_completa',
  stage TEXT NOT NULL DEFAULT 'prospeccao' CHECK (
    stage IN ('prospeccao', 'orcamento_aprovado', 'fabricacao', 'logistica_instalacao', 'concluido')
  ),
  fabrication_substage TEXT CHECK (
    fabrication_substage IN ('corte_marcenaria', 'estofamento', 'acabamento', 'checklist_qualidade')
  ),
  fabrication_completed BOOLEAN NOT NULL DEFAULT FALSE,
  fabrication_checklist JSONB NOT NULL DEFAULT '{}'::jsonb,
  product_summary TEXT NOT NULL,
  bed_size TEXT NOT NULL,
  fabric_choice TEXT NOT NULL,
  has_outlets BOOLEAN NOT NULL DEFAULT FALSE,
  address_street TEXT,
  address_number TEXT,
  address_complement TEXT,
  neighborhood TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT 'São Paulo',
  state TEXT NOT NULL DEFAULT 'SP',
  zip_code TEXT,
  region_zone TEXT NOT NULL DEFAULT 'Zona Sul',
  scheduled_date DATE,
  scheduled_period TEXT CHECK (scheduled_period IN ('manha', 'tarde', 'noite')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_lead_only_in_prospeccao CHECK (record_type = 'order' OR stage = 'prospeccao')
);

CREATE TABLE IF NOT EXISTS order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  sanity_product_id TEXT NOT NULL,
  sanity_bundle_id TEXT,
  product_sku TEXT NOT NULL,
  product_name TEXT NOT NULL,
  product_category TEXT NOT NULL,
  product_tier TEXT NOT NULL,
  unit_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  specifications JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_assigned_to ON orders(assigned_to);
CREATE INDEX IF NOT EXISTS idx_orders_stage ON orders(stage);
CREATE INDEX IF NOT EXISTS idx_orders_scheduled_date ON orders(scheduled_date);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);

-- =====================================================================
-- Row-Level Security (RLS) — Políticas nascem na criação do schema
-- =====================================================================
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS user_self_or_team ON users;
CREATE POLICY user_self_or_team ON users
  FOR SELECT
  USING (
    current_setting('app.current_role', true) IN ('team', 'admin')
    OR id::text = current_setting('app.current_user_id', true)
  );

DROP POLICY IF EXISTS admin_manage_users ON users;
CREATE POLICY admin_manage_users ON users
  FOR ALL
  USING (current_setting('app.current_role', true) = 'admin')
  WITH CHECK (current_setting('app.current_role', true) = 'admin');

DROP POLICY IF EXISTS customer_own_orders ON orders;
CREATE POLICY customer_own_orders ON orders
  FOR SELECT
  USING (
    current_setting('app.current_role', true) IN ('team', 'admin')
    OR (
      current_setting('app.current_role', true) = 'customer'
      AND record_type = 'order'
      AND customer_id::text = current_setting('app.current_user_id', true)
    )
  );

DROP POLICY IF EXISTS team_manage_orders ON orders;
CREATE POLICY team_manage_orders ON orders
  FOR ALL
  USING (current_setting('app.current_role', true) IN ('team', 'admin'))
  WITH CHECK (current_setting('app.current_role', true) IN ('team', 'admin'));

DROP POLICY IF EXISTS customer_own_order_items ON order_items;
CREATE POLICY customer_own_order_items ON order_items
  FOR SELECT
  USING (
    current_setting('app.current_role', true) IN ('team', 'admin')
    OR EXISTS (
      SELECT 1
      FROM orders o
      WHERE o.id = order_items.order_id
        AND o.record_type = 'order'
        AND o.customer_id::text = current_setting('app.current_user_id', true)
    )
  );

DROP POLICY IF EXISTS team_manage_order_items ON order_items;
CREATE POLICY team_manage_order_items ON order_items
  FOR ALL
  USING (current_setting('app.current_role', true) IN ('team', 'admin'))
  WITH CHECK (current_setting('app.current_role', true) IN ('team', 'admin'));

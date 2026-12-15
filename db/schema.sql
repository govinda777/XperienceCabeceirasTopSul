-- Neon Postgres Declarative Schema (Infrastructure-as-Code)
-- Projeto: Xperience Cabeceiras Top Sul
-- Responsável por dados privados: usuários, roles (thirdweb), leads do Mini CRM e pedidos do Kanban.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  thirdweb_address TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'team', 'admin')),
  name TEXT,
  email TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID REFERENCES users(id) ON DELETE SET NULL,
  sanity_product_id TEXT,
  record_type TEXT NOT NULL DEFAULT 'lead' CHECK (record_type IN ('lead', 'order')),
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'partial', 'paid', 'refunded')),
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  profile TEXT NOT NULL DEFAULT 'reforma_completa',
  stage TEXT NOT NULL DEFAULT 'prospeccao' CHECK (
    stage IN ('prospeccao', 'orcamento_aprovado', 'fabricacao', 'logistica_instalacao', 'concluido')
  ),
  fabrication_substage TEXT CHECK (
    fabrication_substage IN ('corte_marcenaria', 'estofamento', 'acabamento', 'checklist_qualidade')
  ),
  product_summary TEXT NOT NULL,
  bed_size TEXT NOT NULL,
  fabric_choice TEXT NOT NULL,
  has_outlets BOOLEAN NOT NULL DEFAULT FALSE,
  neighborhood TEXT NOT NULL,
  region_zone TEXT NOT NULL DEFAULT 'Zona Sul',
  scheduled_date DATE,
  scheduled_period TEXT CHECK (scheduled_period IN ('manha', 'tarde', 'noite')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_stage ON orders(stage);
CREATE INDEX IF NOT EXISTS idx_orders_scheduled_date ON orders(scheduled_date);

-- =====================================================================
-- Row-Level Security (RLS) — Isolamento de Dados por Cliente
-- =====================================================================
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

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

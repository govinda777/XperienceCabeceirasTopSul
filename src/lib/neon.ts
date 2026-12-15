import { neon } from '@neondatabase/serverless';
import { INITIAL_DEMO_ORDERS } from '@/lib/sanity';
import type { KanbanOrder, RegionZone } from '@/types/order';

const databaseUrl = process.env.DATABASE_URL;
export const isNeonConfigured = Boolean(databaseUrl);

// Fallback em memória para desenvolvimento local sem DATABASE_URL configurado
const memoryOrders: KanbanOrder[] = [...INITIAL_DEMO_ORDERS];

function getSqlClient() {
  if (!databaseUrl) return null;
  return neon(databaseUrl);
}

interface DbOrderRow {
  id: string;
  customer_id: string | null;
  record_type: KanbanOrder['recordType'];
  payment_status: KanbanOrder['paymentStatus'];
  customer_name: string;
  phone: string;
  profile: KanbanOrder['profile'];
  stage: KanbanOrder['stage'];
  fabrication_substage: KanbanOrder['fabricationSubstage'] | null;
  product_summary: string;
  bed_size: string;
  fabric_choice: string;
  has_outlets: boolean;
  neighborhood: string;
  region_zone: RegionZone;
  scheduled_date: string | null;
  scheduled_period: KanbanOrder['scheduledPeriod'] | null;
  notes: string | null;
}

function mapRowToOrder(row: DbOrderRow): KanbanOrder {
  return {
    _id: row.id,
    customerId: row.customer_id || undefined,
    recordType: row.record_type,
    paymentStatus: row.payment_status,
    customerName: row.customer_name,
    phone: row.phone,
    profile: row.profile,
    stage: row.stage,
    fabricationSubstage: row.fabrication_substage || undefined,
    productSummary: row.product_summary,
    bedSize: row.bed_size,
    fabricChoice: row.fabric_choice,
    hasOutlets: row.has_outlets,
    neighborhood: row.neighborhood,
    regionZone: row.region_zone,
    scheduledDate: row.scheduled_date ? String(row.scheduled_date).slice(0, 10) : undefined,
    scheduledPeriod: row.scheduled_period || undefined,
    notes: row.notes || undefined,
  };
}

export async function listOrdersForRole(params: {
  role: 'customer' | 'team' | 'admin';
  customerId?: string;
}): Promise<KanbanOrder[]> {
  const sql = getSqlClient();

  if (!sql) {
    if (params.role === 'customer') {
      return memoryOrders
        .filter(
          (o) =>
            o.recordType === 'order' &&
            o.stage !== 'prospeccao' &&
            (!params.customerId || o.customerId === params.customerId)
        )
        .map((o) => ({ ...o, notes: undefined }));
    }
    return memoryOrders;
  }

  if (params.role === 'customer') {
    if (!params.customerId) return [];
    const rows = (await sql`
      SELECT id, customer_id, record_type, payment_status, customer_name, phone, profile,
             stage, fabrication_substage, product_summary, bed_size, fabric_choice,
             has_outlets, neighborhood, region_zone, scheduled_date, scheduled_period
      FROM orders
      WHERE record_type = 'order'
        AND stage <> 'prospeccao'
        AND customer_id = ${params.customerId}::uuid
      ORDER BY created_at DESC
    `) as DbOrderRow[];
    return rows.map(mapRowToOrder);
  }

  const rows = (await sql`
    SELECT id, customer_id, record_type, payment_status, customer_name, phone, profile,
           stage, fabrication_substage, product_summary, bed_size, fabric_choice,
           has_outlets, neighborhood, region_zone, scheduled_date, scheduled_period, notes
    FROM orders
    ORDER BY created_at DESC
  `) as DbOrderRow[];
  return rows.map(mapRowToOrder);
}

export async function createLeadRecord(input: {
  customerName: string;
  phone?: string;
  profile: KanbanOrder['profile'];
  productSummary: string;
  bedSize: string;
  fabricChoice: string;
  hasOutlets: boolean;
  neighborhood: string;
  regionZone: RegionZone;
  notes?: string;
}): Promise<KanbanOrder> {
  const sql = getSqlClient();

  if (!sql) {
    const created: KanbanOrder = {
      _id: `lead-${Date.now()}`,
      recordType: 'lead',
      paymentStatus: 'pending',
      customerName: input.customerName || 'Visitante do Site',
      phone: input.phone || 'Via WhatsApp',
      profile: input.profile,
      stage: 'prospeccao',
      productSummary: input.productSummary,
      bedSize: input.bedSize,
      fabricChoice: input.fabricChoice,
      hasOutlets: input.hasOutlets,
      neighborhood: input.neighborhood || 'A informar',
      regionZone: input.regionZone,
      notes: input.notes,
    };
    memoryOrders.unshift(created);
    return created;
  }

  const rows = (await sql`
    INSERT INTO orders (
      record_type, payment_status, customer_name, phone, profile, stage,
      product_summary, bed_size, fabric_choice, has_outlets, neighborhood, region_zone, notes
    ) VALUES (
      'lead', 'pending', ${input.customerName || 'Visitante do Site'},
      ${input.phone || 'Via WhatsApp'}, ${input.profile}, 'prospeccao',
      ${input.productSummary}, ${input.bedSize}, ${input.fabricChoice},
      ${input.hasOutlets}, ${input.neighborhood || 'A informar'}, ${input.regionZone},
      ${input.notes || null}
    )
    RETURNING id, customer_id, record_type, payment_status, customer_name, phone, profile,
              stage, fabrication_substage, product_summary, bed_size, fabric_choice,
              has_outlets, neighborhood, region_zone, scheduled_date, scheduled_period, notes
  `) as DbOrderRow[];

  return mapRowToOrder(rows[0]);
}

export async function updateOrderRecord(
  id: string,
  patch: Partial<
    Pick<
      KanbanOrder,
      | 'stage'
      | 'fabricationSubstage'
      | 'recordType'
      | 'paymentStatus'
      | 'scheduledDate'
      | 'scheduledPeriod'
      | 'customerId'
    >
  >
): Promise<KanbanOrder | null> {
  const sql = getSqlClient();

  if (!sql) {
    const idx = memoryOrders.findIndex((o) => o._id === id);
    if (idx === -1) return null;
    memoryOrders[idx] = { ...memoryOrders[idx], ...patch };
    return memoryOrders[idx];
  }

  const rows = (await sql`
    UPDATE orders
    SET
      stage = COALESCE(${patch.stage ?? null}, stage),
      fabrication_substage = COALESCE(${patch.fabricationSubstage ?? null}, fabrication_substage),
      record_type = COALESCE(${patch.recordType ?? null}, record_type),
      payment_status = COALESCE(${patch.paymentStatus ?? null}, payment_status),
      scheduled_date = COALESCE(${patch.scheduledDate ?? null}::date, scheduled_date),
      scheduled_period = COALESCE(${patch.scheduledPeriod ?? null}, scheduled_period),
      updated_at = NOW()
    WHERE id = ${id}::uuid
    RETURNING id, customer_id, record_type, payment_status, customer_name, phone, profile,
              stage, fabrication_substage, product_summary, bed_size, fabric_choice,
              has_outlets, neighborhood, region_zone, scheduled_date, scheduled_period, notes
  `) as DbOrderRow[];

  return rows[0] ? mapRowToOrder(rows[0]) : null;
}

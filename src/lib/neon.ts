import { neon } from '@neondatabase/serverless';
import { INITIAL_DEMO_ORDERS } from '@/lib/sanity';
import type { KanbanOrder, OrderItemSnapshot, RegionZone } from '@/types/order';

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
  assigned_to: string | null;
  converted_at: string | null;
  record_type: KanbanOrder['recordType'];
  payment_status: KanbanOrder['paymentStatus'];
  payment_code: string | null;
  customer_name: string;
  phone: string;
  profile: KanbanOrder['profile'];
  stage: KanbanOrder['stage'];
  fabrication_substage: KanbanOrder['fabricationSubstage'] | null;
  fabrication_completed: boolean;
  product_summary: string;
  bed_size: string;
  fabric_choice: string;
  has_outlets: boolean;
  address_street: string | null;
  address_number: string | null;
  address_complement: string | null;
  neighborhood: string;
  city: string | null;
  state: string | null;
  zip_code: string | null;
  region_zone: RegionZone;
  scheduled_date: string | null;
  scheduled_period: KanbanOrder['scheduledPeriod'] | null;
  notes: string | null;
}

function mapRowToOrder(row: DbOrderRow, items?: OrderItemSnapshot[]): KanbanOrder {
  return {
    _id: row.id,
    customerId: row.customer_id || undefined,
    assignedTo: row.assigned_to || undefined,
    convertedAt: row.converted_at ? String(row.converted_at) : undefined,
    recordType: row.record_type,
    paymentStatus: row.payment_status,
    paymentCode: row.payment_code || undefined,
    customerName: row.customer_name,
    phone: row.phone,
    profile: row.profile,
    stage: row.stage,
    fabricationSubstage: row.fabrication_substage || undefined,
    fabricationCompleted: Boolean(row.fabrication_completed),
    productSummary: row.product_summary,
    bedSize: row.bed_size,
    fabricChoice: row.fabric_choice,
    hasOutlets: row.has_outlets,
    addressStreet: row.address_street || undefined,
    addressNumber: row.address_number || undefined,
    addressComplement: row.address_complement || undefined,
    neighborhood: row.neighborhood,
    city: row.city || undefined,
    state: row.state || undefined,
    zipCode: row.zip_code || undefined,
    regionZone: row.region_zone,
    scheduledDate: row.scheduled_date
      ? (row.scheduled_date as unknown) instanceof Date
        ? (row.scheduled_date as unknown as Date).toISOString().slice(0, 10)
        : String(row.scheduled_date).slice(0, 10)
      : undefined,
    scheduledPeriod: row.scheduled_period || undefined,
    notes: row.notes || undefined,
    items,
  };
}

export type UserRole = 'customer' | 'team' | 'admin';

export interface AppUser {
  id: string;
  thirdwebAddress: string;
  role: UserRole;
  name: string;
  email?: string;
  phone?: string;
}

const memoryUsers = new Map<string, AppUser>([
  [
    'demo-customer-1',
    {
      id: 'demo-customer-1',
      thirdwebAddress: 'demo-customer-1',
      role: 'customer',
      name: 'Carlos / Fernanda (Demo)',
    },
  ],
  [
    'demo-customer-2',
    {
      id: 'demo-customer-2',
      thirdwebAddress: 'demo-customer-2',
      role: 'customer',
      name: 'Beatriz / Rafael (Demo)',
    },
  ],
  [
    'demo-colaborador',
    {
      id: 'demo-colaborador',
      thirdwebAddress: 'demo-colaborador',
      role: 'team',
      name: 'Equipe Top Sul (Demo)',
    },
  ],
]);

function isTeamAddress(address: string): boolean {
  const normalized = address.trim().toLowerCase();
  if (normalized === 'demo-colaborador') return true;
  const rawList = process.env.TEAM_ADDRESSES || process.env.NEXT_PUBLIC_TEAM_ADDRESSES || '';
  const allowlist = rawList
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return allowlist.includes(normalized);
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function resolveOrCreateUser(input: {
  thirdwebAddress: string;
  name?: string;
  email?: string;
  phone?: string;
}): Promise<AppUser> {
  const normalized = input.thirdwebAddress.trim().toLowerCase();
  const defaultRole: UserRole = isTeamAddress(normalized) ? 'team' : 'customer';
  const sql = getSqlClient();

  if (!sql) {
    const existing = memoryUsers.get(normalized);
    if (existing) {
      if (input.email && !existing.email) existing.email = input.email;
      return existing;
    }
    const created: AppUser = {
      id: normalized,
      thirdwebAddress: normalized,
      role: defaultRole,
      name: input.name || 'Cliente Top Sul',
      email: input.email,
      phone: input.phone,
    };
    memoryUsers.set(normalized, created);
    return created;
  }

  const existingRows = (
    UUID_REGEX.test(normalized)
      ? await sql`
          SELECT id, thirdweb_address, role, name, email, phone
          FROM users
          WHERE id = ${normalized}::uuid OR LOWER(thirdweb_address) = ${normalized}
          LIMIT 1
        `
      : await sql`
          SELECT id, thirdweb_address, role, name, email, phone
          FROM users
          WHERE LOWER(thirdweb_address) = ${normalized}
          LIMIT 1
        `
  ) as Array<{
    id: string;
    thirdweb_address: string;
    role: UserRole;
    name: string;
    email: string | null;
    phone: string | null;
  }>;

  if (existingRows[0]) {
    const row = existingRows[0];
    const shouldBackfillEmail = Boolean(input.email && !row.email);
    const shouldBackfillName = Boolean(
      input.name && (!row.name || row.name === 'Cliente Top Sul')
    );
    if (shouldBackfillEmail || shouldBackfillName) {
      const updated = (await sql`
        UPDATE users
        SET
          email = COALESCE(NULLIF(${input.email || ''}, ''), email),
          name = COALESCE(NULLIF(${input.name || ''}, ''), name)
        WHERE id = ${row.id}::uuid
        RETURNING id, thirdweb_address, role, name, email, phone
      `) as Array<{
        id: string;
        thirdweb_address: string;
        role: UserRole;
        name: string;
        email: string | null;
        phone: string | null;
      }>;
      if (updated[0]) {
        const u = updated[0];
        return {
          id: u.id,
          thirdwebAddress: u.thirdweb_address,
          role: defaultRole === 'team' ? 'team' : u.role,
          name: u.name,
          email: u.email || undefined,
          phone: u.phone || undefined,
        };
      }
    }
    return {
      id: row.id,
      thirdwebAddress: row.thirdweb_address,
      role: defaultRole === 'team' ? 'team' : row.role,
      name: row.name,
      email: row.email || undefined,
      phone: row.phone || undefined,
    };
  }

  const inserted = (await sql`
    INSERT INTO users (thirdweb_address, role, name, email, phone)
    VALUES (${normalized}, ${defaultRole}, ${input.name || 'Cliente Top Sul'}, ${input.email || null}, ${input.phone || null})
    ON CONFLICT (thirdweb_address) DO UPDATE
      SET
        name = COALESCE(NULLIF(${input.name || ''}, ''), users.name),
        email = COALESCE(NULLIF(${input.email || ''}, ''), users.email),
        phone = COALESCE(${input.phone || null}, users.phone),
        role = CASE WHEN ${defaultRole} = 'team' THEN 'team' ELSE users.role END
    RETURNING id, thirdweb_address, role, name, email, phone
  `) as Array<{
    id: string;
    thirdweb_address: string;
    role: UserRole;
    name: string;
    email: string | null;
    phone: string | null;
  }>;

  const row = inserted[0];
  return {
    id: row.id,
    thirdwebAddress: row.thirdweb_address,
    role: row.role,
    name: row.name,
    email: row.email || undefined,
    phone: row.phone || undefined,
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
    let resolvedCustomerUuid = params.customerId;
    if (!UUID_REGEX.test(params.customerId)) {
      const user = await resolveOrCreateUser({ thirdwebAddress: params.customerId });
      resolvedCustomerUuid = user.id;
    }
    await sql`SELECT set_config('app.current_role', 'customer', true), set_config('app.current_user_id', ${resolvedCustomerUuid}, true)`;
    const rows = (await sql`
      SELECT id, customer_id, assigned_to, converted_at, record_type, payment_status, payment_code,
             customer_name, phone, profile, stage, fabrication_substage, fabrication_completed,
             product_summary, bed_size, fabric_choice, has_outlets, address_street, address_number,
             address_complement, neighborhood, city, state, zip_code, region_zone,
             scheduled_date, scheduled_period
      FROM orders
      WHERE record_type = 'order'
        AND stage <> 'prospeccao'
        AND customer_id = ${resolvedCustomerUuid}::uuid
      ORDER BY created_at DESC
    `) as DbOrderRow[];
    return rows.map((r) => mapRowToOrder(r));
  }

  await sql`SELECT set_config('app.current_role', ${params.role}, true)`;
  const rows = (await sql`
    SELECT id, customer_id, assigned_to, converted_at, record_type, payment_status, payment_code,
           customer_name, phone, profile, stage, fabrication_substage, fabrication_completed,
           product_summary, bed_size, fabric_choice, has_outlets, address_street, address_number,
           address_complement, neighborhood, city, state, zip_code, region_zone,
           scheduled_date, scheduled_period, notes
    FROM orders
    ORDER BY created_at DESC
  `) as DbOrderRow[];
  return rows.map((r) => mapRowToOrder(r));
}

export interface LeadItemSnapshotInput {
  sanityProductId: string;
  sanityBundleId?: string;
  productSku: string;
  productName: string;
  productCategory: string;
  productTier: string;
  unitPrice: number;
  quantity?: number;
  specifications?: Record<string, string | number | boolean>;
}

export async function createLeadRecord(input: {
  customerId?: string;
  thirdwebAddress?: string;
  customerName: string;
  phone?: string;
  profile: KanbanOrder['profile'];
  productSummary: string;
  bedSize: string;
  fabricChoice: string;
  hasOutlets: boolean;
  addressStreet?: string;
  addressNumber?: string;
  addressComplement?: string;
  neighborhood: string;
  city?: string;
  state?: string;
  zipCode?: string;
  regionZone: RegionZone;
  notes?: string;
  items?: LeadItemSnapshotInput[];
}): Promise<KanbanOrder> {
  const sql = getSqlClient();

  let resolvedCustomerId = input.customerId;
  if (!resolvedCustomerId && input.thirdwebAddress) {
    const user = await resolveOrCreateUser({
      thirdwebAddress: input.thirdwebAddress,
      name: input.customerName,
      phone: input.phone,
    });
    resolvedCustomerId = user.id;
  }

  const snapshotInputs: LeadItemSnapshotInput[] =
    input.items && input.items.length > 0
      ? input.items
      : [
          {
            sanityProductId: 'sanity-cabeceira-sob-medida',
            sanityBundleId: input.productSummary.includes('Combo')
              ? 'sanity-combo-quarto-pronto'
              : undefined,
            productSku: 'CAB-SOB-MEDIDA',
            productName: input.productSummary,
            productCategory: 'cabeceira',
            productTier: input.productSummary.includes('Sofisticação')
              ? 'sofisticacao'
              : input.productSummary.includes('Start')
                ? 'start'
                : 'intermediaria',
            unitPrice: 1890,
            quantity: 1,
            specifications: {
              bedSize: input.bedSize,
              fabricChoice: input.fabricChoice,
              hasOutlets: input.hasOutlets,
            },
          },
        ];

  if (!sql) {
    const orderId = `lead-${Date.now()}`;
    const items: OrderItemSnapshot[] = snapshotInputs.map((item, idx) => ({
      id: `item-${Date.now()}-${idx}`,
      orderId,
      sanityProductId: item.sanityProductId,
      sanityBundleId: item.sanityBundleId,
      productSku: item.productSku,
      productName: item.productName,
      productCategory: item.productCategory,
      productTier: item.productTier,
      unitPrice: item.unitPrice,
      quantity: item.quantity ?? 1,
      specifications: item.specifications ?? {},
    }));
    const created: KanbanOrder = {
      _id: orderId,
      customerId: resolvedCustomerId,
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
      addressStreet: input.addressStreet,
      addressNumber: input.addressNumber,
      addressComplement: input.addressComplement,
      neighborhood: input.neighborhood || 'A informar',
      city: input.city || 'São Paulo',
      state: input.state || 'SP',
      zipCode: input.zipCode,
      regionZone: input.regionZone,
      notes: input.notes,
      items,
    };
    memoryOrders.unshift(created);
    return created;
  }

  if (resolvedCustomerId && !UUID_REGEX.test(resolvedCustomerId)) {
    const user = await resolveOrCreateUser({
      thirdwebAddress: resolvedCustomerId,
      name: input.customerName,
      phone: input.phone,
    });
    resolvedCustomerId = user.id;
  }

  await sql`SELECT set_config('app.current_role', 'team', true)`;
  const rows = (await sql`
    INSERT INTO orders (
      customer_id, record_type, payment_status, customer_name, phone, profile, stage,
      product_summary, bed_size, fabric_choice, has_outlets,
      address_street, address_number, address_complement, neighborhood, city, state, zip_code,
      region_zone, notes
    ) VALUES (
      ${resolvedCustomerId || null}::uuid, 'lead', 'pending', ${input.customerName || 'Visitante do Site'},
      ${input.phone || 'Via WhatsApp'}, ${input.profile}, 'prospeccao',
      ${input.productSummary}, ${input.bedSize}, ${input.fabricChoice}, ${input.hasOutlets},
      ${input.addressStreet || null}, ${input.addressNumber || null}, ${input.addressComplement || null},
      ${input.neighborhood || 'A informar'}, ${input.city || 'São Paulo'}, ${input.state || 'SP'},
      ${input.zipCode || null}, ${input.regionZone}, ${input.notes || null}
    )
    RETURNING id, customer_id, assigned_to, converted_at, record_type, payment_status,
              customer_name, phone, profile, stage, fabrication_substage, product_summary,
              bed_size, fabric_choice, has_outlets, address_street, address_number,
              address_complement, neighborhood, city, state, zip_code, region_zone,
              scheduled_date, scheduled_period, notes
  `) as DbOrderRow[];

  const orderRow = rows[0];
  const savedItems: OrderItemSnapshot[] = [];
  for (const item of snapshotInputs) {
    const itemRows = (await sql`
      INSERT INTO order_items (
        order_id, sanity_product_id, sanity_bundle_id, product_sku, product_name,
        product_category, product_tier, unit_price, quantity, specifications
      ) VALUES (
        ${orderRow.id}::uuid, ${item.sanityProductId}, ${item.sanityBundleId || null},
        ${item.productSku}, ${item.productName}, ${item.productCategory}, ${item.productTier},
        ${item.unitPrice}, ${item.quantity ?? 1}, ${JSON.stringify(item.specifications ?? {})}::jsonb
      )
      RETURNING id, order_id, sanity_product_id, sanity_bundle_id, product_sku, product_name,
                product_category, product_tier, unit_price, quantity, specifications
    `) as Array<{
      id: string;
      order_id: string;
      sanity_product_id: string;
      sanity_bundle_id: string | null;
      product_sku: string;
      product_name: string;
      product_category: string;
      product_tier: string;
      unit_price: number;
      quantity: number;
      specifications: Record<string, string | number | boolean>;
    }>;
    const ir = itemRows[0];
    savedItems.push({
      id: ir.id,
      orderId: ir.order_id,
      sanityProductId: ir.sanity_product_id,
      sanityBundleId: ir.sanity_bundle_id || undefined,
      productSku: ir.product_sku,
      productName: ir.product_name,
      productCategory: ir.product_category,
      productTier: ir.product_tier,
      unitPrice: Number(ir.unit_price),
      quantity: ir.quantity,
      specifications: ir.specifications || {},
    });
  }

  return mapRowToOrder(orderRow, savedItems);
}

export async function getOrderById(id: string): Promise<KanbanOrder | null> {
  const sql = getSqlClient();
  if (!sql) {
    return memoryOrders.find((o) => o._id === id) || null;
  }

  await sql`SELECT set_config('app.current_role', 'team', true)`;
  const rows = (await sql`
    SELECT id, customer_id, assigned_to, converted_at, record_type, payment_status, payment_code,
           customer_name, phone, profile, stage, fabrication_substage, fabrication_completed,
           product_summary, bed_size, fabric_choice, has_outlets, address_street, address_number,
           address_complement, neighborhood, city, state, zip_code, region_zone,
           scheduled_date, scheduled_period, notes
    FROM orders
    WHERE id = ${id}::uuid
    LIMIT 1
  `) as DbOrderRow[];

  return rows[0] ? mapRowToOrder(rows[0]) : null;
}

export async function updateOrderRecord(
  id: string,
  patch: Partial<
    Pick<
      KanbanOrder,
      | 'stage'
      | 'fabricationSubstage'
      | 'fabricationCompleted'
      | 'recordType'
      | 'paymentStatus'
      | 'paymentCode'
      | 'scheduledDate'
      | 'scheduledPeriod'
      | 'customerId'
      | 'assignedTo'
      | 'addressStreet'
      | 'addressNumber'
      | 'addressComplement'
      | 'neighborhood'
      | 'city'
      | 'state'
      | 'zipCode'
    >
  >
): Promise<KanbanOrder | null> {
  const sql = getSqlClient();

  if (!sql) {
    const idx = memoryOrders.findIndex((o) => o._id === id);
    if (idx === -1) return null;
    const isConverting =
      patch.recordType === 'order' && memoryOrders[idx].recordType !== 'order';
    memoryOrders[idx] = {
      ...memoryOrders[idx],
      ...patch,
      convertedAt: isConverting ? new Date().toISOString() : memoryOrders[idx].convertedAt,
    };
    return memoryOrders[idx];
  }

  const isConverting = patch.recordType === 'order';
  await sql`SELECT set_config('app.current_role', 'team', true)`;
  const rows = (await sql`
    UPDATE orders
    SET
      stage = COALESCE(${patch.stage ?? null}, stage),
      fabrication_substage = COALESCE(${patch.fabricationSubstage ?? null}, fabrication_substage),
      fabrication_completed = COALESCE(${patch.fabricationCompleted ?? null}, fabrication_completed),
      record_type = COALESCE(${patch.recordType ?? null}, record_type),
      payment_status = COALESCE(${patch.paymentStatus ?? null}, payment_status),
      payment_code = COALESCE(${patch.paymentCode ?? null}, payment_code),
      scheduled_date = COALESCE(${patch.scheduledDate ?? null}::date, scheduled_date),
      scheduled_period = COALESCE(${patch.scheduledPeriod ?? null}, scheduled_period),
      assigned_to = COALESCE(${patch.assignedTo && UUID_REGEX.test(patch.assignedTo) ? patch.assignedTo : null}::uuid, assigned_to),
      address_street = COALESCE(${patch.addressStreet ?? null}, address_street),
      address_number = COALESCE(${patch.addressNumber ?? null}, address_number),
      address_complement = COALESCE(${patch.addressComplement ?? null}, address_complement),
      neighborhood = COALESCE(${patch.neighborhood ?? null}, neighborhood),
      city = COALESCE(${patch.city ?? null}, city),
      state = COALESCE(${patch.state ?? null}, state),
      zip_code = COALESCE(${patch.zipCode ?? null}, zip_code),
      converted_at = CASE WHEN ${isConverting} AND converted_at IS NULL THEN NOW() ELSE converted_at END,
      updated_at = NOW()
    WHERE id = ${id}::uuid
    RETURNING id, customer_id, assigned_to, converted_at, record_type, payment_status, payment_code,
              customer_name, phone, profile, stage, fabrication_substage, fabrication_completed,
              product_summary, bed_size, fabric_choice, has_outlets, address_street, address_number,
              address_complement, neighborhood, city, state, zip_code, region_zone,
              scheduled_date, scheduled_period, notes
  `) as DbOrderRow[];

  return rows[0] ? mapRowToOrder(rows[0]) : null;
}

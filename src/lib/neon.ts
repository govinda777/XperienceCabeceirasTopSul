import { neon } from '@neondatabase/serverless';
import type { KanbanOrder, OrderItemSnapshot, RegionZone } from '@/types/order';

const databaseUrl = process.env.DATABASE_URL;
export const isNeonConfigured = Boolean(databaseUrl);

function getSqlClient() {
  if (!databaseUrl) {
    throw new Error('DATABASE_URL não configurada no ambiente.');
  }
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
  fabrication_checklist: KanbanOrder['fabricationChecklist'] | null;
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
    fabricationChecklist:
      row.fabrication_checklist && typeof row.fabrication_checklist === 'object'
        ? row.fabrication_checklist
        : undefined,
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
  addressStreet?: string;
  addressNumber?: string;
  addressComplement?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  zipCode?: string;
}

interface DbUserRow {
  id: string;
  thirdweb_address: string;
  role: UserRole;
  name: string;
  email: string | null;
  phone: string | null;
  address_street: string | null;
  address_number: string | null;
  address_complement: string | null;
  neighborhood: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
}

function mapUserRow(row: DbUserRow, forcedRole?: UserRole): AppUser {
  return {
    id: row.id,
    thirdwebAddress: row.thirdweb_address,
    role: forcedRole ?? row.role,
    name: row.name,
    email: row.email || undefined,
    phone: row.phone || undefined,
    addressStreet: row.address_street || undefined,
    addressNumber: row.address_number || undefined,
    addressComplement: row.address_complement || undefined,
    neighborhood: row.neighborhood || undefined,
    city: row.city || undefined,
    state: row.state || undefined,
    zipCode: row.zip_code || undefined,
  };
}

function isTeamAddress(address: string): boolean {
  const normalized = address.trim().toLowerCase();
  const rawList = process.env.TEAM_ADDRESSES || '';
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

  const existingRows = (
    UUID_REGEX.test(normalized)
      ? await sql`
          SELECT id, thirdweb_address, role, name, email, phone,
                 address_street, address_number, address_complement, neighborhood, city, state, zip_code
          FROM users
          WHERE id = ${normalized}::uuid OR LOWER(thirdweb_address) = ${normalized}
          LIMIT 1
        `
      : await sql`
          SELECT id, thirdweb_address, role, name, email, phone,
                 address_street, address_number, address_complement, neighborhood, city, state, zip_code
          FROM users
          WHERE LOWER(thirdweb_address) = ${normalized}
          LIMIT 1
        `
  ) as DbUserRow[];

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
        RETURNING id, thirdweb_address, role, name, email, phone,
                  address_street, address_number, address_complement, neighborhood, city, state, zip_code
      `) as DbUserRow[];
      if (updated[0]) {
        const u = updated[0];
        const resolvedRole =
          u.role === 'admin' ? 'admin' : defaultRole === 'team' ? 'team' : u.role;
        return mapUserRow(u, resolvedRole);
      }
    }
    const resolvedRole =
      row.role === 'admin' ? 'admin' : defaultRole === 'team' ? 'team' : row.role;
    return mapUserRow(row, resolvedRole);
  }

  const inserted = (await sql`
    INSERT INTO users (thirdweb_address, role, name, email, phone)
    VALUES (${normalized}, ${defaultRole}, ${input.name || 'Cliente Top Sul'}, ${input.email || null}, ${input.phone || null})
    ON CONFLICT (thirdweb_address) DO UPDATE
      SET
        name = COALESCE(NULLIF(${input.name || ''}, ''), users.name),
        email = COALESCE(NULLIF(${input.email || ''}, ''), users.email),
        phone = COALESCE(${input.phone || null}, users.phone),
        role = CASE WHEN ${defaultRole} = 'team' AND users.role <> 'admin' THEN 'team' ELSE users.role END
    RETURNING id, thirdweb_address, role, name, email, phone,
              address_street, address_number, address_complement, neighborhood, city, state, zip_code
  `) as DbUserRow[];

  return mapUserRow(inserted[0]);
}

export async function listUsersForAdmin(): Promise<
  (AppUser & { createdAt: string })[]
> {
  const sql = getSqlClient();

  const rows = (await sql`
    SELECT id, thirdweb_address, role, name, email, phone, created_at
    FROM users
    ORDER BY created_at DESC
  `) as {
    id: string;
    thirdweb_address: string;
    role: 'customer' | 'team' | 'admin';
    name: string;
    email: string | null;
    phone: string | null;
    created_at: Date | string;
  }[];

  return rows.map((row) => ({
    id: row.id,
    thirdwebAddress: row.thirdweb_address,
    role: row.role,
    name: row.name,
    email: row.email || undefined,
    phone: row.phone || undefined,
    createdAt:
      row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  }));
}

export async function updateUserRoleByAdmin(
  targetUserId: string,
  role: UserRole
): Promise<AppUser | null> {
  const sql = getSqlClient();
  if (!UUID_REGEX.test(targetUserId)) return null;

  const [row] = (await sql`
    UPDATE users
    SET role = ${role}
    WHERE id = ${targetUserId}::uuid
    RETURNING id, thirdweb_address, role, name, email, phone
  `) as {
    id: string;
    thirdweb_address: string;
    role: 'customer' | 'team' | 'admin';
    name: string;
    email: string | null;
    phone: string | null;
  }[];

  if (!row) return null;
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
             fabrication_checklist,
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
           fabrication_checklist,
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

  if (resolvedCustomerId && !UUID_REGEX.test(resolvedCustomerId)) {
    const user = await resolveOrCreateUser({
      thirdwebAddress: resolvedCustomerId,
      name: input.customerName,
      phone: input.phone,
    });
    resolvedCustomerId = user.id;
  }

  if (
    resolvedCustomerId &&
    UUID_REGEX.test(resolvedCustomerId) &&
    (input.addressStreet ||
      input.addressNumber ||
      input.addressComplement ||
      input.neighborhood ||
      input.city ||
      input.state ||
      input.zipCode)
  ) {
    await sql`
      UPDATE users
      SET
        address_street = COALESCE(NULLIF(${input.addressStreet || ''}, ''), address_street),
        address_number = COALESCE(NULLIF(${input.addressNumber || ''}, ''), address_number),
        address_complement = COALESCE(NULLIF(${input.addressComplement || ''}, ''), address_complement),
        neighborhood = COALESCE(NULLIF(${input.neighborhood || ''}, ''), neighborhood),
        city = COALESCE(NULLIF(${input.city || ''}, ''), city),
        state = COALESCE(NULLIF(${input.state || ''}, ''), state),
        zip_code = COALESCE(NULLIF(${input.zipCode || ''}, ''), zip_code)
      WHERE id = ${resolvedCustomerId}::uuid
    `;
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

  await sql`SELECT set_config('app.current_role', 'team', true)`;
  const rows = (await sql`
    SELECT id, customer_id, assigned_to, converted_at, record_type, payment_status, payment_code,
           customer_name, phone, profile, stage, fabrication_substage, fabrication_completed,
           fabrication_checklist,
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
      | 'fabricationChecklist'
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

  const isConverting = patch.recordType === 'order';
  await sql`SELECT set_config('app.current_role', 'team', true)`;
  const rows = (await sql`
    UPDATE orders
    SET
      stage = COALESCE(${patch.stage ?? null}, stage),
      fabrication_substage = COALESCE(${patch.fabricationSubstage ?? null}, fabrication_substage),
      fabrication_completed = COALESCE(${patch.fabricationCompleted ?? null}, fabrication_completed),
      fabrication_checklist = COALESCE(${patch.fabricationChecklist ? JSON.stringify(patch.fabricationChecklist) : null}::jsonb, fabrication_checklist),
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
              fabrication_checklist,
              product_summary, bed_size, fabric_choice, has_outlets, address_street, address_number,
              address_complement, neighborhood, city, state, zip_code, region_zone,
              scheduled_date, scheduled_period, notes
  `) as DbOrderRow[];

  return rows[0] ? mapRowToOrder(rows[0]) : null;
}

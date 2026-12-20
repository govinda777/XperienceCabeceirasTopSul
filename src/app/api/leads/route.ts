import { NextResponse } from 'next/server';
import { createLeadRecord, type LeadItemSnapshotInput } from '@/lib/neon';
import { requireSession } from '@/lib/session';
import type { KanbanOrder, RegionZone } from '@/types/order';

export async function POST(request: Request) {
  try {
    const auth = await requireSession(request, {
      unauthorizedMessage: 'Login obrigatório para registrar pré-orçamento',
    });
    if (auth.error) return auth.error;

    const body = (await request.json()) as Partial<{
      customerName: string;
      phone: string;
      profile: KanbanOrder['profile'];
      productSummary: string;
      bedSize: string;
      fabricChoice: string;
      hasOutlets: boolean;
      addressStreet: string;
      addressNumber: string;
      addressComplement: string;
      neighborhood: string;
      city: string;
      state: string;
      zipCode: string;
      regionZone: RegionZone;
      notes: string;
      items: LeadItemSnapshotInput[];
    }>;

    const created = await createLeadRecord({
      customerId: auth.user.id,
      thirdwebAddress: auth.user.thirdwebAddress,
      customerName: body.customerName || 'Visitante do Site',
      phone: body.phone || 'Via WhatsApp',
      profile: body.profile || 'reforma_completa',
      productSummary: body.productSummary || 'Pré-orçamento via site',
      bedSize: body.bedSize || 'A confirmar',
      fabricChoice: body.fabricChoice || 'A definir',
      hasOutlets: Boolean(body.hasOutlets),
      addressStreet: body.addressStreet,
      addressNumber: body.addressNumber,
      addressComplement: body.addressComplement,
      neighborhood: body.neighborhood || 'A informar',
      city: body.city,
      state: body.state,
      zipCode: body.zipCode,
      regionZone: body.regionZone || 'Zona Sul',
      notes: body.notes,
      items: body.items,
    });

    return NextResponse.json({ status: 'ok', lead: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { status: 'error', message: err instanceof Error ? err.message : 'Erro ao salvar lead' },
      { status: 500 }
    );
  }
}

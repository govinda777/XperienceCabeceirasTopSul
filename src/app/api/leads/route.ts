import { NextResponse } from 'next/server';
import { createLeadRecord } from '@/lib/neon';
import type { KanbanOrder, RegionZone } from '@/types/order';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<{
      customerName: string;
      phone: string;
      profile: KanbanOrder['profile'];
      productSummary: string;
      bedSize: string;
      fabricChoice: string;
      hasOutlets: boolean;
      neighborhood: string;
      regionZone: RegionZone;
      notes: string;
    }>;

    const created = await createLeadRecord({
      customerName: body.customerName || 'Visitante do Site',
      phone: body.phone || 'Via WhatsApp',
      profile: body.profile || 'reforma_completa',
      productSummary: body.productSummary || 'Pré-orçamento via site',
      bedSize: body.bedSize || 'A confirmar',
      fabricChoice: body.fabricChoice || 'A definir',
      hasOutlets: Boolean(body.hasOutlets),
      neighborhood: body.neighborhood || 'A informar',
      regionZone: body.regionZone || 'Zona Sul',
      notes: body.notes,
    });

    return NextResponse.json({ status: 'ok', lead: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { status: 'error', message: err instanceof Error ? err.message : 'Erro ao salvar lead' },
      { status: 500 }
    );
  }
}

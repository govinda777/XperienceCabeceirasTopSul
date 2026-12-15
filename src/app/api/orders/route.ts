import { NextResponse } from 'next/server';
import { listOrdersForRole, updateOrderRecord } from '@/lib/neon';
import type { KanbanOrder } from '@/types/order';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const roleParam = searchParams.get('role');
  const customerId = searchParams.get('customerId') || undefined;

  const role: 'customer' | 'team' | 'admin' =
    roleParam === 'customer' ? 'customer' : roleParam === 'admin' ? 'admin' : 'team';

  const orders = await listOrdersForRole({ role, customerId });
  return NextResponse.json({ status: 'ok', orders });
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as {
      id?: string;
      patch?: Partial<
        Pick<
          KanbanOrder,
          | 'stage'
          | 'fabricationSubstage'
          | 'recordType'
          | 'paymentStatus'
          | 'scheduledDate'
          | 'scheduledPeriod'
        >
      >;
    };

    if (!body.id || !body.patch) {
      return NextResponse.json({ status: 'error', message: 'id e patch são obrigatórios' }, { status: 400 });
    }

    const updated = await updateOrderRecord(body.id, body.patch);
    if (!updated) {
      return NextResponse.json({ status: 'error', message: 'Registro não encontrado' }, { status: 404 });
    }

    return NextResponse.json({ status: 'ok', order: updated });
  } catch (err) {
    return NextResponse.json(
      { status: 'error', message: err instanceof Error ? err.message : 'Erro ao atualizar pedido' },
      { status: 500 }
    );
  }
}

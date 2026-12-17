import { NextResponse } from 'next/server';
import {
  getOrderById,
  listOrdersForRole,
  resolveOrCreateUser,
  updateOrderRecord,
} from '@/lib/neon';
import { OrderTransitionError, validateStageTransition } from '@/domain/order-rules';
import type { KanbanOrder } from '@/types/order';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const roleParam = searchParams.get('role');
  const customerId = searchParams.get('customerId') || undefined;
  const actorAddress =
    request.headers.get('x-user-address') || searchParams.get('actorAddress') || customerId;

  if (!actorAddress) {
    return NextResponse.json(
      { status: 'error', message: 'Autenticação obrigatória para consultar pedidos' },
      { status: 401 }
    );
  }

  const actor = await resolveOrCreateUser({ thirdwebAddress: actorAddress });

  if (actor.role === 'customer') {
    const orders = await listOrdersForRole({ role: 'customer', customerId: actor.id });
    return NextResponse.json({ status: 'ok', orders, role: actor.role });
  }

  const effectiveRole: 'customer' | 'team' | 'admin' =
    roleParam === 'customer' && customerId ? 'customer' : actor.role;

  const orders = await listOrdersForRole({
    role: effectiveRole,
    customerId: effectiveRole === 'customer' ? customerId : undefined,
  });
  return NextResponse.json({ status: 'ok', orders, role: actor.role });
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as {
      id?: string;
      actorAddress?: string;
      patch?: Partial<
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
      >;
    };

    const actorAddress = request.headers.get('x-user-address') || body.actorAddress;
    if (!actorAddress) {
      return NextResponse.json(
        { status: 'error', message: 'Autenticação obrigatória para atualizar pedidos' },
        { status: 401 }
      );
    }

    const actor = await resolveOrCreateUser({ thirdwebAddress: actorAddress });
    if (actor.role !== 'team' && actor.role !== 'admin') {
      return NextResponse.json(
        { status: 'error', message: 'Apenas colaboradores podem atualizar ordens de serviço' },
        { status: 403 }
      );
    }

    if (!body.id || !body.patch) {
      return NextResponse.json({ status: 'error', message: 'id e patch são obrigatórios' }, { status: 400 });
    }

    const current = await getOrderById(body.id);
    if (!current) {
      return NextResponse.json({ status: 'error', message: 'Registro não encontrado' }, { status: 404 });
    }
    validateStageTransition(current, body.patch);

    const updated = await updateOrderRecord(body.id, {
      ...body.patch,
      assignedTo: body.patch.assignedTo || actor.id,
    });
    if (!updated) {
      return NextResponse.json({ status: 'error', message: 'Registro não encontrado' }, { status: 404 });
    }

    return NextResponse.json({ status: 'ok', order: updated });
  } catch (err) {
    if (err instanceof OrderTransitionError) {
      return NextResponse.json({ status: 'error', message: err.message }, { status: 400 });
    }
    return NextResponse.json(
      { status: 'error', message: err instanceof Error ? err.message : 'Erro ao atualizar pedido' },
      { status: 500 }
    );
  }
}

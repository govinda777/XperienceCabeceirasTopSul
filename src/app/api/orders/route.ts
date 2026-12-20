import { NextResponse } from 'next/server';
import {
  getOrderById,
  listOrdersForRole,
  updateOrderRecord,
} from '@/lib/neon';
import { requireSession } from '@/lib/session';
import {
  OrderTransitionError,
  resolveFabricationPatch,
  validateStageTransition,
} from '@/domain/order-rules';
import type { KanbanOrder } from '@/types/order';

export async function GET(request: Request) {
  const auth = await requireSession(request, {
    unauthorizedMessage: 'Autenticação obrigatória para consultar pedidos',
  });
  if (auth.error) return auth.error;

  const actor = auth.user;
  const { searchParams } = new URL(request.url);
  const roleParam = searchParams.get('role');
  const customerId = searchParams.get('customerId') || undefined;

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
    const auth = await requireSession(request, {
      allowedRoles: ['team', 'admin'],
      unauthorizedMessage: 'Autenticação obrigatória para atualizar pedidos',
      forbiddenMessage: 'Apenas colaboradores podem atualizar ordens de serviço',
    });
    if (auth.error) return auth.error;

    const actor = auth.user;
    const body = (await request.json()) as {
      id?: string;
      patch?: Partial<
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
      >;
    };

    if (!body.id || !body.patch) {
      return NextResponse.json({ status: 'error', message: 'id e patch são obrigatórios' }, { status: 400 });
    }

    const current = await getOrderById(body.id);
    if (!current) {
      return NextResponse.json({ status: 'error', message: 'Registro não encontrado' }, { status: 404 });
    }

    const normalizedPatch = resolveFabricationPatch(current, body.patch);
    validateStageTransition(current, normalizedPatch);

    const updated = await updateOrderRecord(body.id, {
      ...normalizedPatch,
      assignedTo: normalizedPatch.assignedTo || actor.id,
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

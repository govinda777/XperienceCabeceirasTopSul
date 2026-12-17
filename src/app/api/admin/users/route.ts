import { NextRequest, NextResponse } from 'next/server';
import {
  listUsersForAdmin,
  resolveOrCreateUser,
  updateUserRoleByAdmin,
} from '@/lib/neon';

const ALLOWED_ROLES = ['customer', 'team', 'admin'] as const;

async function resolveAdminActor(actorAddress: string | null) {
  if (!actorAddress) {
    return {
      error: NextResponse.json(
        { error: 'Autenticação obrigatória para área administrativa.' },
        { status: 401 }
      ),
    };
  }

  const actor = await resolveOrCreateUser({ thirdwebAddress: actorAddress });
  if (actor.role !== 'admin') {
    return {
      error: NextResponse.json(
        { error: 'Acesso restrito a administradores.' },
        { status: 403 }
      ),
    };
  }

  return { actor };
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const actorAddress =
    request.headers.get('x-user-address') || searchParams.get('actorAddress');

  const auth = await resolveAdminActor(actorAddress);
  if (auth.error) return auth.error;

  const users = await listUsersForAdmin();
  return NextResponse.json({ users });
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      actorAddress?: string;
      userId?: string;
      role?: string;
    };

    const actorAddress =
      body.actorAddress || request.headers.get('x-user-address') || null;
    const auth = await resolveAdminActor(actorAddress);
    if (auth.error) return auth.error;

    if (!body.userId || !body.role || !ALLOWED_ROLES.includes(body.role as (typeof ALLOWED_ROLES)[number])) {
      return NextResponse.json(
        { error: 'userId e role válida (customer, team ou admin) são obrigatórios.' },
        { status: 400 }
      );
    }

    const nextRole = body.role as 'customer' | 'team' | 'admin';
    if (body.userId === auth.actor.id && nextRole !== 'admin') {
      return NextResponse.json(
        { error: 'Você não pode remover sua própria permissão de administrador.' },
        { status: 400 }
      );
    }

    const updated = await updateUserRoleByAdmin(body.userId, nextRole);
    if (!updated) {
      return NextResponse.json({ error: 'Usuário não encontrado.' }, { status: 404 });
    }

    return NextResponse.json({ user: updated });
  } catch {
    return NextResponse.json(
      { error: 'Erro ao atualizar permissão do usuário.' },
      { status: 400 }
    );
  }
}

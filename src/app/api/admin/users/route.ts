import { NextRequest, NextResponse } from 'next/server';
import { listUsersForAdmin, updateUserRoleByAdmin } from '@/lib/neon';
import { requireSession } from '@/lib/session';

const ALLOWED_ROLES = ['customer', 'team', 'admin'] as const;

export async function GET(request: NextRequest) {
  const auth = await requireSession(request, {
    allowedRoles: ['admin'],
    unauthorizedMessage: 'Autenticação obrigatória para área administrativa.',
    forbiddenMessage: 'Acesso restrito a administradores.',
  });
  if (auth.error) return auth.error;

  const users = await listUsersForAdmin();
  return NextResponse.json({ users });
}

export async function PATCH(request: NextRequest) {
  try {
    const auth = await requireSession(request, {
      allowedRoles: ['admin'],
      unauthorizedMessage: 'Autenticação obrigatória para área administrativa.',
      forbiddenMessage: 'Acesso restrito a administradores.',
    });
    if (auth.error) return auth.error;

    const body = (await request.json()) as {
      userId?: string;
      role?: string;
    };

    if (!body.userId || !body.role || !ALLOWED_ROLES.includes(body.role as (typeof ALLOWED_ROLES)[number])) {
      return NextResponse.json(
        { error: 'userId e role válida (customer, team ou admin) são obrigatórios.' },
        { status: 400 }
      );
    }

    const nextRole = body.role as 'customer' | 'team' | 'admin';
    if (body.userId === auth.user.id && nextRole !== 'admin') {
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

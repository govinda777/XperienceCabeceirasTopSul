import { NextResponse } from 'next/server';
import { resolveOrCreateUser } from '@/lib/neon';
import { requireSession } from '@/lib/session';

export async function GET(request: Request) {
  const auth = await requireSession(request, {
    unauthorizedMessage: 'Sessão não autenticada.',
  });
  if (auth.error) return auth.error;

  return NextResponse.json({
    user: auth.user,
    isCollaborator: auth.user.role === 'team' || auth.user.role === 'admin',
  });
}

export async function POST(request: Request) {
  try {
    const auth = await requireSession(request, {
      unauthorizedMessage: 'Sessão não autenticada.',
    });
    if (auth.error) return auth.error;

    const body = (await request.json().catch(() => ({}))) as {
      name?: string;
      email?: string;
      phone?: string;
    };
    const user = await resolveOrCreateUser({
      thirdwebAddress: auth.user.thirdwebAddress,
      name: body.name ? String(body.name) : undefined,
      email: body.email ? String(body.email) : undefined,
      phone: body.phone ? String(body.phone) : undefined,
    });
    return NextResponse.json({
      user,
      isCollaborator: user.role === 'team' || user.role === 'admin',
    });
  } catch (err) {
    console.error('[POST /api/auth/role]', err);
    return NextResponse.json({ error: 'Failed to resolve user role' }, { status: 500 });
  }
}

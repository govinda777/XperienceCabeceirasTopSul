import { NextResponse } from 'next/server';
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

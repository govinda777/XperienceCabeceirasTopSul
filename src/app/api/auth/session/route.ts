import { NextResponse } from 'next/server';
import { requireSession } from '@/lib/session';

export async function GET(request: Request) {
  const auth = await requireSession(request, {
    unauthorizedMessage: 'Sessão não autenticada.',
  });
  if (auth.error) {
    return NextResponse.json({
      authenticated: false,
      user: null,
      isCollaborator: false,
    });
  }

  return NextResponse.json({
    authenticated: true,
    user: auth.user,
    isCollaborator: auth.user.role === 'team' || auth.user.role === 'admin',
  });
}

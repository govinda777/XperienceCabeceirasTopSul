import { NextResponse } from 'next/server';
import { resolveOrCreateUser } from '@/lib/neon';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const address = searchParams.get('address');
    if (!address) {
      return NextResponse.json({ error: 'address is required' }, { status: 400 });
    }
    const user = await resolveOrCreateUser({ thirdwebAddress: address });
    return NextResponse.json({
      user,
      isCollaborator: user.role === 'team' || user.role === 'admin',
    });
  } catch (err) {
    console.error('[GET /api/auth/role]', err);
    return NextResponse.json({ error: 'Failed to resolve user role' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body?.address) {
      return NextResponse.json({ error: 'address is required' }, { status: 400 });
    }
    const user = await resolveOrCreateUser({
      thirdwebAddress: String(body.address),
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

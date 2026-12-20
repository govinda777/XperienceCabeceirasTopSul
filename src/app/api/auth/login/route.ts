import { NextResponse } from 'next/server';
import { createAuth, type LoginPayload } from 'thirdweb/auth';
import { resolveOrCreateUser } from '@/lib/neon';
import { attachSessionCookie, signSessionToken } from '@/lib/session';
import { thirdwebClient } from '@/lib/thirdweb';

const EVM_ADDRESS_REGEX = /^0x[a-fA-F0-9]{40}$/;

function getAuthDomain(request: Request): string {
  const host = request.headers.get('host');
  if (host) return host;
  try {
    return new URL(request.url).host;
  } catch {
    return 'localhost:3000';
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const address = searchParams.get('address')?.trim();
    if (!address || !EVM_ADDRESS_REGEX.test(address)) {
      return NextResponse.json(
        { error: 'Endereço válido é obrigatório para iniciar o login.' },
        { status: 400 }
      );
    }

    const auth = createAuth({
      domain: getAuthDomain(request),
      client: thirdwebClient,
    });

    const payload = await auth.generatePayload({ address });
    return NextResponse.json({ payload });
  } catch (err) {
    console.error('[GET /api/auth/login]', err);
    return NextResponse.json({ error: 'Falha ao gerar desafio de login.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      payload?: LoginPayload;
      signature?: string;
      name?: string;
      email?: string;
      phone?: string;
    };

    if (!body?.payload || !body?.signature) {
      return NextResponse.json(
        { error: 'payload e signature são obrigatórios.' },
        { status: 400 }
      );
    }

    const auth = createAuth({
      domain: getAuthDomain(request),
      client: thirdwebClient,
    });

    const verified = await auth.verifyPayload({
      payload: body.payload,
      signature: body.signature,
    });

    if (!verified.valid) {
      return NextResponse.json(
        { error: 'Assinatura de autenticação inválida ou expirada.' },
        { status: 401 }
      );
    }

    const user = await resolveOrCreateUser({
      thirdwebAddress: verified.payload.address,
      name: body.name ? String(body.name) : undefined,
      email: body.email ? String(body.email) : undefined,
      phone: body.phone ? String(body.phone) : undefined,
    });

    const token = await signSessionToken({
      address: user.thirdwebAddress,
      userId: user.id,
    });

    const response = NextResponse.json({
      user,
      isCollaborator: user.role === 'team' || user.role === 'admin',
    });
    attachSessionCookie(response, token);
    return response;
  } catch (err) {
    console.error('[POST /api/auth/login]', err);
    return NextResponse.json({ error: 'Falha ao autenticar sessão.' }, { status: 500 });
  }
}

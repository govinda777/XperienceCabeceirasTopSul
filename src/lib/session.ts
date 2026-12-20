import { NextResponse } from 'next/server';
import { type AppUser, type UserRole, resolveOrCreateUser } from '@/lib/neon';

export const SESSION_COOKIE_NAME = 'cts_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24; // 24 hours

export interface SessionTokenPayload {
  sub: string;
  uid: string;
  iat: number;
  exp: number;
}

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(input: string): Uint8Array {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function getJwtSecret(): string {
  const envSecret = process.env.AUTH_JWT_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }
  if (process.env.NODE_ENV !== 'production') {
    return 'dev-only-cts-session-secret-change-me';
  }
  throw new Error('AUTH_JWT_SECRET não configurado em produção.');
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    textEncoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function signSessionToken(params: {
  address: string;
  userId: string;
  ttlSeconds?: number;
}): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const ttl = params.ttlSeconds ?? SESSION_TTL_SECONDS;
  const header = toBase64Url(textEncoder.encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
  const payload: SessionTokenPayload = {
    sub: params.address.trim().toLowerCase(),
    uid: params.userId,
    iat: now,
    exp: now + ttl,
  };
  const encodedPayload = toBase64Url(textEncoder.encode(JSON.stringify(payload)));
  const signingInput = `${header}.${encodedPayload}`;

  const key = await importHmacKey(getJwtSecret());
  const sigBuffer = await crypto.subtle.sign('HMAC', key, textEncoder.encode(signingInput));
  const signature = toBase64Url(new Uint8Array(sigBuffer));
  return `${signingInput}.${signature}`;
}

export async function verifySessionToken(token: string): Promise<SessionTokenPayload | null> {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [headerB64, payloadB64, sigB64] = parts;
    if (!headerB64 || !payloadB64 || !sigB64) return null;

    const key = await importHmacKey(getJwtSecret());
    const sigBytes = fromBase64Url(sigB64);
    const sigBuffer = sigBytes.buffer.slice(
      sigBytes.byteOffset,
      sigBytes.byteOffset + sigBytes.byteLength
    ) as ArrayBuffer;
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBuffer,
      textEncoder.encode(`${headerB64}.${payloadB64}`)
    );
    if (!valid) return null;

    const parsed = JSON.parse(
      textDecoder.decode(fromBase64Url(payloadB64))
    ) as Partial<SessionTokenPayload>;
    if (!parsed.sub || !parsed.uid || typeof parsed.exp !== 'number') {
      return null;
    }

    const now = Math.floor(Date.now() / 1000);
    if (parsed.exp <= now) return null;

    return {
      sub: String(parsed.sub).trim().toLowerCase(),
      uid: String(parsed.uid),
      iat: Number(parsed.iat || 0),
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

export function extractTokenFromRequest(request: Request): string | null {
  const authHeader = request.headers.get('authorization');
  if (authHeader?.toLowerCase().startsWith('bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }

  const cookieHeader = request.headers.get('cookie');
  if (!cookieHeader) return null;
  const cookies = cookieHeader.split(';');
  for (const part of cookies) {
    const eqIndex = part.indexOf('=');
    if (eqIndex === -1) continue;
    const name = part.slice(0, eqIndex).trim();
    if (name === SESSION_COOKIE_NAME) {
      return decodeURIComponent(part.slice(eqIndex + 1).trim());
    }
  }
  return null;
}

export function attachSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: '',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}

export async function requireSession(
  request: Request,
  options?: {
    allowedRoles?: UserRole[];
    unauthorizedMessage?: string;
    forbiddenMessage?: string;
  }
): Promise<
  | { user: AppUser; tokenPayload: SessionTokenPayload; error?: never }
  | { user?: never; tokenPayload?: never; error: NextResponse }
> {
  const token = extractTokenFromRequest(request);
  if (!token) {
    return {
      error: NextResponse.json(
        {
          status: 'error',
          error: options?.unauthorizedMessage || 'Autenticação obrigatória.',
          message: options?.unauthorizedMessage || 'Autenticação obrigatória.',
        },
        { status: 401 }
      ),
    };
  }

  const tokenPayload = await verifySessionToken(token);
  if (!tokenPayload) {
    return {
      error: NextResponse.json(
        {
          status: 'error',
          error: 'Sessão inválida ou expirada. Faça login novamente.',
          message: 'Sessão inválida ou expirada. Faça login novamente.',
        },
        { status: 401 }
      ),
    };
  }

  const user = await resolveOrCreateUser({ thirdwebAddress: tokenPayload.sub });
  if (options?.allowedRoles && !options.allowedRoles.includes(user.role)) {
    return {
      error: NextResponse.json(
        {
          status: 'error',
          error: options?.forbiddenMessage || 'Acesso restrito para o seu perfil.',
          message: options?.forbiddenMessage || 'Acesso restrito para o seu perfil.',
        },
        { status: 403 }
      ),
    };
  }

  return { user, tokenPayload };
}

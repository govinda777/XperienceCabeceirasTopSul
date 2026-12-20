import { type LoginPayload, signLoginPayload } from 'thirdweb/auth';
import type { Account } from 'thirdweb/wallets';

export type ClientUserRole = 'customer' | 'team' | 'admin';

export interface ClientSessionInfo {
  id: string;
  address: string;
  role: ClientUserRole;
  name: string;
  phone?: string;
  isCollaborator: boolean;
  addressStreet?: string;
  addressNumber?: string;
  addressComplement?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  zipCode?: string;
}

interface AuthResponsePayload {
  user?: {
    id: string;
    thirdwebAddress: string;
    role: ClientUserRole;
    name: string;
    phone?: string;
    addressStreet?: string;
    addressNumber?: string;
    addressComplement?: string;
    neighborhood?: string;
    city?: string;
    state?: string;
    zipCode?: string;
  };
  isCollaborator?: boolean;
}

function mapAuthResponse(data: AuthResponsePayload): ClientSessionInfo | null {
  if (!data?.user) return null;
  return {
    id: data.user.id,
    address: data.user.thirdwebAddress,
    role: data.user.role,
    name: data.user.name,
    phone: data.user.phone,
    isCollaborator: Boolean(data.isCollaborator),
    addressStreet: data.user.addressStreet,
    addressNumber: data.user.addressNumber,
    addressComplement: data.user.addressComplement,
    neighborhood: data.user.neighborhood,
    city: data.user.city,
    state: data.user.state,
    zipCode: data.user.zipCode,
  };
}

export async function syncAuthenticatedSession(
  account: Account,
  name?: string,
  phone?: string,
  email?: string
): Promise<ClientSessionInfo | null> {
  try {
    const existingRes = await fetch('/api/auth/session', {
      credentials: 'include',
      cache: 'no-store',
    });

    if (existingRes.ok) {
      const existingData = (await existingRes.json()) as AuthResponsePayload;
      const mapped = mapAuthResponse(existingData);
      if (mapped && mapped.address.toLowerCase() === account.address.toLowerCase()) {
        return mapped;
      }
    }

    const challengeRes = await fetch(
      `/api/auth/login?address=${encodeURIComponent(account.address)}`,
      { credentials: 'include', cache: 'no-store' }
    );
    if (!challengeRes.ok) return null;

    const { payload } = (await challengeRes.json()) as { payload?: LoginPayload };
    if (!payload) return null;

    const { signature } = await signLoginPayload({ account, payload });

    const loginRes = await fetch('/api/auth/login', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ payload, signature, name, phone, email }),
    });
    if (!loginRes.ok) return null;

    const loginData = (await loginRes.json()) as AuthResponsePayload;
    return mapAuthResponse(loginData);
  } catch {
    return null;
  }
}

export async function logoutSession(): Promise<void> {
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
    });
  } catch {
    // ignore network errors on logout
  }
}

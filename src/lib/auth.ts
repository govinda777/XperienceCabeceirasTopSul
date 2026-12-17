export type ClientUserRole = 'customer' | 'team' | 'admin';

export interface ClientSessionInfo {
  id: string;
  address: string;
  role: ClientUserRole;
  name: string;
  isCollaborator: boolean;
}

export async function fetchSessionRole(
  address: string,
  name?: string,
  phone?: string,
  email?: string
): Promise<ClientSessionInfo | null> {
  try {
    const res = await fetch('/api/auth/role', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ address, name, phone, email }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data?.user) return null;
    return {
      id: data.user.id,
      address: data.user.thirdwebAddress,
      role: data.user.role,
      name: data.user.name,
      isCollaborator: Boolean(data.isCollaborator),
    };
  } catch {
    return null;
  }
}

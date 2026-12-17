export type ClientUserRole = 'customer' | 'team' | 'admin';

export interface ClientSessionInfo {
  id: string;
  address: string;
  role: ClientUserRole;
  name: string;
  isCollaborator: boolean;
}

export function inferLocalRole(address: string): ClientUserRole {
  const normalized = address.trim().toLowerCase();
  const rawList = process.env.NEXT_PUBLIC_TEAM_ADDRESSES || '';
  const allowlist = rawList
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return allowlist.includes(normalized) ? 'team' : 'customer';
}

export async function fetchSessionRole(
  address: string,
  name?: string,
  phone?: string,
  email?: string
): Promise<ClientSessionInfo> {
  try {
    const res = await fetch('/api/auth/role', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ address, name, phone, email }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.user) {
        return {
          id: data.user.id,
          address: data.user.thirdwebAddress,
          role: data.user.role,
          name: data.user.name,
          isCollaborator: Boolean(data.isCollaborator),
        };
      }
    }
  } catch {
    // Fallback para exportação estática (GitHub Pages) onde rotas /api não existem
  }
  const role = inferLocalRole(address);
  return {
    id: address.trim().toLowerCase(),
    address: address.trim().toLowerCase(),
    role,
    name: name || (role === 'team' ? 'Colaborador Top Sul' : 'Cliente Top Sul'),
    isCollaborator: role === 'team' || role === 'admin',
  };
}

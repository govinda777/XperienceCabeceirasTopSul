'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ConnectButton,
  useActiveAccount,
  useActiveWallet,
  useDisconnect,
  useProfiles,
} from 'thirdweb/react';
import {
  Activity,
  ArrowLeft,
  ExternalLink,
  Lock,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  isThirdwebConfigured,
  thirdwebChain,
  thirdwebClient,
  thirdwebWallets,
} from '@/lib/thirdweb';
import { type ClientSessionInfo, type ClientUserRole, fetchSessionRole } from '@/lib/auth';

interface AdminUserRow {
  id: string;
  thirdwebAddress: string;
  role: ClientUserRole;
  name: string;
  email?: string;
  createdAt: string;
}

interface HealthSummary {
  status: 'healthy' | 'unhealthy';
  timestamp: string;
  checks: Record<string, { status: string; latencyMs?: number; detail: string }>;
}

const ROLE_LABELS: Record<ClientUserRole, string> = {
  customer: 'Cliente',
  team: 'Colaborador',
  admin: 'Administrador',
};

export default function AdminPortalPage() {
  const account = useActiveAccount();
  const activeWallet = useActiveWallet();
  const { disconnect } = useDisconnect();
  const { data: profiles } = useProfiles({ client: thirdwebClient });
  const profileDetails = profiles?.[0]?.details as
    | { name?: string; givenName?: string; email?: string }
    | undefined;
  const userEmail =
    profiles?.find((p) => 'email' in (p.details || {}))?.details?.email || null;
  const displayName =
    profileDetails?.name ||
    profileDetails?.givenName ||
    (userEmail ? userEmail.split('@')[0] : null);

  const [session, setSession] = useState<ClientSessionInfo | null>(null);
  const [checkingRole, setCheckingRole] = useState(false);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [savingUserId, setSavingUserId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [health, setHealth] = useState<HealthSummary | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [includeQuickNode, setIncludeQuickNode] = useState(false);

  useEffect(() => {
    let active = true;
    async function syncRole() {
      if (account?.address) {
        setCheckingRole(true);
        try {
          const resolved = await fetchSessionRole(
            account.address,
            displayName || undefined,
            undefined,
            userEmail || undefined
          );
          if (active) setSession(resolved);
        } finally {
          if (active) setCheckingRole(false);
        }
        return;
      }
      if (active) setSession(null);
    }
    syncRole();
    return () => {
      active = false;
    };
  }, [account?.address, displayName, userEmail]);

  const loadUsers = useCallback(async (actorAddress: string) => {
    setLoadingUsers(true);
    try {
      const res = await fetch('/api/admin/users', {
        headers: { 'x-user-address': actorAddress },
      });
      if (res.ok) {
        const data = (await res.json()) as { users?: AdminUserRow[] };
        setUsers(data.users || []);
      }
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  useEffect(() => {
    if (session?.role === 'admin') {
      void loadUsers(session.address);
    }
  }, [session, loadUsers]);

  async function handleRoleChange(userId: string, nextRole: ClientUserRole) {
    if (!session) return;
    setSavingUserId(userId);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-user-address': session.address,
        },
        body: JSON.stringify({
          actorAddress: session.address,
          userId,
          role: nextRole,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(data?.error || 'Não foi possível atualizar a permissão.');
        return;
      }
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role: nextRole } : u))
      );
      setFeedback(`Perfil de ${data.user?.name || 'usuário'} atualizado para ${ROLE_LABELS[nextRole]}.`);
    } finally {
      setSavingUserId(null);
    }
  }

  async function handleHealthCheck() {
    if (!session) return;
    setCheckingHealth(true);
    try {
      const url = includeQuickNode ? '/api/health?includeQuickNode=true' : '/api/health';
      const res = await fetch(url, {
        headers: { 'x-user-address': session.address },
      });
      const data = (await res.json()) as HealthSummary;
      setHealth(data);
    } finally {
      setCheckingHealth(false);
    }
  }

  const isAdmin = session?.role === 'admin';

  return (
    <div className="min-h-screen bg-areia-linho text-grafite-noturno">
      <header className="border-b border-areia-borda bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/interno"
              className="inline-flex items-center gap-1.5 rounded-full border border-areia-borda px-3 py-1.5 text-xs font-medium text-grafite-suave hover:bg-areia-linho"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Voltar ao Painel Colaborador
            </Link>
            <div>
              <h1 className="font-serif text-lg font-semibold text-grafite-noturno">
                Administração · Cabeceiras Top Sul
              </h1>
              <p className="text-[11px] text-madeira">
                Gestão de Permissões (RBAC), Saúde da Infraestrutura e Sanity Studio
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {isAdmin && (
              <Link
                href="/studio"
                className="inline-flex items-center gap-1.5 rounded-full border border-areia-borda bg-areia-linho px-3.5 py-1.5 text-xs font-medium text-grafite-noturno hover:bg-areia-suave"
              >
                <span>Sanity Studio</span>
                <ExternalLink className="h-3 w-3" />
              </Link>
            )}
            {session && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-grafite-noturno px-3 py-1.5 text-xs font-medium text-white">
                <ShieldCheck className="h-3.5 w-3.5 text-esmeralda-claro" />
                {ROLE_LABELS[session.role]} · {session.name}
              </span>
            )}
            {account ? (
              <button
                type="button"
                onClick={() => {
                  if (activeWallet) disconnect(activeWallet);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-areia-borda bg-white px-3.5 py-2 text-xs font-semibold text-grafite-suave transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sair</span>
              </button>
            ) : isThirdwebConfigured ? (
              <ConnectButton
                client={thirdwebClient}
                chain={thirdwebChain}
                wallets={thirdwebWallets}
                theme="light"
                connectButton={{ label: 'Entrar com E-mail' }}
              />
            ) : null}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
        {checkingRole ? (
          <div className="mx-auto max-w-md rounded-3xl border border-areia-borda bg-white p-8 text-center text-sm text-grafite-suave shadow-sm">
            Validando permissões de administrador...
          </div>
        ) : isAdmin && session ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-areia-borda bg-white p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-esmeralda-claro text-esmeralda">
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-serif text-xl font-semibold text-grafite-noturno">
                    Usuários & Permissões (RBAC)
                  </h2>
                  <p className="text-xs text-grafite-suave">
                    Defina quem acessa como Cliente, Colaborador (Kanban) ou Administrador.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-grafite-suave">
                  <input
                    type="checkbox"
                    checked={includeQuickNode}
                    onChange={(e) => setIncludeQuickNode(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-areia-borda text-esmeralda focus:ring-esmeralda"
                  />
                  <span>Incluir QuickNode RPC</span>
                </label>
                <button
                  type="button"
                  onClick={handleHealthCheck}
                  disabled={checkingHealth}
                  className="inline-flex items-center gap-1.5 rounded-full border border-areia-borda bg-areia-linho px-4 py-2 text-xs font-semibold text-grafite-noturno transition hover:bg-areia-suave disabled:opacity-60"
                >
                  <Activity className="h-4 w-4 text-esmeralda" />
                  {checkingHealth ? 'Verificando...' : 'Health Check Produção'}
                </button>
              </div>
            </div>

            {feedback && (
              <div className="rounded-xl border border-esmeralda/30 bg-esmeralda-claro/40 px-4 py-3 text-xs font-medium text-grafite-noturno">
                {feedback}
              </div>
            )}

            {health && (
              <div className="rounded-2xl border border-areia-borda bg-white p-4 shadow-sm">
                <div className="mb-3 flex items-center justify-between text-xs font-semibold">
                  <span>
                    Status Geral:{' '}
                    <span className={health.status === 'healthy' ? 'text-esmeralda' : 'text-red-700'}>
                      {health.status.toUpperCase()}
                    </span>
                  </span>
                  <span className="text-[11px] font-normal text-grafite-suave">
                    {new Date(health.timestamp).toLocaleString('pt-BR')}
                  </span>
                </div>
                <div className="grid gap-2 sm:grid-cols-4">
                  {Object.entries(health.checks).map(([service, info]) => (
                    <div
                      key={service}
                      className={`rounded-xl border p-3 text-xs ${
                        info.status === 'ok'
                          ? 'border-esmeralda/30 bg-esmeralda-claro/30'
                          : 'border-red-200 bg-red-50 text-red-900'
                      }`}
                    >
                      <div className="flex items-center justify-between font-semibold uppercase">
                        <span>{service}</span>
                        <span>{info.latencyMs !== undefined ? `${info.latencyMs}ms` : info.status}</span>
                      </div>
                      <p className="mt-1 text-[11px] opacity-80">{info.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="overflow-x-auto rounded-2xl border border-areia-borda bg-white shadow-sm">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-areia-borda bg-areia-linho/60 text-[11px] uppercase text-grafite-suave">
                  <tr>
                    <th className="px-4 py-3">Nome</th>
                    <th className="px-4 py-3">E-mail</th>
                    <th className="px-4 py-3">Identificador thirdweb</th>
                    <th className="px-4 py-3">Perfil (Role)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-areia-borda/70">
                  {loadingUsers ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-6 text-center text-grafite-suave">
                        Carregando usuários do Neon Postgres...
                      </td>
                    </tr>
                  ) : users.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-6 text-center text-grafite-suave">
                        Nenhum usuário cadastrado ainda.
                      </td>
                    </tr>
                  ) : (
                    users.map((u) => (
                      <tr key={u.id} className="hover:bg-areia-linho/30">
                        <td className="px-4 py-3 font-medium text-grafite-noturno">{u.name}</td>
                        <td className="px-4 py-3 text-grafite-suave">{u.email || '—'}</td>
                        <td className="px-4 py-3 font-mono text-[11px] text-grafite-suave">
                          {u.thirdwebAddress}
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={u.role}
                            disabled={savingUserId === u.id}
                            onChange={(e) => handleRoleChange(u.id, e.target.value as ClientUserRole)}
                            className="rounded-lg border border-areia-borda bg-areia-linho/50 px-2.5 py-1.5 text-xs font-medium text-grafite-noturno outline-none focus:border-esmeralda"
                          >
                            <option value="customer">Cliente</option>
                            <option value="team">Colaborador</option>
                            <option value="admin">Administrador</option>
                          </select>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        ) : session ? (
          <div className="mx-auto max-w-md rounded-3xl border border-amber-200 bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-serif text-2xl font-semibold text-grafite-noturno">
              Acesso exclusivo para Administradores
            </h2>
            <p className="mt-2 text-sm text-grafite-suave">
              Sua conta está identificada como <strong>{ROLE_LABELS[session.role]}</strong>.
            </p>
            <div className="mt-6 flex flex-col items-center gap-3">
              {session.isCollaborator && (
                <Link
                  href="/interno"
                  className="inline-flex items-center justify-center rounded-full bg-esmeralda px-6 py-2.5 text-xs font-semibold text-white hover:bg-esmeralda-hover"
                >
                  Voltar ao Painel Colaborador
                </Link>
              )}
              <Link
                href="/"
                className="text-xs font-medium text-grafite-suave hover:text-grafite-noturno"
              >
                Voltar à Vitrine
              </Link>
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-md rounded-3xl border border-areia-borda bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-esmeralda-claro text-esmeralda">
              <Lock className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-serif text-2xl font-semibold text-grafite-noturno">
              Área Administrativa
            </h2>
            <p className="mt-2 text-sm text-grafite-suave">
              Entre com seu e-mail autorizado para gerenciar permissões e monitorar o sistema.
            </p>
            <div className="mt-6 flex justify-center">
              {isThirdwebConfigured ? (
                <ConnectButton
                  client={thirdwebClient}
                  chain={thirdwebChain}
                  wallets={thirdwebWallets}
                  theme="light"
                  connectButton={{ label: 'Entrar com E-mail' }}
                />
              ) : (
                <p className="text-xs text-amber-800">Autenticação thirdweb não configurada.</p>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

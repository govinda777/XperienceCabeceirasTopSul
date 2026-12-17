'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ConnectButton,
  useActiveAccount,
  useActiveWallet,
  useDisconnect,
  useProfiles,
} from 'thirdweb/react';
import { ArrowLeft, Lock, LogOut, ShieldAlert, ShieldCheck } from 'lucide-react';
import { thirdwebChain, thirdwebClient, thirdwebWallets, isThirdwebConfigured } from '@/lib/thirdweb';
import { KanbanBoard } from '@/components/KanbanBoard';
import { type ClientSessionInfo, fetchSessionRole } from '@/lib/auth';

export default function InternalPortalPage() {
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

  const isCollaborator = Boolean(session?.isCollaborator);

  return (
    <div className="min-h-screen bg-areia-linho text-grafite-noturno">
      <header className="border-b border-areia-borda bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-areia-borda px-3 py-1.5 text-xs font-medium text-grafite-suave hover:bg-areia-linho"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Voltar ao site
            </Link>
            <div>
              <h1 className="font-serif text-lg font-semibold text-grafite-noturno">
                Painel Interno · Cabeceiras Top Sul
              </h1>
              <p className="text-[11px] text-madeira">
                Autenticação thirdweb + Validação de Perfil (Colaborador) + Kanban
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {session?.role === 'admin' && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 rounded-full bg-grafite-noturno px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-grafite-suave"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-esmeralda-claro" />
                Entrar como Admin
              </Link>
            )}
            {session && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-esmeralda-claro px-3 py-1.5 text-xs font-medium text-esmeralda">
                <ShieldCheck className="h-3.5 w-3.5" />
                {session.role === 'admin'
                  ? `Admin · ${session.name}`
                  : session.isCollaborator
                    ? `Colaborador · ${session.name}`
                    : `Cliente · ${session.name}`}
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
                connectModal={{
                  title: 'Painel Interno — Equipe Top Sul',
                  size: 'compact',
                }}
              />
            ) : null}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {checkingRole ? (
          <div className="mx-auto max-w-md rounded-3xl border border-areia-borda bg-white p-8 text-center text-sm text-grafite-suave shadow-sm">
            Validando permissões de acesso...
          </div>
        ) : isCollaborator && session ? (
          <KanbanBoard initialOrders={[]} actorAddress={session.address} />
        ) : session && !session.isCollaborator ? (
          <div className="mx-auto max-w-md rounded-3xl border border-amber-200 bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-serif text-2xl font-semibold text-grafite-noturno">
              Acesso exclusivo para Colaboradores
            </h2>
            <p className="mt-2 text-sm text-grafite-suave">
              Sua conta (<code>{session.address}</code>) está identificada com o perfil{' '}
              <strong>Cliente</strong>. Para acompanhar seu pedido, acesse a área do cliente.
            </p>
            <div className="mt-6 flex flex-col items-center gap-3">
              <Link
                href="/meus-pedidos"
                className="inline-flex items-center justify-center rounded-full bg-esmeralda px-6 py-3 text-sm font-semibold text-white transition hover:bg-esmeralda-hover"
              >
                Ir para Meus Pedidos
              </Link>
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-md rounded-3xl border border-areia-borda bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-areia-suave text-madeira">
              <Lock className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-serif text-2xl font-semibold text-grafite-noturno">
              Área Restrita da Equipe
            </h2>
            <p className="mt-2 text-sm text-grafite-suave">
              Conecte uma conta de <strong>colaborador</strong> via <strong>thirdweb</strong> para
              acessar o Kanban completo de leads, ordens de serviço e cálculo de rotas.
            </p>

            <div className="mt-6 flex flex-col items-center gap-3">
              {isThirdwebConfigured ? (
                <ConnectButton
                  client={thirdwebClient}
                  chain={thirdwebChain}
                  wallets={thirdwebWallets}
                  theme="light"
                  connectButton={{ label: 'Entrar com E-mail' }}
                  connectModal={{
                    title: 'Painel Interno — Equipe Top Sul',
                    size: 'compact',
                  }}
                />
              ) : (
                <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                  Configure <code>NEXT_PUBLIC_THIRDWEB_CLIENT_ID</code> e{' '}
                  <code>NEXT_PUBLIC_TEAM_ADDRESSES</code> no <code>.env.local</code> para habilitar
                  o login real via thirdweb.
                </p>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

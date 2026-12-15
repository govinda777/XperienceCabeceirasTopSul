'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ConnectButton, useActiveAccount } from 'thirdweb/react';
import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react';
import { thirdwebClient, isThirdwebConfigured } from '@/lib/thirdweb';
import { INITIAL_DEMO_ORDERS } from '@/lib/sanity';
import { KanbanBoard } from '@/components/KanbanBoard';

export default function InternalPortalPage() {
  const account = useActiveAccount();
  const [previewUnlocked, setPreviewUnlocked] = useState(false);

  const isAuthenticated = Boolean(account) || previewUnlocked;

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
                Autenticação thirdweb + Kanban de Produção & Roteirização
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isThirdwebConfigured ? (
              <ConnectButton client={thirdwebClient} theme="light" />
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-madeira-claro px-3 py-1.5 text-xs font-medium text-madeira">
                <ShieldCheck className="h-3.5 w-3.5" />
                Modo Pré-visualização Local
              </span>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {isAuthenticated ? (
          <KanbanBoard initialOrders={INITIAL_DEMO_ORDERS} />
        ) : (
          <div className="mx-auto max-w-md rounded-3xl border border-areia-borda bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-areia-suave text-madeira">
              <Lock className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-serif text-2xl font-semibold text-grafite-noturno">
              Área Restrita da Equipe
            </h2>
            <p className="mt-2 text-sm text-grafite-suave">
              Conecte sua conta via <strong>thirdweb</strong> para acessar o Kanban completo de produção,
              subetapas da fábrica e cálculo de rotas de instalação.
            </p>

            <div className="mt-6 flex flex-col items-center gap-3">
              {isThirdwebConfigured && <ConnectButton client={thirdwebClient} theme="light" />}
              {!isThirdwebConfigured && (
                <button
                  type="button"
                  onClick={() => setPreviewUnlocked(true)}
                  className="inline-flex items-center justify-center rounded-full bg-esmeralda px-6 py-3 text-sm font-semibold text-white transition hover:bg-esmeralda-hover"
                >
                  Entrar no Modo Demonstração do Kanban
                </button>
              )}
              <p className="text-[11px] text-grafite-suave">
                Configure <code>NEXT_PUBLIC_THIRDWEB_CLIENT_ID</code> no <code>.env.local</code> para login real.
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

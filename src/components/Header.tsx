'use client';

import Link from 'next/link';
import { LogOut, User } from 'lucide-react';
import {
  ConnectButton,
  useActiveAccount,
  useActiveWallet,
  useDisconnect,
  useProfiles,
} from 'thirdweb/react';
import { Logo } from '@/components/Logo';
import { isThirdwebConfigured, thirdwebChain, thirdwebClient, thirdwebWallets } from '@/lib/thirdweb';

function getDisplayName(
  profiles: ReturnType<typeof useProfiles>['data']
): { name: string; email?: string } {
  const details = profiles?.[0]?.details as
    | { name?: string; givenName?: string; email?: string }
    | undefined;
  const email = profiles?.find((p) => 'email' in (p.details || {}))?.details?.email;
  const rawName = details?.name || details?.givenName;
  if (rawName) return { name: rawName, email };
  if (email) {
    const localPart = email.split('@')[0] || email;
    const formatted = localPart.charAt(0).toUpperCase() + localPart.slice(1);
    return { name: formatted, email };
  }
  return { name: 'Minha Conta', email: undefined };
}

export function Header() {
  const account = useActiveAccount();
  const activeWallet = useActiveWallet();
  const { disconnect } = useDisconnect();
  const { data: profiles } = useProfiles({ client: thirdwebClient });

  const display = getDisplayName(profiles);

  return (
    <header className="sticky top-0 z-40 border-b border-areia-borda bg-areia-linho/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link href="/" aria-label="Cabeceiras Top Sul - Início">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-6 text-sm text-grafite-suave md:flex">
          <a href="#para-voce" className="transition hover:text-grafite-noturno">
            Para você
          </a>
          <a href="#projetos" className="transition hover:text-grafite-noturno">
            Projetos
          </a>
          <a href="#pre-orcamento" className="transition hover:text-grafite-noturno">
            Pré-Orçamento
          </a>
          <a href="#como-medir" className="transition hover:text-grafite-noturno">
            Como Medir
          </a>
          <a href="#combos" className="transition hover:text-grafite-noturno">
            Combos & Linhas
          </a>
        </nav>

        <div className="flex items-center gap-2">
          {account ? (
            <>
              <Link
                href="/meus-pedidos"
                className="hidden rounded-full border border-areia-borda bg-white px-3.5 py-2 text-xs font-medium text-grafite-noturno transition hover:bg-areia-suave sm:inline-flex"
              >
                Meus Pedidos
              </Link>
              <span
                title={display.email || display.name}
                className="inline-flex items-center gap-1.5 rounded-full border border-areia-borda bg-white px-3.5 py-2 text-xs font-medium text-grafite-noturno"
              >
                <User className="h-3.5 w-3.5 text-esmeralda" />
                <span className="max-w-[140px] truncate">{display.name}</span>
              </span>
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
            </>
          ) : (
            isThirdwebConfigured && (
              <ConnectButton
                client={thirdwebClient}
                chain={thirdwebChain}
                wallets={thirdwebWallets}
                theme="light"
                connectButton={{
                  label: 'Entrar',
                  className:
                    '!rounded-full !bg-esmeralda !px-5 !py-2 !text-xs sm:!text-sm !font-semibold !text-white !shadow-sm hover:!bg-esmeralda-hover',
                }}
                connectModal={{
                  title: 'Cabeceiras Top Sul — Entrar',
                  size: 'compact',
                }}
              />
            )
          )}
        </div>
      </div>
    </header>
  );
}

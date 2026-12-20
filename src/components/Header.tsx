'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronDown, LogOut, Menu, Package, User, X } from 'lucide-react';
import {
  ConnectButton,
  useActiveAccount,
  useActiveWallet,
  useDisconnect,
  useProfiles,
} from 'thirdweb/react';
import { Logo } from '@/components/Logo';
import { logoutSession } from '@/lib/auth';
import { isThirdwebConfigured, thirdwebClient, thirdwebWallets } from '@/lib/thirdweb';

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

const NAV_LINKS = [
  { href: '#para-voce', label: 'Para você' },
  { href: '#projetos', label: 'Projetos' },
  { href: '#pre-orcamento', label: 'Pré-Orçamento' },
  { href: '#como-medir', label: 'Como Medir' },
  { href: '#combos', label: 'Combos & Linhas' },
];

export function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const account = useActiveAccount();
  const activeWallet = useActiveWallet();
  const { disconnect } = useDisconnect();
  const { data: profiles } = useProfiles({ client: thirdwebClient });

  const display = getDisplayName(profiles);

  return (
    <header className="sticky top-0 z-40 border-b border-areia-borda bg-areia-linho/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3.5 sm:px-6">
        <Link href="/" aria-label="Cabeceiras Top Sul - Início" className="shrink-0">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-6 text-sm text-grafite-suave md:flex">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="transition hover:text-grafite-noturno"
            >
              {item.label}
            </a>
          ))}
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
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-menu"
                title={display.email || display.name}
                className="inline-flex items-center gap-1.5 rounded-full border border-areia-borda bg-white px-3 py-2 text-xs font-medium text-grafite-noturno transition hover:bg-areia-suave md:hidden"
              >
                <User className="h-3.5 w-3.5 shrink-0 text-esmeralda" />
                <span className="max-w-[110px] truncate sm:max-w-[140px]">
                  {display.name}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 text-grafite-suave transition-transform ${
                    mobileMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              <span
                title={display.email || display.name}
                className="hidden items-center gap-1.5 rounded-full border border-areia-borda bg-white px-3.5 py-2 text-xs font-medium text-grafite-noturno md:inline-flex"
              >
                <User className="h-3.5 w-3.5 text-esmeralda" />
                <span className="max-w-[140px] truncate">{display.name}</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  void logoutSession();
                  if (activeWallet) disconnect(activeWallet);
                }}
                className="hidden items-center gap-1.5 rounded-full border border-areia-borda bg-white px-3.5 py-2 text-xs font-semibold text-grafite-suave transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 sm:inline-flex"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sair</span>
              </button>
            </>
          ) : (
            isThirdwebConfigured && (
              <ConnectButton
                client={thirdwebClient}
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

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-menu"
            className="inline-flex items-center justify-center rounded-full border border-areia-borda bg-white p-2 text-grafite-noturno transition hover:bg-areia-suave md:hidden"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div
          id="mobile-menu"
          className="border-t border-areia-borda bg-areia-linho px-4 py-4 md:hidden"
        >
          {account && (
            <div className="mb-3 space-y-2 border-b border-areia-borda pb-3">
              <div className="px-2">
                <p className="truncate text-xs font-semibold text-grafite-noturno">
                  {display.name}
                </p>
                {display.email && (
                  <p className="truncate text-[11px] text-grafite-suave">{display.email}</p>
                )}
              </div>
              <Link
                href="/meus-pedidos"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 rounded-xl border border-areia-borda bg-white px-3.5 py-2.5 text-sm font-medium text-grafite-noturno transition hover:bg-areia-suave"
              >
                <Package className="h-4 w-4 text-esmeralda" />
                <span>Meus Pedidos</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  void logoutSession();
                  if (activeWallet) disconnect(activeWallet);
                }}
                className="flex w-full items-center gap-2 rounded-xl border border-areia-borda bg-white px-3.5 py-2.5 text-sm font-semibold text-grafite-suave transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
              >
                <LogOut className="h-4 w-4" />
                <span>Sair</span>
              </button>
            </div>
          )}

          <nav aria-label="Menu mobile" className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-grafite-suave transition hover:bg-areia-suave hover:text-grafite-noturno"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}

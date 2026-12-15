import Link from 'next/link';
import { MessageCircle } from 'lucide-react';
import { buildWhatsAppUrl } from '@/lib/utils';

export function Header() {
  const quickWhatsApp = buildWhatsAppUrl(
    'Olá! Vim pelo novo site da Cabeceiras Top Sul e gostaria de tirar uma dúvida sobre um projeto.'
  );

  return (
    <header className="sticky top-0 z-40 border-b border-areia-borda bg-areia-linho/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <Link href="/" className="flex flex-col">
          <span className="font-serif text-xl font-semibold tracking-tight text-grafite-noturno">
            Cabeceiras Top Sul
          </span>
          <span className="text-[11px] uppercase tracking-[0.18em] text-madeira">
            Sob Medida Inteligente · SP
          </span>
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

        <div className="flex items-center gap-2.5">
          <a
            href={quickWhatsApp}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-esmeralda px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-esmeralda-hover sm:text-sm"
          >
            <MessageCircle className="h-4 w-4" />
            <span>WhatsApp</span>
          </a>
        </div>
      </div>
    </header>
  );
}

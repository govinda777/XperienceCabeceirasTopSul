import type { Metadata } from 'next';
import { Inter, Playfair_Display } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/Providers';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
});

export const metadata: Metadata = {
  title: 'Cabeceiras Top Sul | Sob Medida Inteligente em São Paulo',
  description:
    'Cabeceiras estofadas, cortinas sob medida e Combo Quarto Pronto com pré-orçamento guiado em 1 minuto, entrega e instalação própria em São Paulo.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${playfair.variable}`}>
      <body className="font-sans bg-areia-linho text-grafite-noturno antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

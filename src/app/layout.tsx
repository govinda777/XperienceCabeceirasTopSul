import type { Metadata } from 'next';
import { Inter, Playfair_Display } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/Providers';
import { ConsentAndTracking } from '@/components/ConsentAndTracking';
import { fetchSiteSettings } from '@/lib/sanity';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await fetchSiteSettings();

  return {
    title: settings.seoTitle,
    description: settings.seoDescription,
    keywords: settings.seoKeywords,
    alternates: {
      canonical: settings.canonicalUrl,
    },
    verification: {
      google: 'Y3cO1FLjERtRvoFKZejbqLhsAVRK1KSsdmx58kSd_4w',
    },
    openGraph: {
      title: settings.seoTitle,
      description: settings.seoDescription,
      url: settings.canonicalUrl,
      siteName: 'Cabeceiras Top Sul',
      locale: 'pt_BR',
      type: 'website',
      images: settings.ogImageUrl ? [{ url: settings.ogImageUrl }] : [],
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${playfair.variable}`}>
      <body className="font-sans bg-areia-linho text-grafite-noturno antialiased">
        <Providers>
          {children}
          <ConsentAndTracking />
        </Providers>
      </body>
    </html>
  );
}

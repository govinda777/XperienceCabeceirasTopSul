import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  Award,
  Check,
  MessageCircle,
  PlayCircle,
  ShieldCheck,
  Smartphone,
  Star,
} from 'lucide-react';
import { Header } from '@/components/Header';
import { CookiePreferencesButton } from '@/components/ConsentAndTracking';
import { Logo } from '@/components/Logo';
import { PreServiceFlow } from '@/components/PreServiceFlow';
import {
  CurtainArchPattern,
  EditorialDivider,
  HeroBackdrop,
  OrganicWaveBackdrop,
  UpholsteryPattern,
} from '@/components/Decorations';
import {
  ArchitectBlueprintSvg,
  BedroomComboSvg,
  MeasureGuideSvg,
  ModularExpressSvg,
} from '@/components/Illustrations';
import { fetchSiteSettings } from '@/lib/sanity';
import { getGoogleReviews } from '@/lib/google-reviews';
import { withBasePath } from '@/lib/utils';

export default async function HomePage() {
  const [settings, googleReviews] = await Promise.all([
    fetchSiteSettings(),
    getGoogleReviews(),
  ]);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'HomeAndConstructionBusiness',
    name: 'Cabeceiras Top Sul Ltda.',
    url: settings.canonicalUrl || 'https://www.cabeceirastopsul.xperiencehubs.com',
    telephone: `+${settings.whatsappNumber}`,
    taxID: '49.038.517/0001-69',
    priceRange: '$$',
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'São Paulo',
      addressRegion: 'SP',
      addressCountry: 'BR',
    },
    areaServed: ['São Paulo', 'Grande São Paulo', 'ABC Paulista'],
    ...(googleReviews.rating && googleReviews.totalReviews
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: googleReviews.rating,
            reviewCount: googleReviews.totalReviews,
          },
        }
      : {}),
  };

  return (
    <div className="min-h-screen bg-areia-linho text-grafite-noturno">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Header />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <HeroBackdrop />
        <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 sm:pt-20">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-areia-borda bg-white px-3.5 py-1.5 text-xs font-medium text-grafite-suave">
              <Award className="h-4 w-4 text-madeira" />
              <span>{settings.heroBadge}</span>
            </div>

            <h1 className="font-serif text-4xl font-semibold leading-tight tracking-tight text-grafite-noturno sm:text-5xl">
              {settings.heroHeadline}
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-grafite-suave sm:text-lg">
              {settings.heroSubheadline}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="#pre-orcamento"
                className="inline-flex items-center gap-2 rounded-full bg-grafite-noturno px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-grafite-suave"
              >
                <span>Montar pré-orçamento (1 min)</span>
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="#pre-orcamento"
                className="inline-flex items-center gap-2 rounded-full bg-esmeralda px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-esmeralda-hover"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Falar no WhatsApp</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-3xl border border-areia-borda bg-white p-3 shadow-sm">
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl">
                <Image
                  src={withBasePath(settings.heroImageUrl)}
                  alt={settings.heroCaption}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-grafite-noturno/85 via-grafite-noturno/40 to-transparent p-5 text-white">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-areia-suave">
                    Instalação Real · Top Sul
                  </p>
                  <p className="mt-1 font-serif text-lg font-medium">
                    {settings.heroCaption}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
        </div>
      </section>

      {/* Para quem é */}
      <section id="para-voce" className="border-y border-areia-borda bg-white/70 py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-8 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-madeira">É para você</p>
            <h2 className="mt-1 font-serif text-3xl font-semibold text-grafite-noturno">
              Atendimento pensado para cada momento do seu lar
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            <div className="rounded-2xl border border-areia-borda bg-areia-linho/60 p-6">
              <BedroomComboSvg />
              <h3 className="mt-4 font-serif text-xl font-semibold">Mudança ou Reforma</h3>
              <p className="mt-2 text-sm leading-relaxed text-grafite-suave">
                Combo completo de cabeceira + cortina com harmonia de tecidos e instalação em visita única.
              </p>
            </div>
            <div className="rounded-2xl border border-areia-borda bg-areia-linho/60 p-6">
              <ModularExpressSvg />
              <h3 className="mt-4 font-serif text-xl font-semibold">Renovação Rápida</h3>
              <p className="mt-2 text-sm leading-relaxed text-grafite-suave">
                Cabeceira modular slim, Linha Express ou revitalização com prazo reduzido e sem sujeira.
              </p>
            </div>
            <div className="rounded-2xl border border-areia-borda bg-areia-linho/60 p-6">
              <ArchitectBlueprintSvg />
              <h3 className="mt-4 font-serif text-xl font-semibold">Arquitetos e Designers</h3>
              <p className="mt-2 text-sm leading-relaxed text-grafite-suave">
                Suporte técnico direto, envio de amostras físicas e execução fiel às medidas do projeto.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Galeria de Projetos Reais */}
      <section id="projetos" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-madeira">
              Portfólio Real
            </p>
            <h2 className="mt-1 font-serif text-3xl font-semibold text-grafite-noturno">
              Projetos instalados e acabamento nos detalhes
            </h2>
          </div>
          <a href="#pre-orcamento" className="text-sm font-semibold text-esmeralda hover:underline">
            Quero um projeto assim →
          </a>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {settings.galleryProjects.map((item) => (
            <div
              key={item.title}
              className="group overflow-hidden rounded-3xl border border-areia-borda bg-white shadow-sm"
            >
              <div className="relative aspect-[4/5] w-full overflow-hidden">
                <Image
                  src={withBasePath(item.imageUrl)}
                  alt={item.title}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover transition duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-4">
                <span className="inline-block rounded-full bg-areia-linho px-2.5 py-0.5 text-[11px] font-semibold text-madeira">
                  {item.tag}
                </span>
                <h3 className="mt-2 font-serif text-lg font-semibold text-grafite-noturno">
                  {item.title}
                </h3>
              </div>
            </div>
          ))}
        </div>
      </section>

      <EditorialDivider />

      {/* Fluxo de Pré-Atendimento Guiado */}
      <section id="pre-orcamento" className="relative overflow-hidden py-16">
        <UpholsteryPattern />
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
          <PreServiceFlow />
        </div>
      </section>

      {/* Como Medir + Apps AR + Vídeos */}
      <section id="como-medir" className="relative overflow-hidden border-y border-areia-borda bg-areia-suave/60 py-16">
        <OrganicWaveBackdrop />
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
            <div className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-widest text-madeira">
                Zero Erro de Medida
              </p>
              <h2 className="font-serif text-3xl font-semibold text-grafite-noturno">
                Como medir seu quarto em menos de 2 minutos
              </h2>
              <p className="text-sm leading-relaxed text-grafite-suave">
                Você não precisa esperar uma visita presencial só para tirar medidas simples. Use sua trena ou
                um aplicativo de Realidade Aumentada no celular e siga nosso vídeo curto de orientação:
              </p>
              <div className="grid gap-3 pt-2 sm:grid-cols-2">
                <div className="rounded-2xl border border-areia-borda bg-white p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Smartphone className="h-4 w-4 text-esmeralda" />
                    <span>iPhone (iOS)</span>
                  </div>
                  <p className="mt-1 text-xs text-grafite-suave">
                    Use o app nativo <strong>Medida (Apple Measure)</strong> para medir largura e altura da cama.
                  </p>
                </div>
                <div className="rounded-2xl border border-areia-borda bg-white p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Smartphone className="h-4 w-4 text-esmeralda" />
                    <span>Android</span>
                  </div>
                  <p className="mt-1 text-xs text-grafite-suave">
                    Use <strong>AR Ruler</strong> ou <strong>CamToPlan</strong> e fotografe a parede inteira.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-4 rounded-3xl border border-areia-borda bg-white p-6 shadow-sm">
              <MeasureGuideSvg />
              <div className="flex items-center gap-3 rounded-2xl bg-grafite-noturno p-4 text-white">
                <PlayCircle className="h-8 w-8 shrink-0 text-esmeralda" />
                <div>
                  <p className="font-serif text-sm font-medium">
                    Vídeo Guia (1 min): Largura, Altura & Tomadas
                  </p>
                  <p className="mt-0.5 text-[11px] text-areia-suave/80">
                    Mostramos exatamente de qual ponto medir e como registrar a textura dos tecidos.
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs text-grafite-suave">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-esmeralda" />
                  Kit de Amostras Físicas disponível (valor descontado no pedido)
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Combos e Linhas */}
      <section id="combos" className="relative overflow-hidden py-16">
        <CurtainArchPattern />
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-madeira">Portfólio</p>
            <h2 className="mt-1 font-serif text-3xl font-semibold text-grafite-noturno">
              Combos e linhas para cada necessidade
            </h2>
          </div>
          <a href="#pre-orcamento" className="text-sm font-semibold text-esmeralda hover:underline">
            Simular no pré-orçamento →
          </a>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {settings.combos.map((combo) => (
            <div
              key={combo.title}
              className="flex flex-col justify-between overflow-hidden rounded-3xl border border-areia-borda bg-white shadow-sm"
            >
              <div>
                <div className="relative aspect-[4/3] w-full overflow-hidden">
                  <Image
                    src={withBasePath(combo.imageUrl)}
                    alt={combo.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover"
                  />
                </div>
                <div className="p-6 pb-0">
                  <span className="inline-block rounded-full bg-madeira-claro px-3 py-1 text-[11px] font-semibold text-madeira">
                    {combo.badge}
                  </span>
                  <h3 className="mt-3 font-serif text-2xl font-semibold text-grafite-noturno">
                    {combo.title}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-esmeralda">{combo.subtitle}</p>
                  <p className="mt-3 text-sm leading-relaxed text-grafite-suave">
                    {combo.description}
                  </p>
                </div>
              </div>

              <ul className="m-6 mt-5 space-y-2 border-t border-areia-borda pt-4 text-xs text-grafite-noturno">
                {combo.highlights.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-esmeralda" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        </div>
      </section>

      {/* Avaliações */}
      <section id="avaliacoes" className="relative overflow-hidden border-t border-areia-borda bg-white/80 py-16">
        <OrganicWaveBackdrop />
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-madeira">
                Prova Real · Google Maps
              </p>
              <h2 className="mt-1 font-serif text-3xl font-semibold text-grafite-noturno">
                Quem já transformou o quarto recomenda
              </h2>
              <p className="mt-2 text-sm text-grafite-suave">
                Nota <strong>{googleReviews.rating.toFixed(1)}</strong> de 5 ({googleReviews.totalReviews}+ avaliações reais no Google).
              </p>
            </div>
            <a
              href={googleReviews.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-areia-borda bg-areia-linho px-4 py-2 text-xs font-semibold text-grafite-noturno transition hover:border-madeira hover:bg-areia-suave"
            >
              <span>Ver todas no Google Maps</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {googleReviews.reviews.map((review) => (
              <div key={review.name} className="rounded-2xl border border-areia-borda bg-areia-linho/60 p-6">
                <div className="flex gap-1 text-madeira">
                  {Array.from({ length: Math.round(review.rating) }).map((_, idx) => (
                    <Star key={idx} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <p className="mt-3 text-sm leading-relaxed text-grafite-noturno">“{review.text}”</p>
                <div className="mt-4 flex items-center justify-between text-xs text-grafite-suave">
                  <span className="font-semibold">{review.name}</span>
                  {review.relativeTime && <span>{review.relativeTime}</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-areia-borda bg-grafite-noturno py-10 text-areia-linho">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6">
          <div>
            <Logo variant="dark" />
            <p className="mt-3 text-xs text-areia-suave/75">
              {settings.companyFooter}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <Link
              href="/politica-de-privacidade"
              className="text-areia-suave/80 underline-offset-4 transition hover:text-white hover:underline"
            >
              Privacidade (LGPD)
            </Link>
            <Link
              href="/termos"
              className="text-areia-suave/80 underline-offset-4 transition hover:text-white hover:underline"
            >
              Termos e Políticas
            </Link>
            <CookiePreferencesButton />
            <a
              href="#pre-orcamento"
              className="rounded-full bg-esmeralda px-4 py-2 font-semibold text-white hover:bg-esmeralda-hover"
            >
              Falar no WhatsApp
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

import Image from 'next/image';
import {
  ArrowRight,
  Award,
  Check,
  Clock,
  Layers,
  MessageCircle,
  PackageCheck,
  PlayCircle,
  ShieldCheck,
  Smartphone,
  Star,
} from 'lucide-react';
import { Header } from '@/components/Header';
import { PreServiceFlow } from '@/components/PreServiceFlow';
import { buildWhatsAppUrl } from '@/lib/utils';
import { fetchSiteSettings } from '@/lib/sanity';

const REVIEWS = [
  {
    name: 'Camila S. · Moema',
    text: 'Atendimento super próximo do início ao fim. O recorte da tomada ficou perfeito e a instalação foi limpa e rápida.',
  },
  {
    name: 'Rodrigo & Ana · Vila Mariana',
    text: 'Fechamos o combo de cabeceira em linho com cortina blackout. Transformou o quarto em um refúgio aconchegante.',
  },
  {
    name: 'Arq. Juliana M. · Pinheiros',
    text: 'Parceria confiável para meus projetos. Cumprem o prazo combinado e os tecidos têm acabamento impecável.',
  },
];

export default async function HomePage() {
  const settings = await fetchSiteSettings();
  const whatsappDirect = buildWhatsAppUrl(
    'Olá! Gostaria de falar com um especialista da Cabeceiras Top Sul.'
  );

  return (
    <div className="min-h-screen bg-areia-linho text-grafite-noturno">
      <Header />

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 sm:pt-20">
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
                href={whatsappDirect}
                target="_blank"
                rel="noopener noreferrer"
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
                  src={settings.heroImageUrl}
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
              <PackageCheck className="h-6 w-6 text-madeira" />
              <h3 className="mt-4 font-serif text-xl font-semibold">Mudança ou Reforma</h3>
              <p className="mt-2 text-sm leading-relaxed text-grafite-suave">
                Combo completo de cabeceira + cortina com harmonia de tecidos e instalação em visita única.
              </p>
            </div>
            <div className="rounded-2xl border border-areia-borda bg-areia-linho/60 p-6">
              <Clock className="h-6 w-6 text-madeira" />
              <h3 className="mt-4 font-serif text-xl font-semibold">Renovação Rápida</h3>
              <p className="mt-2 text-sm leading-relaxed text-grafite-suave">
                Cabeceira modular slim, Linha Express ou revitalização com prazo reduzido e sem sujeira.
              </p>
            </div>
            <div className="rounded-2xl border border-areia-borda bg-areia-linho/60 p-6">
              <Layers className="h-6 w-6 text-madeira" />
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
                  src={item.imageUrl}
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

      {/* Fluxo de Pré-Atendimento Guiado */}
      <section id="pre-orcamento" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <PreServiceFlow />
      </section>

      {/* Como Medir + Apps AR + Vídeos */}
      <section id="como-medir" className="border-y border-areia-borda bg-areia-suave/60 py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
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

            <div className="rounded-3xl border border-areia-borda bg-white p-6 shadow-sm">
              <div className="flex aspect-video flex-col items-center justify-center rounded-2xl bg-grafite-noturno/95 p-6 text-center text-white">
                <PlayCircle className="h-12 w-12 text-esmeralda" />
                <p className="mt-3 font-serif text-lg font-medium">
                  Vídeo Guia (1 min): Largura, Altura & Tomadas
                </p>
                <p className="mt-1 max-w-sm text-xs text-areia-suave/80">
                  Mostramos exatamente de qual ponto medir até onde encostar a trena e como registrar a textura dos tecidos.
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between text-xs text-grafite-suave">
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
      <section id="combos" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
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
                    src={combo.imageUrl}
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
      </section>

      {/* Avaliações */}
      <section id="avaliacoes" className="border-t border-areia-borda bg-white/80 py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-8 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-madeira">Prova Real</p>
            <h2 className="mt-1 font-serif text-3xl font-semibold text-grafite-noturno">
              Quem já transformou o quarto recomenda
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {REVIEWS.map((review) => (
              <div key={review.name} className="rounded-2xl border border-areia-borda bg-areia-linho/60 p-6">
                <div className="flex gap-1 text-madeira">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star key={star} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <p className="mt-3 text-sm leading-relaxed text-grafite-noturno">“{review.text}”</p>
                <p className="mt-4 text-xs font-semibold text-grafite-suave">{review.name}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-areia-borda bg-grafite-noturno py-10 text-areia-linho">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6">
          <div>
            <p className="font-serif text-lg font-semibold">Cabeceiras Top Sul Ltda.</p>
            <p className="mt-1 text-xs text-areia-suave/75">
              {settings.companyFooter}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <a
              href={whatsappDirect}
              target="_blank"
              rel="noopener noreferrer"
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

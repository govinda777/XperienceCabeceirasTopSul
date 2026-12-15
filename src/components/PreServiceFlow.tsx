'use client';

import { useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  PlugZap,
  Ruler,
  Sparkles,
} from 'lucide-react';
import { buildWhatsAppUrl, cn } from '@/lib/utils';

type ProfileOption = 'Mudança ou Reforma Completa' | 'Renovação Rápida da Cama' | 'Arquiteto ou Designer';
type BedOption = 'Solteiro (88 cm)' | 'Casal (138 cm)' | 'Queen (158 cm)' | 'King (193 cm)' | 'Parede Inteira';
type LineOption = 'Start / Padrão' | 'Intermediária / Maior Durabilidade' | 'Sofisticação / Luxo Silencioso';

const PROFILES: { title: ProfileOption; desc: string }[] = [
  {
    title: 'Mudança ou Reforma Completa',
    desc: 'Quero combinar cabeceira + cortina com entrega e instalação em visita única.',
  },
  {
    title: 'Renovação Rápida da Cama',
    desc: 'Busco uma cabeceira modular, Linha Express ou revitalização com prazo ágil.',
  },
  {
    title: 'Arquiteto ou Designer',
    desc: 'Preciso de atendimento técnico, amostras e execução fiel ao projeto.',
  },
];

const BED_SIZES: BedOption[] = [
  'Solteiro (88 cm)',
  'Casal (138 cm)',
  'Queen (158 cm)',
  'King (193 cm)',
  'Parede Inteira',
];

const MATERIAL_LINES: { name: LineOption; detail: string }[] = [
  { name: 'Start / Padrão', detail: 'Excelente custo-benefício com espuma e estrutura de qualidade.' },
  { name: 'Intermediária / Maior Durabilidade', detail: 'Tecidos de alta resistência ao uso diário e fácil limpeza.' },
  { name: 'Sofisticação / Luxo Silencioso', detail: 'Acabamento editorial em Linho Rústico, Bouclé ou Veludo.' },
];

const FABRICS = ['Linho Rústico', 'Bouclé', 'Suede', 'Veludo'];
const COLORS = ['Areia Linho', 'Off-White', 'Bege / Fendi', 'Grafite Noturno', 'Verde Oliva'];
const ZONES = ['Zona Sul', 'Zona Oeste', 'Centro', 'Zona Leste', 'Zona Norte', 'ABC / Grande SP'];

export function PreServiceFlow() {
  const [step, setStep] = useState(1);
  const [profile, setProfile] = useState<ProfileOption>('Mudança ou Reforma Completa');
  const [bedSize, setBedSize] = useState<BedOption>('Queen (158 cm)');
  const [wallWidth, setWallWidth] = useState('280');
  const [hasOutlets, setHasOutlets] = useState<'Sim' | 'Não'>('Sim');
  const [materialLine, setMaterialLine] = useState<LineOption>('Intermediária / Maior Durabilidade');
  const [fabric, setFabric] = useState('Linho Rústico');
  const [color, setColor] = useState('Areia Linho');
  const [wantCurtainCombo, setWantCurtainCombo] = useState(true);
  const [wantSampleKit, setWantSampleKit] = useState(false);
  const [neighborhood, setNeighborhood] = useState('');
  const [zone, setZone] = useState('Zona Sul');
  const [customerName, setCustomerName] = useState('');
  const [leadSaved, setLeadSaved] = useState(false);

  async function handleCaptureLead() {
    try {
      const profileMap: Record<ProfileOption, 'reforma_completa' | 'renovacao_rapida' | 'arquiteto_designer'> = {
        'Mudança ou Reforma Completa': 'reforma_completa',
        'Renovação Rápida da Cama': 'renovacao_rapida',
        'Arquiteto ou Designer': 'arquiteto_designer',
      };
      await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName || 'Visitante do Site',
          profile: profileMap[profile],
          productSummary: `${materialLine}${wantCurtainCombo ? ' + Combo Quarto Pronto' : ''}`,
          bedSize: `${bedSize}${wallWidth ? ` · Parede ${wallWidth} cm` : ''}`,
          fabricChoice: `${fabric} — ${color}`,
          hasOutlets: hasOutlets === 'Sim',
          neighborhood: neighborhood || 'A informar',
          regionZone: zone,
          notes: wantSampleKit ? 'Solicitou Kit de Amostras Físicas' : undefined,
        }),
      });
      setLeadSaved(true);
    } catch {
      // Não bloqueia o redirecionamento para o WhatsApp
    }
  }

  const summaryText = [
    'Olá, equipe Cabeceiras Top Sul! Fiz meu pré-atendimento pelo site:',
    '',
    `*Nome:* ${customerName || 'Não informado'}`,
    `*Objetivo:* ${profile}`,
    `*Tamanho da cama:* ${bedSize}`,
    `*Largura estimada da parede:* ${wallWidth ? `${wallWidth} cm` : 'A confirmar'}`,
    `*Tomadas/interruptores na parede:* ${hasOutlets}`,
    `*Linha de material:* ${materialLine}`,
    `*Tecido e cor:* ${fabric} — ${color}`,
    `*Combo Cabeceira + Cortina:* ${wantCurtainCombo ? 'Sim, quero avaliar' : 'Somente cabeceira'}`,
    `*Kit de Amostras Físicas:* ${wantSampleKit ? 'Tenho interesse' : 'Não precisa agora'}`,
    `*Região / Bairro:* ${neighborhood || 'A informar'} (${zone})`,
    '',
    'Vou enviar também a foto da minha parede inteira com a cama no lugar!',
  ].join('\n');

  const whatsappUrl = buildWhatsAppUrl(summaryText);

  return (
    <div className="rounded-3xl border border-areia-borda bg-white p-6 shadow-sm sm:p-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-areia-borda pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-esmeralda-claro px-3 py-1 text-xs font-medium text-esmeralda">
            <Sparkles className="h-3.5 w-3.5" />
            Pré-Atendimento Guiado (~1 min)
          </span>
          <h3 className="mt-2 font-serif text-2xl font-semibold text-grafite-noturno">
            Monte seu pré-orçamento sem atrito
          </h3>
        </div>
        <div className="flex items-center gap-2 text-xs font-medium text-grafite-suave">
          {[1, 2, 3, 4].map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setStep(item)}
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded-full border transition',
                step === item
                  ? 'border-grafite-noturno bg-grafite-noturno text-white'
                  : step > item
                    ? 'border-esmeralda bg-esmeralda-claro text-esmeralda'
                    : 'border-areia-borda bg-areia-linho text-grafite-suave'
              )}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {step === 1 && (
        <div className="space-y-4">
          <p className="text-sm font-medium text-grafite-noturno">
            1. Qual cenário melhor descreve o seu momento?
          </p>
          <div className="grid gap-3 md:grid-cols-3">
            {PROFILES.map((item) => (
              <button
                key={item.title}
                type="button"
                onClick={() => setProfile(item.title)}
                className={cn(
                  'rounded-2xl border p-4 text-left transition',
                  profile === item.title
                    ? 'border-esmeralda bg-esmeralda-claro/50 ring-1 ring-esmeralda'
                    : 'border-areia-borda bg-areia-linho/50 hover:border-madeira'
                )}
              >
                <div className="font-semibold text-grafite-noturno">{item.title}</div>
                <p className="mt-1.5 text-xs leading-relaxed text-grafite-suave">{item.desc}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-5">
          <div>
            <p className="mb-2.5 flex items-center gap-2 text-sm font-medium text-grafite-noturno">
              <Ruler className="h-4 w-4 text-madeira" />
              2. Tamanho da cama e medidas da parede
            </p>
            <div className="flex flex-wrap gap-2">
              {BED_SIZES.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setBedSize(size)}
                  className={cn(
                    'rounded-full border px-4 py-2 text-xs font-medium transition',
                    bedSize === size
                      ? 'border-grafite-noturno bg-grafite-noturno text-white'
                      : 'border-areia-borda bg-areia-linho text-grafite-noturno hover:border-madeira'
                  )}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-grafite-suave">
                Largura aproximada da parede (cm)
              </label>
              <input
                type="number"
                value={wallWidth}
                onChange={(e) => setWallWidth(e.target.value)}
                placeholder="Ex: 280"
                className="w-full rounded-xl border border-areia-borda bg-areia-linho/40 px-3.5 py-2.5 text-sm text-grafite-noturno outline-none focus:border-esmeralda"
              />
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-grafite-suave">
                <PlugZap className="h-3.5 w-3.5 text-madeira" />
                Há tomadas ou interruptores na parede?
              </label>
              <div className="flex gap-2">
                {(['Sim', 'Não'] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setHasOutlets(opt)}
                    className={cn(
                      'flex-1 rounded-xl border py-2.5 text-sm font-medium transition',
                      hasOutlets === opt
                        ? 'border-esmeralda bg-esmeralda-claro text-esmeralda'
                        : 'border-areia-borda bg-areia-linho/40 text-grafite-suave'
                    )}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <p className="rounded-xl bg-madeira-claro px-4 py-3 text-xs text-grafite-noturno">
            <strong>Checklist anti-erro:</strong> após clicar em enviar para o WhatsApp, mande também uma
            <strong> foto da parede inteira com a cama no lugar</strong>. Fazemos recortes embutidos sob medida para suas tomadas.
          </p>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-5">
          <div>
            <p className="mb-2.5 text-sm font-medium text-grafite-noturno">
              3. Escolha sua linha de material, tecido e cor
            </p>
            <div className="grid gap-3 md:grid-cols-3">
              {MATERIAL_LINES.map((line) => (
                <button
                  key={line.name}
                  type="button"
                  onClick={() => setMaterialLine(line.name)}
                  className={cn(
                    'rounded-2xl border p-3.5 text-left transition',
                    materialLine === line.name
                      ? 'border-esmeralda bg-esmeralda-claro/50 ring-1 ring-esmeralda'
                      : 'border-areia-borda bg-areia-linho/40 hover:border-madeira'
                  )}
                >
                  <div className="text-sm font-semibold text-grafite-noturno">{line.name}</div>
                  <p className="mt-1 text-xs text-grafite-suave">{line.detail}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <span className="mb-2 block text-xs font-medium text-grafite-suave">Tecido preferido</span>
              <div className="flex flex-wrap gap-2">
                {FABRICS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setFabric(item)}
                    className={cn(
                      'rounded-full border px-3.5 py-1.5 text-xs font-medium transition',
                      fabric === item
                        ? 'border-grafite-noturno bg-grafite-noturno text-white'
                        : 'border-areia-borda bg-areia-linho text-grafite-noturno'
                    )}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="mb-2 block text-xs font-medium text-grafite-suave">Tom principal</span>
              <div className="flex flex-wrap gap-2">
                {COLORS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setColor(item)}
                    className={cn(
                      'rounded-full border px-3.5 py-1.5 text-xs font-medium transition',
                      color === item
                        ? 'border-grafite-noturno bg-grafite-noturno text-white'
                        : 'border-areia-borda bg-areia-linho text-grafite-noturno'
                    )}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            <p className="text-sm font-medium text-grafite-noturno">
              4. Região de atendimento e opcionais
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-grafite-suave">Seu nome</label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ex: Mariana"
                  className="w-full rounded-xl border border-areia-borda bg-areia-linho/40 px-3.5 py-2 text-sm outline-none focus:border-esmeralda"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-grafite-suave">Bairro (SP)</label>
                <input
                  type="text"
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                  placeholder="Ex: Moema"
                  className="w-full rounded-xl border border-areia-borda bg-areia-linho/40 px-3.5 py-2 text-sm outline-none focus:border-esmeralda"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-grafite-suave">Região</label>
              <div className="flex flex-wrap gap-2">
                {ZONES.map((z) => (
                  <button
                    key={z}
                    type="button"
                    onClick={() => setZone(z)}
                    className={cn(
                      'rounded-full border px-3 py-1 text-xs font-medium transition',
                      zone === z
                        ? 'border-grafite-noturno bg-grafite-noturno text-white'
                        : 'border-areia-borda bg-areia-linho text-grafite-noturno'
                    )}
                  >
                    {z}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <label className="flex cursor-pointer items-center gap-2.5 text-xs text-grafite-noturno">
                <input
                  type="checkbox"
                  checked={wantCurtainCombo}
                  onChange={(e) => setWantCurtainCombo(e.target.checked)}
                  className="h-4 w-4 rounded border-areia-borda text-esmeralda focus:ring-esmeralda"
                />
                Quero simular também o <strong>Combo Quarto Pronto (Cabeceira + Cortina)</strong>
              </label>
              <label className="flex cursor-pointer items-center gap-2.5 text-xs text-grafite-noturno">
                <input
                  type="checkbox"
                  checked={wantSampleKit}
                  onChange={(e) => setWantSampleKit(e.target.checked)}
                  className="h-4 w-4 rounded border-areia-borda text-esmeralda focus:ring-esmeralda"
                />
                Tenho interesse no <strong>Kit de Amostras Físicas</strong> (descontado no pedido)
              </label>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-areia-borda bg-areia-linho p-4">
            <div>
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-madeira">
                <CheckCircle2 className="h-4 w-4 text-esmeralda" />
                Resumo pronto para o WhatsApp
              </div>
              <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-grafite-suave">
                {summaryText}
              </pre>
            </div>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleCaptureLead}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-esmeralda px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-esmeralda-hover"
            >
              <MessageCircle className="h-4 w-4" />
              <span>{leadSaved ? 'Lead salvo! Abrir WhatsApp' : 'Enviar Pré-Orçamento no WhatsApp'}</span>
            </a>
          </div>
        </div>
      )}

      <div className="mt-6 flex items-center justify-between border-t border-areia-borda pt-4">
        <button
          type="button"
          onClick={() => setStep((s) => Math.max(1, s - 1))}
          disabled={step === 1}
          className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium text-grafite-suave transition hover:bg-areia-linho disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" />
          Voltar
        </button>

        {step < 4 ? (
          <button
            type="button"
            onClick={() => setStep((s) => Math.min(4, s + 1))}
            className="inline-flex items-center gap-1.5 rounded-full bg-grafite-noturno px-5 py-2 text-xs font-semibold text-white transition hover:bg-grafite-suave"
          >
            Próximo passo
            <ChevronRight className="h-4 w-4" />
          </button>
        ) : (
          <span className="text-xs text-grafite-suave">Atendimento humano rápido em São Paulo</span>
        )}
      </div>
    </div>
  );
}

'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Lock,
  MessageCircle,
  PlugZap,
  Ruler,
  Sparkles,
} from 'lucide-react';
import { ConnectButton, useActiveAccount, useProfiles } from 'thirdweb/react';
import { isThirdwebConfigured, thirdwebClient, thirdwebWallets } from '@/lib/thirdweb';
import { type ClientSessionInfo, syncAuthenticatedSession } from '@/lib/auth';
import {
  getStoredAttribution,
  trackFunnelEvent,
  trackLeadConversion,
} from '@/components/ConsentAndTracking';
import { buildWhatsAppUrl, cn, withBasePath } from '@/lib/utils';

type ProfileOption = 'Mudança ou Reforma Completa' | 'Renovação Rápida da Cama' | 'Arquiteto ou Designer';
type BedOption = 'Solteiro (88 cm)' | 'Casal (138 cm)' | 'Queen (158 cm)' | 'King (193 cm)' | 'Parede Inteira';
type LineOption = 'Start / Padrão' | 'Intermediária / Maior Durabilidade' | 'Sofisticação / Luxo Silencioso';

const PROFILES: { title: ProfileOption; desc: string; image: string }[] = [
  {
    title: 'Mudança ou Reforma Completa',
    desc: 'Quero combinar cabeceira + cortina com entrega e instalação em visita única.',
    image: '/images/galeria/combo-quarto-pronto.jpg',
  },
  {
    title: 'Renovação Rápida da Cama',
    desc: 'Busco uma cabeceira modular, Linha Express ou revitalização com prazo ágil.',
    image: '/images/galeria/cabeceira-ripada-bege.jpg',
  },
  {
    title: 'Arquiteto ou Designer',
    desc: 'Preciso de atendimento técnico, amostras e execução fiel ao projeto.',
    image: '/images/galeria/cabeceira-frisos-dourados.jpg',
  },
];

const BED_SIZES: { label: BedOption; widthHint: string }[] = [
  { label: 'Solteiro (88 cm)', widthHint: 'Compacta' },
  { label: 'Casal (138 cm)', widthHint: 'Padrão' },
  { label: 'Queen (158 cm)', widthHint: 'Mais pedida' },
  { label: 'King (193 cm)', widthHint: 'Ampla' },
  { label: 'Parede Inteira', widthHint: 'Sob medida' },
];

const MATERIAL_LINES: { name: LineOption; detail: string }[] = [
  { name: 'Start / Padrão', detail: 'Excelente custo-benefício com espuma e estrutura de qualidade.' },
  { name: 'Intermediária / Maior Durabilidade', detail: 'Tecidos de alta resistência ao uso diário e fácil limpeza.' },
  { name: 'Sofisticação / Luxo Silencioso', detail: 'Acabamento editorial em Linho Rústico, Bouclé ou Veludo.' },
];

const FABRICS: { name: string; touch: string; image: string }[] = [
  {
    name: 'Linho Rústico',
    touch: 'Trama natural e respirável',
    image: '/images/galeria/detalhe-tomada-bege.jpg',
  },
  {
    name: 'Bouclé',
    touch: 'Textura macia e aconchegante',
    image: '/images/galeria/cabeceira-ripada-offwhite.jpg',
  },
  {
    name: 'Suede',
    touch: 'Toque aveludado e fácil limpeza',
    image: '/images/galeria/cabeceira-geometrica-cinza.jpg',
  },
  {
    name: 'Veludo',
    touch: 'Brilho suave e sofisticado',
    image: '/images/galeria/cabeceira-modular-rosa.jpg',
  },
];

const COLORS: { name: string; hex: string }[] = [
  { name: 'Areia Linho', hex: '#E8DFD1' },
  { name: 'Off-White', hex: '#F7F5EE' },
  { name: 'Bege / Fendi', hex: '#CBBBA0' },
  { name: 'Grafite Noturno', hex: '#2D312E' },
  { name: 'Verde Oliva', hex: '#5E6B52' },
];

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
  const [phone, setPhone] = useState('');
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [addressStreet, setAddressStreet] = useState('');
  const [addressNumber, setAddressNumber] = useState('');
  const [addressComplement, setAddressComplement] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [city, setCity] = useState('São Paulo');
  const [stateCode, setStateCode] = useState('SP');
  const [zipCode, setZipCode] = useState('');
  const [zone, setZone] = useState('Zona Sul');
  const [customerNotes, setCustomerNotes] = useState('');
  const [leadSaved, setLeadSaved] = useState(false);
  const activeAccount = useActiveAccount();
  const { data: profiles } = useProfiles({ client: thirdwebClient });
  const profileDetails = profiles?.[0]?.details as
    | { name?: string; givenName?: string; email?: string }
    | undefined;
  const userEmail =
    profiles?.find((p) => 'email' in (p.details || {}))?.details?.email || null;
  const userDisplayName =
    profileDetails?.name ||
    profileDetails?.givenName ||
    (userEmail ? userEmail.split('@')[0] : null);
  const [session, setSession] = useState<ClientSessionInfo | null>(null);
  const flowTopRef = useRef<HTMLDivElement | null>(null);

  function goToStep(nextStep: number) {
    setStep(nextStep);
    requestAnimationFrame(() => {
      const el = flowTopRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.top < 80) {
        window.scrollTo({ top: Math.max(0, window.scrollY + rect.top - 96), behavior: 'smooth' });
      }
    });
  }

  useEffect(() => {
    let active = true;
    async function syncSession() {
      if (activeAccount) {
        const resolved = await syncAuthenticatedSession(
          activeAccount,
          userDisplayName || undefined,
          undefined,
          userEmail || undefined
        );
        if (active) {
            setSession(resolved);
            if (resolved) {
              trackFunnelEvent('begin_checkout', 'pre-orcamento');
              if (resolved.phone) setPhone((prev) => prev || resolved.phone || '');
              if (resolved.addressStreet) setAddressStreet((prev) => prev || resolved.addressStreet || '');
              if (resolved.addressNumber) setAddressNumber((prev) => prev || resolved.addressNumber || '');
              if (resolved.addressComplement)
                setAddressComplement((prev) => prev || resolved.addressComplement || '');
              if (resolved.neighborhood) setNeighborhood((prev) => prev || resolved.neighborhood || '');
              if (resolved.city) setCity(resolved.city);
              if (resolved.state) setStateCode(resolved.state);
              if (resolved.zipCode) setZipCode((prev) => prev || resolved.zipCode || '');
            }
          }
        return;
      }
      if (active) setSession(null);
    }
    syncSession();
    return () => {
      active = false;
    };
  }, [activeAccount, userDisplayName, userEmail]);

  const selectedFabricObj = FABRICS.find((f) => f.name === fabric) || FABRICS[0];
  const selectedColorObj = COLORS.find((c) => c.name === color) || COLORS[0];

  const [savingLead, setSavingLead] = useState(false);

  async function handleCaptureLead(e: React.MouseEvent<HTMLAnchorElement>) {
    e.preventDefault();
    if (savingLead) return;
    const phoneDigits = phone.replace(/\D/g, '');
    if (phoneDigits.length < 10) {
      setPhoneError('Informe um telefone/WhatsApp válido com DDD (ex: (11) 99999-9999).');
      return;
    }
    setPhoneError(null);
    setSavingLead(true);
    try {
      const profileMap: Record<
        ProfileOption,
        'reforma_completa' | 'renovacao_rapida' | 'arquiteto_designer'
      > = {
        'Mudança ou Reforma Completa': 'reforma_completa',
        'Renovação Rápida da Cama': 'renovacao_rapida',
        'Arquiteto ou Designer': 'arquiteto_designer',
      };
      const attribution = getStoredAttribution();
      const attributionNote = Object.entries(attribution)
        .filter(([, v]) => Boolean(v))
        .map(([k, v]) => `${k}=${v}`)
        .join(', ');

      const res = await fetch('/api/leads', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: userDisplayName || session?.name || 'Cliente Top Sul',
          phone: phone.trim(),
          profile: profileMap[profile],
          productSummary: `${materialLine}${wantCurtainCombo ? ' + Combo Quarto Pronto' : ''}`,
          bedSize: `${bedSize}${wallWidth ? ` · Parede ${wallWidth} cm` : ''}`,
          fabricChoice: `${fabric} — ${color}`,
          hasOutlets: hasOutlets === 'Sim',
          addressStreet: addressStreet.trim() || undefined,
          addressNumber: addressNumber.trim() || undefined,
          addressComplement: addressComplement.trim() || undefined,
          neighborhood: neighborhood.trim() || 'A informar',
          city: city.trim() || 'São Paulo',
          state: stateCode.trim() || 'SP',
          zipCode: zipCode.trim() || undefined,
          regionZone: zone,
          notes: [
            wantSampleKit ? 'Solicitou Kit de Amostras Físicas' : '',
            customerNotes.trim(),
            attributionNote ? `Origem: ${attributionNote}` : '',
          ]
            .filter(Boolean)
            .join(' | ') || undefined,
        }),
      });
      if (res.ok) {
        setLeadSaved(true);
        const data = await res.json().catch(() => null);
        trackLeadConversion({
          eventId: data?.lead?._id || `lead-${Date.now()}`,
          regionZone: zone,
        });
      }
    } catch {
      // Não bloqueia o redirecionamento para o WhatsApp
    } finally {
      setSavingLead(false);
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    }
  }

  const summaryText = [
    'Olá, equipe Cabeceiras Top Sul! Fiz meu pré-atendimento pelo site:',
    '',
    `*Nome:* ${userDisplayName || session?.name || 'Cliente Top Sul'}`,
    `*Telefone / WhatsApp:* ${phone.trim() || 'A informar'}`,
    `*Objetivo:* ${profile}`,
    `*Tamanho da cama:* ${bedSize}`,
    `*Largura estimada da parede:* ${wallWidth ? `${wallWidth} cm` : 'A confirmar'}`,
    `*Tomadas/interruptores na parede:* ${hasOutlets}`,
    `*Linha de material:* ${materialLine}`,
    `*Tecido e cor:* ${fabric} — ${color}`,
    `*Combo Cabeceira + Cortina:* ${wantCurtainCombo ? 'Sim, quero avaliar' : 'Somente cabeceira'}`,
    `*Kit de Amostras Físicas:* ${wantSampleKit ? 'Tenho interesse' : 'Não precisa agora'}`,
    `*Região / Bairro:* ${neighborhood || 'A informar'} (${zone})`,
    `*Endereço:* ${
      addressStreet
        ? `${addressStreet}${addressNumber ? `, ${addressNumber}` : ''}${
            addressComplement ? ` (${addressComplement})` : ''
          } — ${city}/${stateCode}${zipCode ? ` · CEP ${zipCode}` : ''}`
        : 'A confirmar'
    }`,
    ...(customerNotes.trim() ? [`*Observações:* ${customerNotes.trim()}`] : []),
    '',
    'Vou enviar também a foto da minha parede inteira com a cama no lugar!',
  ].join('\n');

  const whatsappUrl = buildWhatsAppUrl(summaryText);

  if (!session) {
    return (
      <div className="rounded-3xl border border-areia-borda bg-white p-8 text-center shadow-sm sm:p-10">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-esmeralda-claro text-esmeralda">
          <Lock className="h-6 w-6" />
        </div>
        <h3 className="mt-4 font-serif text-2xl font-semibold text-grafite-noturno">
          Entre com seu e-mail para iniciar o Pré-Orçamento
        </h3>
        <p className="mx-auto mt-2 max-w-md text-sm text-grafite-suave">
          Ao entrar com seu e-mail pela <strong>thirdweb</strong>, seu pré-orçamento fica salvo na
          sua conta para você acompanhar a fabricação e a instalação em tempo real.
        </p>

        <div className="mt-6 flex flex-col items-center gap-3">
          {activeAccount ? (
            <p className="text-xs font-medium text-esmeralda">Carregando sua conta...</p>
          ) : isThirdwebConfigured && thirdwebClient ? (
            <ConnectButton
              client={thirdwebClient}
              wallets={thirdwebWallets}
              theme="light"
              connectButton={{
                label: 'Entrar com E-mail para Iniciar',
                className:
                  '!rounded-full !bg-esmeralda !px-6 !py-3 !text-sm !font-semibold !text-white !shadow-sm hover:!bg-esmeralda-hover',
              }}
              connectModal={{
                title: 'Cabeceiras Top Sul — Entrar',
                size: 'compact',
              }}
            />
          ) : (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
              Autenticação <strong>thirdweb</strong> não configurada. Defina{' '}
              <code>NEXT_PUBLIC_THIRDWEB_CLIENT_ID</code> no <code>.env.local</code> para habilitar
              o login por e-mail.
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={flowTopRef}
      className="scroll-mt-24 rounded-3xl border border-areia-borda bg-white p-6 shadow-sm sm:p-8"
    >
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
              onClick={() => goToStep(item)}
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

      <div className="md:min-h-[440px]">
      {step === 1 && (
        <div className="space-y-4">
          <p className="text-sm font-medium text-grafite-noturno">
            1. Qual cenário melhor descreve o seu momento?
          </p>
          <div className="grid gap-4 md:grid-cols-3">
            {PROFILES.map((item) => (
              <button
                key={item.title}
                type="button"
                onClick={() => setProfile(item.title)}
                className={cn(
                  'overflow-hidden rounded-2xl border text-left transition',
                  profile === item.title
                    ? 'border-esmeralda bg-esmeralda-claro/40 ring-1 ring-esmeralda'
                    : 'border-areia-borda bg-areia-linho/50 hover:border-madeira'
                )}
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden">
                  <Image
                    src={withBasePath(item.image)}
                    alt={item.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover"
                  />
                </div>
                <div className="p-4">
                  <div className="font-semibold text-grafite-noturno">{item.title}</div>
                  <p className="mt-1.5 text-xs leading-relaxed text-grafite-suave">{item.desc}</p>
                </div>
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
            <div className="grid gap-2.5 sm:grid-cols-5">
              {BED_SIZES.map((size) => (
                <button
                  key={size.label}
                  type="button"
                  onClick={() => setBedSize(size.label)}
                  className={cn(
                    'rounded-2xl border px-3 py-2.5 text-left transition',
                    bedSize === size.label
                      ? 'border-grafite-noturno bg-grafite-noturno text-white'
                      : 'border-areia-borda bg-areia-linho text-grafite-noturno hover:border-madeira'
                  )}
                >
                  <div className="text-xs font-semibold">{size.label}</div>
                  <div
                    className={cn(
                      'mt-0.5 text-[10px]',
                      bedSize === size.label ? 'text-areia-suave' : 'text-madeira'
                    )}
                  >
                    {size.widthHint}
                  </div>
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
              3. Escolha sua linha de material, tipo de tecido e tom principal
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

          <div className="grid gap-5 lg:grid-cols-2">
            <div>
              <span className="mb-2 block text-xs font-medium text-grafite-suave">
                Tipo de tecido (clique para ver referência real)
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                {FABRICS.map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => setFabric(item.name)}
                    className={cn(
                      'flex items-center gap-2.5 rounded-2xl border p-2 text-left transition',
                      fabric === item.name
                        ? 'border-grafite-noturno bg-grafite-noturno text-white'
                        : 'border-areia-borda bg-areia-linho/60 text-grafite-noturno hover:border-madeira'
                    )}
                  >
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-areia-borda">
                      <Image
                        src={withBasePath(item.image)}
                        alt={item.name}
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    </div>
                    <div>
                      <div className="text-xs font-semibold">{item.name}</div>
                      <div
                        className={cn(
                          'text-[10px]',
                          fabric === item.name ? 'text-areia-suave' : 'text-grafite-suave'
                        )}
                      >
                        {item.touch}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="mb-2 block text-xs font-medium text-grafite-suave">
                Tom principal
              </span>
              <div className="flex flex-wrap gap-2">
                {COLORS.map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => setColor(item.name)}
                    className={cn(
                      'inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium transition',
                      color === item.name
                        ? 'border-grafite-noturno bg-grafite-noturno text-white'
                        : 'border-areia-borda bg-areia-linho text-grafite-noturno hover:border-madeira'
                    )}
                  >
                    <span
                      className="h-4 w-4 rounded-full border border-black/15 shadow-inner"
                      style={{ backgroundColor: item.hex }}
                    />
                    <span>{item.name}</span>
                  </button>
                ))}
              </div>

              <div className="mt-4 flex items-center gap-3 rounded-2xl border border-areia-borda bg-areia-linho/60 p-3">
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-areia-borda">
                  <Image
                    src={withBasePath(selectedFabricObj.image)}
                    alt={selectedFabricObj.name}
                    fill
                    sizes="56px"
                    className="object-cover"
                  />
                </div>
                <div className="text-xs">
                  <p className="font-semibold text-grafite-noturno">
                    Combinação escolhida: {selectedFabricObj.name} · {selectedColorObj.name}
                  </p>
                  <p className="mt-0.5 text-grafite-suave">{selectedFabricObj.touch}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            <p className="text-sm font-medium text-grafite-noturno">
              4. Contato, endereço completo e opcionais
            </p>
            <div>
              <label className="mb-1 block text-xs font-medium text-grafite-suave">
                Telefone / WhatsApp <span className="text-red-600">*</span>
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (phoneError) setPhoneError(null);
                }}
                placeholder="(11) 99999-9999"
                className={cn(
                  'w-full rounded-xl border bg-areia-linho/40 px-3 py-2 text-sm outline-none focus:border-esmeralda',
                  phoneError ? 'border-red-400' : 'border-areia-borda'
                )}
              />
              {phoneError && <p className="mt-1 text-xs text-red-600">{phoneError}</p>}
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-grafite-suave">CEP</label>
                <input
                  type="text"
                  value={zipCode}
                  onChange={(e) => setZipCode(e.target.value)}
                  placeholder="04077-000"
                  className="w-full rounded-xl border border-areia-borda bg-areia-linho/40 px-3 py-2 text-sm outline-none focus:border-esmeralda"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-grafite-suave">Cidade</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="São Paulo"
                  className="w-full rounded-xl border border-areia-borda bg-areia-linho/40 px-3 py-2 text-sm outline-none focus:border-esmeralda"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-grafite-suave">UF</label>
                <input
                  type="text"
                  maxLength={2}
                  value={stateCode}
                  onChange={(e) => setStateCode(e.target.value.toUpperCase())}
                  placeholder="SP"
                  className="w-full rounded-xl border border-areia-borda bg-areia-linho/40 px-3 py-2 text-sm uppercase outline-none focus:border-esmeralda"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-grafite-suave">
                  Rua / Logradouro
                </label>
                <input
                  type="text"
                  value={addressStreet}
                  onChange={(e) => setAddressStreet(e.target.value)}
                  placeholder="Ex: Av. Ibirapuera"
                  className="w-full rounded-xl border border-areia-borda bg-areia-linho/40 px-3 py-2 text-sm outline-none focus:border-esmeralda"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-grafite-suave">Número</label>
                <input
                  type="text"
                  value={addressNumber}
                  onChange={(e) => setAddressNumber(e.target.value)}
                  placeholder="Ex: 1234"
                  className="w-full rounded-xl border border-areia-borda bg-areia-linho/40 px-3 py-2 text-sm outline-none focus:border-esmeralda"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-grafite-suave">
                  Complemento (opcional)
                </label>
                <input
                  type="text"
                  value={addressComplement}
                  onChange={(e) => setAddressComplement(e.target.value)}
                  placeholder="Ex: Apto 42, Bloco B"
                  className="w-full rounded-xl border border-areia-borda bg-areia-linho/40 px-3 py-2 text-sm outline-none focus:border-esmeralda"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-grafite-suave">Bairro (SP)</label>
                <input
                  type="text"
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                  placeholder="Ex: Moema"
                  className="w-full rounded-xl border border-areia-borda bg-areia-linho/40 px-3 py-2 text-sm outline-none focus:border-esmeralda"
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

            <div>
              <label className="mb-1 block text-xs font-medium text-grafite-suave">
                Observações adicionais (opcional)
              </label>
              <textarea
                rows={3}
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
                placeholder="Ex: Parede com moldura/gesso, preferência de entrega aos sábados, dúvidas sobre tecido..."
                className="w-full rounded-xl border border-areia-borda bg-areia-linho/40 px-3.5 py-2 text-sm outline-none focus:border-esmeralda"
              />
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-areia-borda bg-areia-linho p-4">
            <div>
              <div className="mb-3 flex items-center gap-3">
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-areia-borda">
                  <Image
                    src={withBasePath(selectedFabricObj.image)}
                    alt={selectedFabricObj.name}
                    fill
                    sizes="48px"
                    className="object-cover"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-madeira">
                    <CheckCircle2 className="h-4 w-4 text-esmeralda" />
                    Resumo pronto para o WhatsApp
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-grafite-suave">
                    <span
                      className="inline-block h-3 w-3 rounded-full border border-black/15"
                      style={{ backgroundColor: selectedColorObj.hex }}
                    />
                    <span>
                      {selectedFabricObj.name} · {selectedColorObj.name}
                    </span>
                  </div>
                </div>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-grafite-suave">
                {summaryText}
              </pre>
            </div>

              <p className="mt-4 text-[11px] leading-relaxed text-grafite-suave">
                Ao enviar, você concorda com o tratamento dos seus dados para atendimento e entrega
                conforme nossa{' '}
                <a href="/politica-de-privacidade" className="font-medium text-esmeralda underline">
                  Política de Privacidade (LGPD)
                </a>{' '}
                e{' '}
                <a href="/termos" className="font-medium text-esmeralda underline">
                  Termos Comerciais
                </a>
                .
              </p>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleCaptureLead}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-esmeralda px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-esmeralda-hover"
              >
                <MessageCircle className="h-4 w-4" />
                <span>
                  {savingLead
                    ? 'Salvando pré-orçamento...'
                    : leadSaved
                      ? 'Lead salvo! Abrir WhatsApp'
                      : 'Enviar Pré-Orçamento no WhatsApp'}
                </span>
              </a>
          </div>
        </div>
      )}
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-areia-borda pt-4">
        <button
          type="button"
          onClick={() => goToStep(Math.max(1, step - 1))}
          disabled={step === 1}
          className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium text-grafite-suave transition hover:bg-areia-linho disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" />
          Voltar
        </button>

        {step < 4 ? (
          <button
            type="button"
            onClick={() => goToStep(Math.min(4, step + 1))}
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

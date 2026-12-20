import { apiVersion, dataset, projectId } from '../../sanity/env';
import type { KanbanOrder } from '@/types/order';

export const isSanityConfigured = Boolean(projectId);

async function sanityFetch<T>(query: string): Promise<T | null> {
  if (!isSanityConfigured) return null;
  const url = `https://${projectId}.api.sanity.io/v${apiVersion}/data/query/${dataset}?query=${encodeURIComponent(query)}`;
  const res = await fetch(url, { next: { revalidate: 60 } });
  if (!res.ok) return null;
  const json = (await res.json()) as { result?: T };
  return json.result ?? null;
}

export interface SiteSettingsData {
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string[];
  canonicalUrl: string;
  ogImageUrl: string;
  heroBadge: string;
  heroHeadline: string;
  heroSubheadline: string;
  heroImageUrl: string;
  heroCaption: string;
  galleryProjects: { title: string; tag: string; imageUrl: string }[];
  combos: {
    badge: string;
    title: string;
    subtitle: string;
    description: string;
    highlights: string[];
    imageUrl: string;
  }[];
  whatsappNumber: string;
  companyFooter: string;
}

export const DEFAULT_SITE_SETTINGS: SiteSettingsData = {
  seoTitle: 'Cabeceiras Top Sul | Sob Medida Inteligente em São Paulo',
  seoDescription:
    'Cabeceiras estofadas, cortinas sob medida e Combo Quarto Pronto com pré-orçamento guiado em 1 minuto, entrega e instalação própria em São Paulo.',
  seoKeywords: [
    'cabeceira estofada sob medida são paulo',
    'cabeceira com cortina combo',
    'cabeceira parede inteira com recorte tomada',
    'cabeceiras top sul',
  ],
  canonicalUrl: 'https://www.cabeceirastopsul.xperiencehubs.com',
  ogImageUrl: '/images/galeria/hero-cabeceira-led-geometrica.jpg',
  heroBadge: '90% de indicação e elogios · Fabricação e instalação própria em SP',
  heroHeadline: 'Conforto sob medida para transformar seu quarto em um refúgio.',
  heroSubheadline:
    'Unimos o cuidado artesanal da nossa família à agilidade digital: faça seu pré-orçamento guiado em 1 minuto, escolha tecidos sem sair de casa e receba tudo instalado com prazo transparente.',
  heroImageUrl: '/images/galeria/hero-cabeceira-led-geometrica.jpg',
  heroCaption: 'Cabeceira Modular Geométrica com LED Embutido & Cortina',
  galleryProjects: [
    {
      imageUrl: '/images/galeria/cabeceira-led-madeira.jpg',
      title: 'Parede Inteira + LED & Painel Amadeirado',
      tag: 'Sob Medida + Cortina',
    },
    {
      imageUrl: '/images/galeria/cabeceira-geometrica-cinza.jpg',
      title: 'Modular Geométrica Cinza-Linho com Arandelas',
      tag: 'Design Exclusivo',
    },
    {
      imageUrl: '/images/galeria/detalhe-arandela-tomada.jpg',
      title: 'Recorte Embutido para Tomadas & Arandela',
      tag: 'Acabamento Milimétrico',
    },
    {
      imageUrl: '/images/galeria/cabeceira-ripada-offwhite.jpg',
      title: 'Ripada Vertical Off-White',
      tag: 'Parede Inteira',
    },
    {
      imageUrl: '/images/galeria/detalhe-tomada-bege.jpg',
      title: 'Detalhe de Costura & Interruptor Embutido',
      tag: 'Zero Retrabalho',
    },
    {
      imageUrl: '/images/galeria/cabeceira-modular-rosa.jpg',
      title: 'Modular Juvenil com LED & Tomada Embutida',
      tag: 'Personalizado',
    },
  ],
  combos: [
    {
      badge: 'Mais Pedido',
      title: 'Combo Quarto Pronto',
      subtitle: 'Cabeceira Sob Medida + Base Box + Cortina',
      imageUrl: '/images/galeria/combo-quarto-pronto.jpg',
      description:
        'Harmonia visual completa em um único atendimento e instalação em visita única. Opção de entrega em etapas.',
      highlights: ['Recortes de tomadas incluídos', 'Instalação própria em SP', 'Prazo transparente'],
    },
    {
      badge: 'Ágil & Prático',
      title: 'Linha Express & Instale Você Mesmo',
      subtitle: 'Modular Ripada nos tecidos campeões',
      imageUrl: '/images/galeria/cabeceira-ripada-bege.jpg',
      description:
        'Produção enxuta com prazo reduzido e opção autoinstalável guiada por vídeo para você renovar seu quarto sem espera.',
      highlights: ['Tamanhos Solteiro a King', 'Instalação simplificada', 'Qualidade artesanal Top Sul'],
    },
    {
      badge: 'Sob Projeto',
      title: 'Painéis Geométricos & Revitalização',
      subtitle: 'Recortes embutidos, LED e reforma de estofados',
      imageUrl: '/images/galeria/cabeceira-geometrica-cinza.jpg',
      description:
        'Projetos exclusivos até o teto, frisos metálicos, iluminação indireta ou revitalização completa do seu estofado atual.',
      highlights: ['Acabamento milimétrico', 'Garantia e pós-venda', 'Suporte de conservação'],
    },
  ],
  whatsappNumber: '5511982038927',
  companyFooter: 'CNPJ 49.038.517/0001-69 · São Paulo, SP · WhatsApp (11) 98203-8927',
};

export async function fetchSiteSettings(): Promise<SiteSettingsData> {
  if (!isSanityConfigured) {
    return DEFAULT_SITE_SETTINGS;
  }

  try {
    const query = `*[_type == "siteSettings" && _id == "siteSettings"][0]{
      seoTitle,
      seoDescription,
      seoKeywords,
      canonicalUrl,
      "ogImageUrl": ogImage.asset->url,
      heroBadge,
      heroHeadline,
      heroSubheadline,
      "heroImageUrl": heroImage.asset->url,
      heroCaption,
      galleryProjects[]{ title, tag, "imageUrl": image.asset->url },
      combos[]{ badge, title, subtitle, description, highlights, "imageUrl": image.asset->url },
      whatsappNumber,
      companyFooter
    }`;
    const doc = await sanityFetch<Record<string, unknown>>(query);
    if (!doc) return DEFAULT_SITE_SETTINGS;

    const rawGallery = Array.isArray(doc.galleryProjects) ? doc.galleryProjects : [];
    const rawCombos = Array.isArray(doc.combos) ? doc.combos : [];

    return {
      seoTitle: (doc.seoTitle as string) || DEFAULT_SITE_SETTINGS.seoTitle,
      seoDescription: (doc.seoDescription as string) || DEFAULT_SITE_SETTINGS.seoDescription,
      seoKeywords: Array.isArray(doc.seoKeywords)
        ? (doc.seoKeywords as string[])
        : DEFAULT_SITE_SETTINGS.seoKeywords,
      canonicalUrl: (doc.canonicalUrl as string) || DEFAULT_SITE_SETTINGS.canonicalUrl,
      ogImageUrl: (doc.ogImageUrl as string) || DEFAULT_SITE_SETTINGS.ogImageUrl,
      heroBadge: (doc.heroBadge as string) || DEFAULT_SITE_SETTINGS.heroBadge,
      heroHeadline: (doc.heroHeadline as string) || DEFAULT_SITE_SETTINGS.heroHeadline,
      heroSubheadline: (doc.heroSubheadline as string) || DEFAULT_SITE_SETTINGS.heroSubheadline,
      heroImageUrl: (doc.heroImageUrl as string) || DEFAULT_SITE_SETTINGS.heroImageUrl,
      heroCaption: (doc.heroCaption as string) || DEFAULT_SITE_SETTINGS.heroCaption,
      galleryProjects:
        rawGallery.length > 0
          ? rawGallery.map((g: { title?: string; tag?: string; imageUrl?: string }, i: number) => ({
              title: g.title || DEFAULT_SITE_SETTINGS.galleryProjects[i]?.title || 'Projeto',
              tag: g.tag || DEFAULT_SITE_SETTINGS.galleryProjects[i]?.tag || 'Sob Medida',
              imageUrl:
                g.imageUrl ||
                DEFAULT_SITE_SETTINGS.galleryProjects[i]?.imageUrl ||
                '/images/galeria/cabeceira-led-madeira.jpg',
            }))
          : DEFAULT_SITE_SETTINGS.galleryProjects,
      combos:
        rawCombos.length > 0
          ? rawCombos.map(
              (
                c: {
                  badge?: string;
                  title?: string;
                  subtitle?: string;
                  description?: string;
                  highlights?: string[];
                  imageUrl?: string;
                },
                i: number
              ) => ({
                badge: c.badge || DEFAULT_SITE_SETTINGS.combos[i]?.badge || 'Destaque',
                title: c.title || DEFAULT_SITE_SETTINGS.combos[i]?.title || 'Combo',
                subtitle: c.subtitle || DEFAULT_SITE_SETTINGS.combos[i]?.subtitle || '',
                description: c.description || DEFAULT_SITE_SETTINGS.combos[i]?.description || '',
                highlights: Array.isArray(c.highlights)
                  ? c.highlights
                  : DEFAULT_SITE_SETTINGS.combos[i]?.highlights || [],
                imageUrl:
                  c.imageUrl ||
                  DEFAULT_SITE_SETTINGS.combos[i]?.imageUrl ||
                  '/images/galeria/combo-quarto-pronto.jpg',
              })
            )
          : DEFAULT_SITE_SETTINGS.combos,
      whatsappNumber: (doc.whatsappNumber as string) || DEFAULT_SITE_SETTINGS.whatsappNumber,
      companyFooter: (doc.companyFooter as string) || DEFAULT_SITE_SETTINGS.companyFooter,
    };
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export const INITIAL_DEMO_ORDERS: KanbanOrder[] = [
  {
    _id: 'ord-001',
    recordType: 'lead',
    paymentStatus: 'pending',
    customerName: 'Mariana Ribeiro',
    phone: '(11) 99123-4567',
    profile: 'reforma_completa',
    stage: 'prospeccao',
    productSummary: 'Combo Quarto Pronto (Cabeceira Painel + Cortina Linho)',
    bedSize: 'Queen (158 cm) · Parede 280 cm',
    fabricChoice: 'Linho Rústico Areia',
    hasOutlets: true,
    neighborhood: 'Moema',
    regionZone: 'Zona Sul',
    notes: 'Foto da parede enviada; 2 tomadas laterais a 65 cm do chão.',
  },
  {
    _id: 'ord-002',
    customerId: 'demo-customer-1',
    recordType: 'order',
    paymentStatus: 'partial',
    customerName: 'Carlos Eduardo Lima',
    phone: '(11) 98456-7890',
    profile: 'renovacao_rapida',
    stage: 'orcamento_aprovado',
    productSummary: 'Cabeceira Estofada Modular Slim',
    bedSize: 'Casal (138 cm)',
    fabricChoice: 'Bouclé Off-White',
    hasOutlets: false,
    neighborhood: 'Vila Mariana',
    regionZone: 'Zona Sul',
    notes: 'Sinal aprovado; aguardando entrada no corte.',
  },
  {
    _id: 'ord-003',
    customerId: 'demo-customer-1',
    recordType: 'order',
    paymentStatus: 'partial',
    customerName: 'Fernanda & Lucas',
    phone: '(11) 97234-1122',
    profile: 'reforma_completa',
    stage: 'fabricacao',
    fabricationSubstage: 'acabamento',
    fabricationCompleted: false,
    fabricationChecklist: {
      corte_marcenaria: true,
      estofamento: true,
      acabamento: false,
      checklist_qualidade: false,
    },
    productSummary: 'Cabeceira Parede Inteira + Cortina Wave Blackout',
    bedSize: 'King (193 cm) · Parede 340 cm',
    fabricChoice: 'Veludo Grafite Suave',
    hasOutlets: true,
    neighborhood: 'Brooklin',
    regionZone: 'Zona Sul',
    notes: 'Recortes de interruptores conferidos com gabarito.',
  },
  {
    _id: 'ord-004',
    customerId: 'demo-customer-2',
    recordType: 'order',
    paymentStatus: 'paid',
    customerName: 'Studio Arq. Beatriz',
    phone: '(11) 96333-8899',
    profile: 'arquiteto_designer',
    stage: 'logistica_instalacao',
    fabricationSubstage: 'checklist_qualidade',
    fabricationCompleted: true,
    fabricationChecklist: {
      corte_marcenaria: true,
      estofamento: true,
      acabamento: true,
      checklist_qualidade: true,
    },
    productSummary: 'Cabeceira Painel Sob Projeto + Base Box',
    bedSize: 'Queen (158 cm)',
    fabricChoice: 'Linho Natural',
    hasOutlets: true,
    neighborhood: 'Itaim Bibi',
    regionZone: 'Zona Sul',
    scheduledDate: '2026-12-18',
    scheduledPeriod: 'manha',
    notes: 'Combinar com instalação da noite na mesma região.',
  },
  {
    _id: 'ord-005',
    customerId: 'demo-customer-2',
    recordType: 'order',
    paymentStatus: 'paid',
    customerName: 'Rafael Mendes',
    phone: '(11) 95511-2233',
    profile: 'renovacao_rapida',
    stage: 'logistica_instalacao',
    fabricationSubstage: 'checklist_qualidade',
    fabricationCompleted: true,
    fabricationChecklist: {
      corte_marcenaria: true,
      estofamento: true,
      acabamento: true,
      checklist_qualidade: true,
    },
    productSummary: 'Cabeceira Estofada + Trilho Suíço',
    bedSize: 'Casal (138 cm)',
    fabricChoice: 'Suede Areia',
    hasOutlets: false,
    neighborhood: 'Campo Belo',
    regionZone: 'Zona Sul',
    scheduledDate: '2026-12-18',
    scheduledPeriod: 'noite',
    notes: 'Cliente chega em casa após 18h30.',
  },
];

export async function fetchOrders(): Promise<KanbanOrder[]> {
  if (!isSanityConfigured) {
    return INITIAL_DEMO_ORDERS;
  }

  try {
    const query = `*[_type == "order"] | order(_createdAt desc){
      _id,
      customerName,
      phone,
      profile,
      stage,
      fabricationSubstage,
      productSummary,
      bedSize,
      fabricChoice,
      hasOutlets,
      neighborhood,
      regionZone,
      scheduledDate,
      scheduledPeriod,
      notes
    }`;
    const data = await sanityFetch<KanbanOrder[]>(query);
    return data && data.length > 0 ? data : INITIAL_DEMO_ORDERS;
  } catch {
    return INITIAL_DEMO_ORDERS;
  }
}

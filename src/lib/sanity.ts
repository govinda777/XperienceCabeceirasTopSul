import { createClient } from 'next-sanity';
import { apiVersion, dataset, projectId } from '../../sanity/env';
import type { KanbanOrder } from '@/types/order';

export const isSanityConfigured = Boolean(projectId);

export const sanityClient = createClient({
  projectId: projectId || 'demo-project',
  dataset,
  apiVersion,
  useCdn: false,
});

export const INITIAL_DEMO_ORDERS: KanbanOrder[] = [
  {
    _id: 'ord-001',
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
    customerName: 'Fernanda & Lucas',
    phone: '(11) 97234-1122',
    profile: 'reforma_completa',
    stage: 'fabricacao',
    fabricationSubstage: 'acabamento',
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
    customerName: 'Studio Arq. Beatriz',
    phone: '(11) 96333-8899',
    profile: 'arquiteto_designer',
    stage: 'logistica_instalacao',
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
    customerName: 'Rafael Mendes',
    phone: '(11) 95511-2233',
    profile: 'renovacao_rapida',
    stage: 'logistica_instalacao',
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
    const data = await sanityClient.fetch<KanbanOrder[]>(query);
    return data.length > 0 ? data : INITIAL_DEMO_ORDERS;
  } catch {
    return INITIAL_DEMO_ORDERS;
  }
}

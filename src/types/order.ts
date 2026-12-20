export type RecordType = 'lead' | 'order';

export type PaymentStatus = 'pending' | 'partial' | 'paid' | 'refunded';

export type KanbanStage =
  | 'prospeccao'
  | 'orcamento_aprovado'
  | 'fabricacao'
  | 'logistica_instalacao'
  | 'concluido';

export type FabricationSubstage =
  | 'corte_marcenaria'
  | 'estofamento'
  | 'acabamento'
  | 'checklist_qualidade';

export type FabricationChecklist = Partial<Record<FabricationSubstage, boolean>>;

export type RegionZone =
  | 'Zona Sul'
  | 'Zona Oeste'
  | 'Centro'
  | 'Zona Leste'
  | 'Zona Norte'
  | 'Grande SP';

export type SchedulePeriod = 'manha' | 'tarde' | 'noite';

export interface OrderItemSnapshot {
  id: string;
  orderId: string;
  sanityProductId: string;
  sanityBundleId?: string;
  productSku: string;
  productName: string;
  productCategory: string;
  productTier: string;
  unitPrice: number;
  quantity: number;
  specifications: Record<string, string | number | boolean>;
}

export interface KanbanOrder {
  _id: string;
  customerId?: string;
  assignedTo?: string;
  convertedAt?: string;
  recordType: RecordType;
  paymentStatus: PaymentStatus;
  paymentCode?: string;
  customerName: string;
  phone: string;
  profile: 'reforma_completa' | 'renovacao_rapida' | 'arquiteto_designer';
  stage: KanbanStage;
  fabricationSubstage?: FabricationSubstage;
  fabricationCompleted?: boolean;
  fabricationChecklist?: FabricationChecklist;
  productSummary: string;
  bedSize: string;
  fabricChoice: string;
  hasOutlets: boolean;
  addressStreet?: string;
  addressNumber?: string;
  addressComplement?: string;
  neighborhood: string;
  city?: string;
  state?: string;
  zipCode?: string;
  regionZone: RegionZone;
  scheduledDate?: string;
  scheduledPeriod?: SchedulePeriod;
  notes?: string;
  items?: OrderItemSnapshot[];
}

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: 'Aguardando sinal',
  partial: 'Sinal pago',
  paid: 'Quitado',
  refunded: 'Estornado',
};

export const CUSTOMER_VISIBLE_STAGES: KanbanStage[] = [
  'orcamento_aprovado',
  'fabricacao',
  'logistica_instalacao',
  'concluido',
];

export const KANBAN_STAGES: { id: KanbanStage; label: string; description: string }[] = [
  {
    id: 'prospeccao',
    label: 'Pedido Entrando / Prospecção',
    description: 'Leads qualificados pelo fluxo do site aguardando orçamento final.',
  },
  {
    id: 'orcamento_aprovado',
    label: 'Orçamento Aprovado',
    description: 'Medidas, tomadas e tecido validados para entrar em produção.',
  },
  {
    id: 'fabricacao',
    label: 'Em Fabricação',
    description: 'Acompanhamento por subetapas da marcenaria até o checklist final.',
  },
  {
    id: 'logistica_instalacao',
    label: 'Logística & Instalação',
    description: 'Agendamento e agrupamento de rotas por região e período.',
  },
  {
    id: 'concluido',
    label: 'Concluído',
    description: 'Instalado com pós-venda e guia de conservação enviados.',
  },
];

export const FABRICATION_SUBSTAGES: { id: FabricationSubstage; label: string }[] = [
  { id: 'corte_marcenaria', label: '1. Corte e Marcenaria' },
  { id: 'estofamento', label: '2. Espuma e Estofamento' },
  { id: 'acabamento', label: '3. Recorte de Tomadas / Acabamento' },
  { id: 'checklist_qualidade', label: '4. Checklist Anti-Erro / Qualidade' },
];

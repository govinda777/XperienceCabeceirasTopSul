import type { KanbanOrder, KanbanStage, RegionZone, SchedulePeriod } from '@/types/order';

export const PERIOD_ORDER: Record<SchedulePeriod, number> = {
  manha: 1,
  tarde: 2,
  noite: 3,
};

export const SCHEDULE_PERIOD_LABELS: Record<SchedulePeriod, string> = {
  manha: 'Manhã (08h–12h)',
  tarde: 'Tarde (13h–17h)',
  noite: 'Noite (18h–21h)',
};

/**
 * Formata a data (DD/MM/AAAA) e o período de instalação para exibição ao cliente.
 */
export function formatScheduleDisplay(
  scheduledDate?: string,
  scheduledPeriod?: SchedulePeriod
): string {
  if (!scheduledDate) return 'Agendamento em definição';
  const parts = scheduledDate.slice(0, 10).split('-');
  const brDate = parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : scheduledDate;
  return scheduledPeriod ? `${brDate} · ${SCHEDULE_PERIOD_LABELS[scheduledPeriod]}` : brDate;
}

const ZONE_DISTANCE_ESTIMATE_KM: Record<RegionZone, number> = {
  'Zona Sul': 12,
  'Zona Oeste': 18,
  Centro: 15,
  'Zona Leste': 24,
  'Zona Norte': 22,
  'Grande SP': 32,
};

export interface RouteGroup {
  key: string;
  date: string;
  regionZone: RegionZone;
  orders: KanbanOrder[];
  sameZoneOptimized: boolean;
  estimatedKmSaved: number;
}

/**
 * Agrupa pedidos em Logística & Instalação por data e região, ordenando por período.
 */
export function groupLogisticsRoutes(orders: KanbanOrder[]): RouteGroup[] {
  const logisticsOrders = orders.filter(
    (o) => o.stage === 'logistica_instalacao' && Boolean(o.scheduledDate)
  );

  const byDateAndZone = new Map<string, KanbanOrder[]>();
  for (const item of logisticsOrders) {
    const dateKey = item.scheduledDate || 'Sem data';
    const key = `${dateKey}::${item.regionZone}`;
    const list = byDateAndZone.get(key) || [];
    list.push(item);
    byDateAndZone.set(key, list);
  }

  return Array.from(byDateAndZone.entries())
    .map(([key, list]) => {
      const [date, regionZone] = key.split('::') as [string, RegionZone];
      const sorted = [...list].sort(
        (a, b) =>
          (PERIOD_ORDER[a.scheduledPeriod || 'manha'] || 9) -
          (PERIOD_ORDER[b.scheduledPeriod || 'manha'] || 9)
      );
      const sameZoneOptimized = sorted.length > 1;
      const estimatedKmSaved = sameZoneOptimized
        ? (sorted.length - 1) * ZONE_DISTANCE_ESTIMATE_KM[regionZone]
        : 0;

      return {
        key,
        date,
        regionZone,
        orders: sorted,
        sameZoneOptimized,
        estimatedKmSaved,
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date) || a.regionZone.localeCompare(b.regionZone));
}

export class OrderTransitionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'OrderTransitionError';
  }
}

/**
 * Retorna o motivo de bloqueio caso a transição de etapa não cumpra as regras de negócio.
 */
export function getTransitionBlockReason(
  current: Pick<KanbanOrder, 'stage' | 'paymentStatus' | 'paymentCode' | 'fabricationCompleted'>,
  nextPatch: Partial<
    Pick<KanbanOrder, 'stage' | 'paymentStatus' | 'paymentCode' | 'fabricationCompleted'>
  >
): string | null {
  const nextStage = nextPatch.stage ?? current.stage;
  const effectivePaymentStatus = nextPatch.paymentStatus ?? current.paymentStatus;
  const effectivePaymentCode = (nextPatch.paymentCode ?? current.paymentCode ?? '').trim();
  const effectiveFabCompleted =
    nextPatch.fabricationCompleted ?? Boolean(current.fabricationCompleted);

  if (current.stage === 'orcamento_aprovado' && nextStage === 'fabricacao') {
    const hasValidPayment =
      effectivePaymentStatus === 'partial' || effectivePaymentStatus === 'paid';
    if (!hasValidPayment || !effectivePaymentCode) {
      return 'Para ir para Em Fabricação, o pagamento deve estar como Sinal pago ou Quitado, com o código da transação preenchido.';
    }
  }

  if (current.stage === 'fabricacao' && nextStage === 'logistica_instalacao') {
    if (!effectiveFabCompleted) {
      return 'Para avançar para Logística & Instalação, marque a Subetapa da Fábrica como concluída.';
    }
  }

  if (current.stage !== 'concluido' && nextStage === 'concluido') {
    if (effectivePaymentStatus !== 'paid') {
      return 'Para concluir o pedido, o pagamento precisa estar Quitado.';
    }
  }

  return null;
}

/**
 * Lança OrderTransitionError caso a transição viole as regras de negócio da produção.
 */
export function validateStageTransition(
  current: Pick<KanbanOrder, 'stage' | 'paymentStatus' | 'paymentCode' | 'fabricationCompleted'>,
  nextPatch: Partial<
    Pick<KanbanOrder, 'stage' | 'paymentStatus' | 'paymentCode' | 'fabricationCompleted'>
  >
): void {
  const reason = getTransitionBlockReason(current, nextPatch);
  if (reason) {
    throw new OrderTransitionError(reason);
  }
}

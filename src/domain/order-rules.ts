import {
  FABRICATION_SUBSTAGES,
  type FabricationChecklist,
  type FabricationSubstage,
  type KanbanOrder,
  type KanbanStage,
  type RegionZone,
  type SchedulePeriod,
} from '@/types/order';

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

/**
 * Normaliza o checklist de subtarefas de fabricação garantindo todas as 4 chaves booleanas.
 */
export function normalizeFabricationChecklist(
  checklist?: FabricationChecklist | null,
  fabricationCompleted?: boolean
): Record<FabricationSubstage, boolean> {
  const hasExplicitEntries = Boolean(checklist && Object.keys(checklist).length > 0);
  const fallbackAllDone = Boolean(fabricationCompleted && !hasExplicitEntries);

  return {
    corte_marcenaria: checklist?.corte_marcenaria ?? fallbackAllDone,
    estofamento: checklist?.estofamento ?? fallbackAllDone,
    acabamento: checklist?.acabamento ?? fallbackAllDone,
    checklist_qualidade: checklist?.checklist_qualidade ?? fallbackAllDone,
  };
}

/**
 * Retorna true quando todas as subtarefas de fabricação estão concluídas.
 */
export function isFabricationChecklistComplete(
  checklist?: FabricationChecklist | null,
  fabricationCompleted?: boolean
): boolean {
  const normalized = normalizeFabricationChecklist(checklist, fabricationCompleted);
  return FABRICATION_SUBSTAGES.every((sub) => normalized[sub.id]);
}

/**
 * Retorna a primeira subtarefa de fabricação ainda pendente (ou a última se todas estiverem concluídas).
 */
export function getNextPendingSubstage(
  checklist?: FabricationChecklist | null
): FabricationSubstage {
  const normalized = normalizeFabricationChecklist(checklist);
  const pending = FABRICATION_SUBSTAGES.find((sub) => !normalized[sub.id]);
  return pending ? pending.id : 'checklist_qualidade';
}

/**
 * Normaliza o patch de checklist de fabricação, derivando `fabricationCompleted` e `fabricationSubstage` quando omitidos.
 */
export function resolveFabricationPatch<
  T extends Partial<
    Pick<KanbanOrder, 'fabricationChecklist' | 'fabricationCompleted' | 'fabricationSubstage'>
  >,
>(current: Pick<KanbanOrder, 'fabricationChecklist'>, patch: T): T {
  if (!patch.fabricationChecklist) return patch;

  const checklist = normalizeFabricationChecklist({
    ...current.fabricationChecklist,
    ...patch.fabricationChecklist,
  });

  return {
    ...patch,
    fabricationChecklist: checklist,
    fabricationCompleted: patch.fabricationCompleted ?? isFabricationChecklistComplete(checklist),
    fabricationSubstage: patch.fabricationSubstage ?? getNextPendingSubstage(checklist),
  };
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
  current: Pick<
    KanbanOrder,
    'stage' | 'paymentStatus' | 'paymentCode' | 'fabricationCompleted' | 'fabricationChecklist'
  >,
  nextPatch: Partial<
    Pick<
      KanbanOrder,
      'stage' | 'paymentStatus' | 'paymentCode' | 'fabricationCompleted' | 'fabricationChecklist'
    >
  >
): string | null {
  const nextStage = nextPatch.stage ?? current.stage;
  const effectivePaymentStatus = nextPatch.paymentStatus ?? current.paymentStatus;
  const effectivePaymentCode = (nextPatch.paymentCode ?? current.paymentCode ?? '').trim();
  const effectiveFabCompleted =
    nextPatch.fabricationCompleted ??
    (nextPatch.fabricationChecklist
      ? isFabricationChecklistComplete(nextPatch.fabricationChecklist)
      : Boolean(
          current.fabricationCompleted ||
            (current.fabricationChecklist &&
              isFabricationChecklistComplete(current.fabricationChecklist))
        ));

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
  current: Pick<
    KanbanOrder,
    'stage' | 'paymentStatus' | 'paymentCode' | 'fabricationCompleted' | 'fabricationChecklist'
  >,
  nextPatch: Partial<
    Pick<
      KanbanOrder,
      'stage' | 'paymentStatus' | 'paymentCode' | 'fabricationCompleted' | 'fabricationChecklist'
    >
  >
): void {
  const reason = getTransitionBlockReason(current, nextPatch);
  if (reason) {
    throw new OrderTransitionError(reason);
  }
}

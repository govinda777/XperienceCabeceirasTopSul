'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  ChevronRight,
  CreditCard,
  Fuel,
  MapPin,
  Plus,
  Route,
  Wrench,
} from 'lucide-react';
import {
  FABRICATION_SUBSTAGES,
  KANBAN_STAGES,
  PAYMENT_STATUS_LABELS,
  type FabricationSubstage,
  type KanbanOrder,
  type KanbanStage,
  type PaymentStatus,
  type RegionZone,
  type SchedulePeriod,
} from '@/types/order';
import { cn } from '@/lib/utils';

const PERIOD_LABELS: Record<SchedulePeriod, string> = {
  manha: 'Manhã (08h–12h)',
  tarde: 'Tarde (13h–17h)',
  noite: 'Noite (18h–21h)',
};

const PERIOD_ORDER: Record<SchedulePeriod, number> = {
  manha: 1,
  tarde: 2,
  noite: 3,
};

const ZONE_DISTANCE_ESTIMATE_KM: Record<RegionZone, number> = {
  'Zona Sul': 12,
  'Zona Oeste': 18,
  Centro: 15,
  'Zona Leste': 24,
  'Zona Norte': 22,
  'Grande SP': 32,
};

export function KanbanBoard({
  initialOrders,
  actorAddress,
}: {
  initialOrders: KanbanOrder[];
  actorAddress: string;
}) {
  const [orders, setOrders] = useState<KanbanOrder[]>(initialOrders);
  const [showNewForm, setShowNewForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newProduct, setNewProduct] = useState('');
  const [newNeighborhood, setNewNeighborhood] = useState('');
  const [newZone, setNewZone] = useState<RegionZone>('Zona Sul');

  useEffect(() => {
    fetch(`/api/orders?role=team&actorAddress=${encodeURIComponent(actorAddress)}`, {
      headers: { 'x-user-address': actorAddress },
    })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data?.orders)) {
          setOrders(data.orders);
        }
      })
      .catch(() => {});
  }, [actorAddress]);

  async function persistPatch(id: string, patch: Partial<KanbanOrder>) {
    try {
      await fetch('/api/orders', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-user-address': actorAddress,
        },
        body: JSON.stringify({ id, actorAddress, patch }),
      });
    } catch {
      // Mantém estado otimista
    }
  }

  function moveStage(orderId: string, nextStage: KanbanStage) {
    const patch: Partial<KanbanOrder> = {
      stage: nextStage,
      ...(nextStage === 'orcamento_aprovado' ? { recordType: 'order' } : {}),
    };
    setOrders((prev) =>
      prev.map((order) => {
        if (order._id !== orderId) return order;
        return {
          ...order,
          ...patch,
          fabricationSubstage:
            nextStage === 'fabricacao' && !order.fabricationSubstage
              ? 'corte_marcenaria'
              : order.fabricationSubstage,
        };
      })
    );
    void persistPatch(orderId, patch);
  }

  function updateSubstage(orderId: string, substage: FabricationSubstage) {
    setOrders((prev) =>
      prev.map((order) =>
        order._id === orderId ? { ...order, fabricationSubstage: substage } : order
      )
    );
    void persistPatch(orderId, { fabricationSubstage: substage });
  }

  function updatePaymentStatus(orderId: string, paymentStatus: PaymentStatus) {
    setOrders((prev) =>
      prev.map((order) =>
        order._id === orderId ? { ...order, paymentStatus } : order
      )
    );
    void persistPatch(orderId, { paymentStatus });
  }

  function updateSchedule(
    orderId: string,
    field: 'scheduledDate' | 'scheduledPeriod',
    value: string
  ) {
    setOrders((prev) =>
      prev.map((order) =>
        order._id === orderId ? { ...order, [field]: value } : order
      )
    );
    void persistPatch(orderId, { [field]: value });
  }

  async function handleAddOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim() || !newProduct.trim()) return;

    const payload = {
      thirdwebAddress: actorAddress,
      customerName: newName.trim(),
      phone: newPhone.trim() || '(11) 90000-0000',
      profile: 'reforma_completa' as const,
      productSummary: newProduct.trim(),
      bedSize: 'Queen (158 cm)',
      fabricChoice: 'Linho Areia',
      hasOutlets: true,
      neighborhood: newNeighborhood.trim() || 'Moema',
      regionZone: newZone,
    };

    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-address': actorAddress,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data?.lead) {
        setOrders((prev) => [data.lead, ...prev]);
      }
    } catch {
      const fallback: KanbanOrder = {
        _id: `ord-${Date.now()}`,
        recordType: 'lead',
        paymentStatus: 'pending',
        ...payload,
        stage: 'prospeccao',
      };
      setOrders((prev) => [fallback, ...prev]);
    }

    setNewName('');
    setNewPhone('');
    setNewProduct('');
    setNewNeighborhood('');
    setShowNewForm(false);
  }

  const routeGroups = useMemo(() => {
    const logisticsOrders = orders.filter(
      (o) => o.stage === 'logistica_instalacao' && o.scheduledDate
    );

    const byDate = new Map<string, KanbanOrder[]>();
    for (const item of logisticsOrders) {
      const key = item.scheduledDate || 'Sem data';
      const list = byDate.get(key) || [];
      list.push(item);
      byDate.set(key, list);
    }

    return Array.from(byDate.entries()).map(([date, list]) => {
      const sorted = [...list].sort(
        (a, b) =>
          (PERIOD_ORDER[a.scheduledPeriod || 'manha'] || 9) -
          (PERIOD_ORDER[b.scheduledPeriod || 'manha'] || 9)
      );
      const uniqueZones = new Set(sorted.map((o) => o.regionZone));
      const sameZoneOptimized = sorted.length > 1 && uniqueZones.size === 1;
      const estimatedKmSaved = sameZoneOptimized
        ? ZONE_DISTANCE_ESTIMATE_KM[sorted[0].regionZone]
        : 0;

      return {
        date,
        orders: sorted,
        sameZoneOptimized,
        estimatedKmSaved,
      };
    });
  }, [orders]);

  return (
    <div className="space-y-8">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-areia-borda bg-white p-4 shadow-sm">
        <div>
          <h2 className="font-serif text-xl font-semibold text-grafite-noturno">
            Linha de Produção & Logística (Kanban)
          </h2>
          <p className="text-xs text-grafite-suave">
            Acompanhe da entrada do pedido às subetapas de fábrica, agendamento e melhor rota.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowNewForm((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-full bg-esmeralda px-4 py-2 text-xs font-semibold text-white transition hover:bg-esmeralda-hover"
        >
          <Plus className="h-4 w-4" />
          Novo Pedido / Lead
        </button>
      </div>

      {showNewForm && (
        <form
          onSubmit={handleAddOrder}
          className="grid gap-3 rounded-2xl border border-areia-borda bg-white p-5 shadow-sm sm:grid-cols-5"
        >
          <input
            type="text"
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nome do cliente"
            className="rounded-xl border border-areia-borda bg-areia-linho/40 px-3 py-2 text-xs outline-none focus:border-esmeralda"
          />
          <input
            type="text"
            value={newPhone}
            onChange={(e) => setNewPhone(e.target.value)}
            placeholder="WhatsApp"
            className="rounded-xl border border-areia-borda bg-areia-linho/40 px-3 py-2 text-xs outline-none focus:border-esmeralda"
          />
          <input
            type="text"
            required
            value={newProduct}
            onChange={(e) => setNewProduct(e.target.value)}
            placeholder="Produto / Combo"
            className="rounded-xl border border-areia-borda bg-areia-linho/40 px-3 py-2 text-xs outline-none focus:border-esmeralda"
          />
          <div className="flex gap-2">
            <input
              type="text"
              value={newNeighborhood}
              onChange={(e) => setNewNeighborhood(e.target.value)}
              placeholder="Bairro"
              className="w-1/2 rounded-xl border border-areia-borda bg-areia-linho/40 px-3 py-2 text-xs outline-none focus:border-esmeralda"
            />
            <select
              value={newZone}
              onChange={(e) => setNewZone(e.target.value as RegionZone)}
              className="w-1/2 rounded-xl border border-areia-borda bg-areia-linho/40 px-2 py-2 text-xs outline-none focus:border-esmeralda"
            >
              <option value="Zona Sul">Zona Sul</option>
              <option value="Zona Oeste">Zona Oeste</option>
              <option value="Centro">Centro</option>
              <option value="Zona Leste">Zona Leste</option>
              <option value="Zona Norte">Zona Norte</option>
              <option value="Grande SP">Grande SP</option>
            </select>
          </div>
          <button
            type="submit"
            className="rounded-xl bg-grafite-noturno px-4 py-2 text-xs font-semibold text-white hover:bg-grafite-suave"
          >
            Adicionar ao Kanban
          </button>
        </form>
      )}

      {/* Colunas do Kanban */}
      <div className="grid gap-4 lg:grid-cols-5">
        {KANBAN_STAGES.map((stage, stageIndex) => {
          const columnOrders = orders.filter((o) => o.stage === stage.id);
          const nextStage = KANBAN_STAGES[stageIndex + 1]?.id;

          return (
            <div
              key={stage.id}
              className="flex flex-col rounded-2xl border border-areia-borda bg-areia-suave/50 p-3"
            >
              <div className="mb-3 border-b border-areia-borda pb-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-grafite-noturno">
                    {stage.label}
                  </h3>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-madeira">
                    {columnOrders.length}
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-snug text-grafite-suave">
                  {stage.description}
                </p>
              </div>

              <div className="space-y-3">
                {columnOrders.map((order) => (
                  <div
                    key={order._id}
                    className="rounded-xl border border-areia-borda bg-white p-3 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-semibold text-grafite-noturno text-sm">
                        {order.customerName}
                      </div>
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-[10px] font-semibold',
                          order.recordType === 'lead'
                            ? 'bg-madeira-claro text-madeira'
                            : 'bg-esmeralda-claro text-esmeralda'
                        )}
                      >
                        {order.recordType === 'lead' ? 'Lead CRM' : 'Pedido'}
                      </span>
                    </div>

                    <p className="mt-1 text-xs font-medium text-esmeralda">
                      {order.productSummary}
                    </p>
                    <p className="mt-1 text-[11px] text-grafite-suave">
                      {order.bedSize} · {order.fabricChoice}
                    </p>
                    <p className="mt-1 flex items-center gap-1 text-[11px] text-grafite-suave">
                      <MapPin className="h-3 w-3 text-madeira" />
                      {order.neighborhood} ({order.regionZone})
                    </p>

                    <div className="mt-2 flex items-center justify-between gap-1.5 border-t border-areia-borda pt-2">
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-grafite-suave">
                        <CreditCard className="h-3 w-3 text-madeira" />
                        Pagamento
                      </span>
                      <select
                        value={order.paymentStatus}
                        onChange={(e) =>
                          updatePaymentStatus(order._id, e.target.value as PaymentStatus)
                        }
                        className="rounded-md border border-areia-borda bg-areia-linho/60 px-1.5 py-0.5 text-[10px] font-medium"
                      >
                        {Object.entries(PAYMENT_STATUS_LABELS).map(([key, label]) => (
                          <option key={key} value={key}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {order.stage === 'fabricacao' && (
                      <div className="mt-2.5 border-t border-areia-borda pt-2">
                        <label className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase text-madeira">
                          <Wrench className="h-3 w-3" />
                          Subetapa da Fábrica
                        </label>
                        <select
                          value={order.fabricationSubstage || 'corte_marcenaria'}
                          onChange={(e) =>
                            updateSubstage(order._id, e.target.value as FabricationSubstage)
                          }
                          className="w-full rounded-lg border border-areia-borda bg-areia-linho/50 px-2 py-1 text-[11px] outline-none"
                        >
                          {FABRICATION_SUBSTAGES.map((sub) => (
                            <option key={sub.id} value={sub.id}>
                              {sub.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {order.stage === 'logistica_instalacao' && (
                      <div className="mt-2.5 space-y-1.5 border-t border-areia-borda pt-2">
                        <label className="flex items-center gap-1 text-[10px] font-semibold uppercase text-esmeralda">
                          <Calendar className="h-3 w-3" />
                          Agendamento
                        </label>
                        <input
                          type="date"
                          value={order.scheduledDate || ''}
                          onChange={(e) =>
                            updateSchedule(order._id, 'scheduledDate', e.target.value)
                          }
                          className="w-full rounded-lg border border-areia-borda bg-areia-linho/50 px-2 py-1 text-[11px]"
                        />
                        <select
                          value={order.scheduledPeriod || 'manha'}
                          onChange={(e) =>
                            updateSchedule(order._id, 'scheduledPeriod', e.target.value)
                          }
                          className="w-full rounded-lg border border-areia-borda bg-areia-linho/50 px-2 py-1 text-[11px]"
                        >
                          <option value="manha">Manhã (08h–12h)</option>
                          <option value="tarde">Tarde (13h–17h)</option>
                          <option value="noite">Noite (18h–21h)</option>
                        </select>
                      </div>
                    )}

                    {nextStage && (
                      <button
                        type="button"
                        onClick={() => moveStage(order._id, nextStage)}
                        className="mt-3 inline-flex w-full items-center justify-center gap-1 rounded-lg border border-areia-borda bg-areia-linho py-1.5 text-[11px] font-semibold text-grafite-noturno transition hover:bg-esmeralda hover:text-white"
                      >
                        <span>
                          {order.stage === 'prospeccao'
                            ? 'Converter Lead em Pedido'
                            : 'Avançar etapa'}
                        </span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Roteirizador Inteligente */}
      <div className="rounded-3xl border border-areia-borda bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-areia-borda pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-esmeralda-claro text-esmeralda">
              <Route className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-serif text-xl font-semibold text-grafite-noturno">
                Cálculo da Melhor Rota & Agendamento Agrupado
              </h3>
              <p className="text-xs text-grafite-suave">
                Agrupa instalações na mesma região e dia (ex.: manhã + noite) para economizar combustível e trajeto.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {routeGroups.length === 0 ? (
            <p className="text-xs text-grafite-suave">
              Agende uma data nos cards de <strong>Logística & Instalação</strong> para calcular as rotas do dia.
            </p>
          ) : (
            routeGroups.map((group) => (
              <div
                key={group.date}
                className={cn(
                  'rounded-2xl border p-4',
                  group.sameZoneOptimized
                    ? 'border-esmeralda bg-esmeralda-claro/30'
                    : 'border-areia-borda bg-areia-linho/50'
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-grafite-noturno">
                    Rota do dia {group.date}
                  </span>
                  {group.sameZoneOptimized ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-esmeralda px-2.5 py-0.5 text-[11px] font-semibold text-white">
                      <Fuel className="h-3 w-3" />
                      Rota otimizada (~{group.estimatedKmSaved} km economizados)
                    </span>
                  ) : (
                    <span className="rounded-full bg-madeira-claro px-2.5 py-0.5 text-[11px] font-medium text-madeira">
                      {group.orders.length} parada(s)
                    </span>
                  )}
                </div>

                <ol className="mt-3 space-y-2 text-xs text-grafite-noturno">
                  {group.orders.map((stop, idx) => (
                    <li key={stop._id} className="flex items-center justify-between rounded-xl bg-white px-3 py-2">
                      <span>
                        <strong>{idx + 1}.</strong> {stop.neighborhood} ({stop.regionZone}) —{' '}
                        {stop.customerName}
                      </span>
                      <span className="text-[11px] font-medium text-madeira">
                        {PERIOD_LABELS[stop.scheduledPeriod || 'manha']}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

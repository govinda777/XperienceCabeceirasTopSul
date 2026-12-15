'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ConnectButton, useActiveAccount } from 'thirdweb/react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Lock,
  Package,
  ShieldCheck,
} from 'lucide-react';
import { thirdwebClient, isThirdwebConfigured } from '@/lib/thirdweb';
import {
  CUSTOMER_VISIBLE_STAGES,
  FABRICATION_SUBSTAGES,
  KANBAN_STAGES,
  PAYMENT_STATUS_LABELS,
  type KanbanOrder,
} from '@/types/order';
import { cn } from '@/lib/utils';

export default function MyOrdersPage() {
  const account = useActiveAccount();
  const [demoCustomerId, setDemoCustomerId] = useState<string | null>(null);
  const [orders, setOrders] = useState<KanbanOrder[]>([]);

  const activeCustomerId = account?.address || demoCustomerId;

  useEffect(() => {
    if (!activeCustomerId) return;
    fetch(`/api/orders?role=customer&customerId=${encodeURIComponent(activeCustomerId)}`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data?.orders)) {
          setOrders(data.orders);
        }
      })
      .catch(() => {});
  }, [activeCustomerId]);

  const publicStages = KANBAN_STAGES.filter((s) => CUSTOMER_VISIBLE_STAGES.includes(s.id));

  return (
    <div className="min-h-screen bg-areia-linho text-grafite-noturno">
      <header className="border-b border-areia-borda bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-areia-borda px-3 py-1.5 text-xs font-medium text-grafite-suave hover:bg-areia-linho"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Voltar ao site
            </Link>
            <div>
              <h1 className="font-serif text-lg font-semibold text-grafite-noturno">
                Meus Pedidos · Cabeceiras Top Sul
              </h1>
              <p className="text-[11px] text-madeira">
                Acompanhamento exclusivo do seu pedido em tempo real
              </p>
            </div>
          </div>

          {isThirdwebConfigured ? (
            <ConnectButton client={thirdwebClient} theme="light" />
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-esmeralda-claro px-3 py-1.5 text-xs font-medium text-esmeralda">
              <ShieldCheck className="h-3.5 w-3.5" />
              Acesso Isolado (Demo)
            </span>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        {!activeCustomerId ? (
          <div className="mx-auto max-w-md rounded-3xl border border-areia-borda bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-areia-suave text-madeira">
              <Lock className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-serif text-2xl font-semibold text-grafite-noturno">
              Acompanhe seu Pedido
            </h2>
            <p className="mt-2 text-sm text-grafite-suave">
              Entre com segurança via <strong>thirdweb</strong> para visualizar apenas os seus pedidos,
              etapa da fabricação e data agendada de instalação.
            </p>

            <div className="mt-6 flex flex-col items-center gap-3">
              {isThirdwebConfigured ? (
                <ConnectButton client={thirdwebClient} theme="light" />
              ) : (
                <div className="flex w-full flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => setDemoCustomerId('demo-customer-1')}
                    className="rounded-full bg-esmeralda px-5 py-2.5 text-xs font-semibold text-white hover:bg-esmeralda-hover"
                  >
                    Entrar como Cliente 1 (Carlos / Fernanda)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDemoCustomerId('demo-customer-2')}
                    className="rounded-full border border-areia-borda bg-areia-linho px-5 py-2.5 text-xs font-semibold text-grafite-noturno hover:bg-areia-suave"
                  >
                    Entrar como Cliente 2 (Beatriz / Rafael)
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-areia-borda bg-white p-4">
              <div>
                <p className="text-xs font-semibold text-esmeralda">
                  Isolamento de Dados Ativo (RLS)
                </p>
                <p className="text-xs text-grafite-suave">
                  Exibindo apenas os pedidos vinculados a <code>{activeCustomerId}</code>. Colunas internas da fábrica ficam ocultas.
                </p>
              </div>
              {!isThirdwebConfigured && (
                <button
                  type="button"
                  onClick={() => setDemoCustomerId(null)}
                  className="rounded-full border border-areia-borda px-3 py-1 text-xs font-medium text-grafite-suave hover:bg-areia-linho"
                >
                  Trocar cliente demo
                </button>
              )}
            </div>

            {orders.length === 0 ? (
              <div className="rounded-2xl border border-areia-borda bg-white p-8 text-center text-sm text-grafite-suave">
                Nenhum pedido encontrado para esta conta no momento.
              </div>
            ) : (
              orders.map((order) => {
                const currentIdx = publicStages.findIndex((s) => s.id === order.stage);
                const substageLabel = FABRICATION_SUBSTAGES.find(
                  (sub) => sub.id === order.fabricationSubstage
                )?.label;

                return (
                  <div
                    key={order._id}
                    className="rounded-3xl border border-areia-borda bg-white p-6 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-areia-borda pb-4">
                      <div>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-madeira">
                          <Package className="h-4 w-4" />
                          {order.productSummary}
                        </span>
                        <h3 className="mt-1 font-serif text-xl font-semibold text-grafite-noturno">
                          {order.customerName}
                        </h3>
                        <p className="mt-1 text-xs text-grafite-suave">
                          {order.bedSize} · {order.fabricChoice} · {order.neighborhood} ({order.regionZone})
                        </p>
                      </div>

                      <span className="rounded-full bg-esmeralda-claro px-3 py-1 text-xs font-semibold text-esmeralda">
                        {PAYMENT_STATUS_LABELS[order.paymentStatus]}
                      </span>
                    </div>

                    <div className="mt-5 grid gap-3 sm:grid-cols-4">
                      {publicStages.map((stage, idx) => {
                        const completed = idx <= currentIdx;
                        return (
                          <div
                            key={stage.id}
                            className={cn(
                              'rounded-2xl border p-3 text-xs',
                              completed
                                ? 'border-esmeralda bg-esmeralda-claro/40 text-grafite-noturno'
                                : 'border-areia-borda bg-areia-linho/40 text-grafite-suave'
                            )}
                          >
                            <div className="flex items-center gap-1.5 font-semibold">
                              <CheckCircle2
                                className={cn(
                                  'h-4 w-4',
                                  completed ? 'text-esmeralda' : 'text-areia-borda'
                                )}
                              />
                              <span>{stage.label}</span>
                            </div>
                            {stage.id === 'fabricacao' && order.stage === 'fabricacao' && substageLabel && (
                              <p className="mt-1.5 text-[11px] font-medium text-esmeralda">
                                Etapa atual: {substageLabel}
                              </p>
                            )}
                            {stage.id === 'logistica_instalacao' && order.scheduledDate && (
                              <p className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-madeira">
                                <Calendar className="h-3 w-3" />
                                {order.scheduledDate} ({order.scheduledPeriod})
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </main>
    </div>
  );
}

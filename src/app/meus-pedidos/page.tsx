'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ConnectButton,
  useActiveAccount,
  useActiveWallet,
  useDisconnect,
  useProfiles,
} from 'thirdweb/react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Lock,
  LogOut,
  Package,
  ShieldCheck,
  User,
} from 'lucide-react';
import { thirdwebClient, thirdwebWallets, isThirdwebConfigured } from '@/lib/thirdweb';
import { type ClientSessionInfo, logoutSession, syncAuthenticatedSession } from '@/lib/auth';
import {
  CUSTOMER_VISIBLE_STAGES,
  FABRICATION_SUBSTAGES,
  KANBAN_STAGES,
  PAYMENT_STATUS_LABELS,
  type KanbanOrder,
} from '@/types/order';
import {
  formatScheduleDisplay,
  normalizeFabricationChecklist,
} from '@/domain/order-rules';
import { cn } from '@/lib/utils';

export default function MyOrdersPage() {
  const account = useActiveAccount();
  const activeWallet = useActiveWallet();
  const { disconnect } = useDisconnect();
  const { data: profiles } = useProfiles({ client: thirdwebClient });
  const profileDetails = profiles?.[0]?.details as
    | { name?: string; givenName?: string; email?: string }
    | undefined;
  const userEmail =
    profiles?.find((p) => 'email' in (p.details || {}))?.details?.email || null;
  const displayName =
    profileDetails?.name ||
    profileDetails?.givenName ||
    (userEmail ? userEmail.split('@')[0] : 'Cliente');
  const [session, setSession] = useState<ClientSessionInfo | null>(null);
  const [checkingRole, setCheckingRole] = useState(false);
  const [orders, setOrders] = useState<KanbanOrder[]>([]);

  useEffect(() => {
    let active = true;
    async function syncSession() {
      if (account) {
        setCheckingRole(true);
        try {
          const resolved = await syncAuthenticatedSession(
            account,
            displayName || undefined,
            undefined,
            userEmail || undefined
          );
          if (active) setSession(resolved);
        } finally {
          if (active) setCheckingRole(false);
        }
        return;
      }
      if (active) setSession(null);
    }
    syncSession();
    return () => {
      active = false;
    };
  }, [account, displayName, userEmail]);

  const activeCustomerId = session?.id || null;

  useEffect(() => {
    if (!activeCustomerId) return;
    fetch('/api/orders?role=customer', {
      credentials: 'include',
    })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data?.orders)) {
          setOrders(data.orders);
        }
      })
      .catch(() => {
        setOrders([]);
      });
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

          <div className="flex items-center gap-3">
            {session?.isCollaborator && (
              <Link
                href="/interno"
                className="rounded-full bg-madeira-claro px-3 py-1.5 text-xs font-medium text-madeira hover:bg-areia-suave"
              >
                Ir ao Painel Colaborador
              </Link>
            )}
            {account ? (
              <>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-areia-borda bg-white px-3.5 py-2 text-xs font-medium text-grafite-noturno">
                  <User className="h-3.5 w-3.5 text-esmeralda" />
                  <span>{displayName}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    void logoutSession();
                    if (activeWallet) disconnect(activeWallet);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-areia-borda bg-white px-3.5 py-2 text-xs font-semibold text-grafite-suave transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sair</span>
                </button>
              </>
            ) : isThirdwebConfigured ? (
              <ConnectButton
                client={thirdwebClient}
                wallets={thirdwebWallets}
                theme="light"
                connectButton={{ label: 'Entrar com E-mail' }}
                connectModal={{
                  title: 'Meus Pedidos — Entrar',
                  size: 'compact',
                }}
              />
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800">
                <ShieldCheck className="h-3.5 w-3.5" />
                thirdweb não configurado
              </span>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        {!account ? (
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
                <ConnectButton
                  client={thirdwebClient}
                  wallets={thirdwebWallets}
                  theme="light"
                  connectButton={{ label: 'Entrar com E-mail' }}
                  connectModal={{
                    title: 'Meus Pedidos — Entrar',
                    size: 'compact',
                  }}
                />
              ) : (
                <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                  Configure <code>NEXT_PUBLIC_THIRDWEB_CLIENT_ID</code> no{' '}
                  <code>.env.local</code> para habilitar o login por e-mail via thirdweb.
                </p>
              )}
            </div>
          </div>
        ) : !activeCustomerId ? (
          <div className="mx-auto max-w-md rounded-3xl border border-areia-borda bg-white p-8 text-center shadow-sm">
            {checkingRole ? (
              <p className="text-sm text-grafite-suave">Validando sua conta...</p>
            ) : (
              <p className="text-sm text-grafite-suave">
                Não foi possível carregar sua sessão de pedidos. Atualize a página para tentar novamente.
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-areia-borda bg-white p-4">
              <div>
                <p className="text-xs font-semibold text-esmeralda">
                  Olá, {displayName}!
                </p>
                <p className="text-xs text-grafite-suave">
                  Acompanhe aqui o andamento da fabricação e a data agendada de instalação dos seus pedidos.
                </p>
              </div>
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
                        const isCompleted =
                          idx < currentIdx ||
                          (stage.id === 'concluido' && order.stage === 'concluido');
                        const isInProgress =
                          idx === currentIdx && stage.id !== 'concluido';

                        return (
                          <div
                            key={stage.id}
                            className={cn(
                              'rounded-2xl border p-3 text-xs',
                              isCompleted
                                ? 'border-esmeralda bg-esmeralda-claro/40 text-grafite-noturno'
                                : isInProgress
                                ? 'border-amber-500/70 bg-amber-50/70 text-grafite-noturno'
                                : 'border-areia-borda bg-areia-linho/40 text-grafite-suave'
                            )}
                          >
                            <div className="flex items-center justify-between gap-2 font-semibold">
                              <div className="flex items-center gap-1.5">
                                {isCompleted ? (
                                  <CheckCircle2 className="h-4 w-4 shrink-0 text-esmeralda" />
                                ) : isInProgress ? (
                                  <Clock className="h-4 w-4 shrink-0 text-amber-600" />
                                ) : (
                                  <Circle className="h-4 w-4 shrink-0 text-areia-borda" />
                                )}
                                <span>{stage.label}</span>
                              </div>
                              {isInProgress && (
                                <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                                  Em andamento
                                </span>
                              )}
                            </div>

                            {stage.id === 'fabricacao' && order.stage === 'fabricacao' && (() => {
                              const checklist = normalizeFabricationChecklist(
                                order.fabricationChecklist,
                                order.fabricationCompleted
                              );
                              const doneCount = FABRICATION_SUBSTAGES.filter(
                                (sub) => checklist[sub.id]
                              ).length;
                              const activeSubstageId = order.fabricationSubstage;

                              return (
                                <div className="mt-2.5 space-y-1.5 border-t border-amber-200/80 pt-2">
                                  <p className="text-[10px] font-semibold uppercase tracking-wide text-amber-900">
                                    Checklist de fabricação ({doneCount}/{FABRICATION_SUBSTAGES.length})
                                  </p>
                                  <ul className="space-y-1">
                                    {FABRICATION_SUBSTAGES.map((sub) => {
                                      const subDone = checklist[sub.id];
                                      const subInProgress =
                                        !subDone && activeSubstageId === sub.id;
                                      return (
                                        <li
                                          key={sub.id}
                                          className={cn(
                                            'flex items-center gap-1.5 text-[11px]',
                                            subDone
                                              ? 'font-medium text-esmeralda'
                                              : subInProgress
                                              ? 'font-semibold text-amber-900'
                                              : 'text-grafite-suave'
                                          )}
                                        >
                                          {subDone ? (
                                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-esmeralda" />
                                          ) : subInProgress ? (
                                            <Clock className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                                          ) : (
                                            <Circle className="h-3.5 w-3.5 shrink-0 text-areia-borda" />
                                          )}
                                          <span className={cn(subDone && 'line-through opacity-80')}>
                                            {sub.label}
                                          </span>
                                        </li>
                                      );
                                    })}
                                  </ul>
                                  {substageLabel && (
                                    <p className="pt-0.5 text-[10px] font-medium text-amber-800">
                                      Etapa atual: {substageLabel}
                                    </p>
                                  )}
                                </div>
                              );
                            })()}

                            {stage.id === 'logistica_instalacao' &&
                              (order.scheduledDate || order.stage === 'logistica_instalacao') && (
                                <p className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-madeira">
                                  <Calendar className="h-3 w-3 shrink-0" />
                                  <span>
                                    {formatScheduleDisplay(order.scheduledDate, order.scheduledPeriod)}
                                  </span>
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

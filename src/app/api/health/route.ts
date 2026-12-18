import { NextResponse } from 'next/server';
import { neon } from '@neondatabase/serverless';
import { resolveOrCreateUser } from '@/lib/neon';

interface ServiceCheck {
  status: 'ok' | 'error';
  latencyMs?: number;
  detail: string;
}

async function checkNeon(): Promise<ServiceCheck> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    return { status: 'error', detail: 'DATABASE_URL não configurada' };
  }
  const start = Date.now();
  try {
    const sql = neon(databaseUrl);
    await sql`SELECT 1 AS ok`;
    return { status: 'ok', latencyMs: Date.now() - start, detail: 'Conexão Postgres ativa' };
  } catch (err) {
    return {
      status: 'error',
      latencyMs: Date.now() - start,
      detail: err instanceof Error ? err.message : 'Falha na consulta ao Neon',
    };
  }
}

async function checkBackend(actorRole: string): Promise<ServiceCheck> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    return { status: 'error', detail: 'Backend sem DATABASE_URL configurada' };
  }
  const start = Date.now();
  try {
    const sql = neon(databaseUrl);
    const rows = await sql`
      SELECT
        (SELECT COUNT(*)::int FROM orders) AS orders_count,
        (SELECT COUNT(*)::int FROM users) AS users_count
    `;
    const row = rows[0] as { orders_count?: number; users_count?: number } | undefined;
    return {
      status: 'ok',
      latencyMs: Date.now() - start,
      detail: `APIs & Schema BE ativos (${row?.orders_count ?? 0} pedidos, ${row?.users_count ?? 0} usuários, role ${actorRole})`,
    };
  } catch (err) {
    return {
      status: 'error',
      latencyMs: Date.now() - start,
      detail: err instanceof Error ? err.message : 'Falha ao validar schema/rotas do Backend',
    };
  }
}

async function checkSanity(): Promise<ServiceCheck> {
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
  const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || 'production';
  const apiVersion = process.env.NEXT_PUBLIC_SANITY_API_VERSION || '2026-12-01';
  if (!projectId) {
    return { status: 'error', detail: 'NEXT_PUBLIC_SANITY_PROJECT_ID não configurado' };
  }
  const start = Date.now();
  try {
    const query = encodeURIComponent('*[_type == "siteSettings"][0]{_id}');
    const res = await fetch(
      `https://${projectId}.api.sanity.io/v${apiVersion}/data/query/${dataset}?query=${query}`,
      { cache: 'no-store' }
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return { status: 'ok', latencyMs: Date.now() - start, detail: `Dataset ${dataset} acessível` };
  } catch (err) {
    return {
      status: 'error',
      latencyMs: Date.now() - start,
      detail: err instanceof Error ? err.message : 'Falha ao consultar Sanity',
    };
  }
}

async function checkQuickNode(): Promise<ServiceCheck> {
  const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL;
  if (!rpcUrl) {
    return { status: 'error', detail: 'NEXT_PUBLIC_RPC_URL não configurada' };
  }
  const start = Date.now();
  try {
    const res = await fetch(rpcUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_blockNumber', params: [] }),
      cache: 'no-store',
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { result?: string };
    if (!data.result) throw new Error('Resposta RPC inválida');
    return { status: 'ok', latencyMs: Date.now() - start, detail: 'RPC Base Mainnet respondendo' };
  } catch (err) {
    return {
      status: 'error',
      latencyMs: Date.now() - start,
      detail: err instanceof Error ? err.message : 'Falha no RPC QuickNode',
    };
  }
}

function checkThirdweb(): ServiceCheck {
  if (!process.env.NEXT_PUBLIC_THIRDWEB_CLIENT_ID) {
    return { status: 'error', detail: 'NEXT_PUBLIC_THIRDWEB_CLIENT_ID ausente' };
  }
  return { status: 'ok', detail: 'Client ID configurado' };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const actorAddress =
    request.headers.get('x-user-address') || searchParams.get('actorAddress');

  if (!actorAddress) {
    return NextResponse.json(
      { status: 'error', message: 'Autenticação obrigatória para Health Check' },
      { status: 401 }
    );
  }

  const actor = await resolveOrCreateUser({ thirdwebAddress: actorAddress });
  if (actor.role !== 'admin' && actor.role !== 'team') {
    return NextResponse.json(
      { status: 'error', message: 'Acesso restrito a administradores/equipe' },
      { status: 403 }
    );
  }

  const includeQuickNode = searchParams.get('includeQuickNode') === 'true';

  const [neonStatus, backendStatus, sanityStatus, quickNodeStatus] = await Promise.all([
    checkNeon(),
    checkBackend(actor.role),
    checkSanity(),
    includeQuickNode ? checkQuickNode() : Promise.resolve(null),
  ]);
  const thirdwebStatus = checkThirdweb();

  const checks: Record<string, ServiceCheck> = {
    neon: neonStatus,
    backend: backendStatus,
    sanity: sanityStatus,
    thirdweb: thirdwebStatus,
    ...(quickNodeStatus ? { quicknode: quickNodeStatus } : {}),
  };

  const hasFailure = Object.values(checks).some((c) => c.status !== 'ok');

  return NextResponse.json(
    {
      status: hasFailure ? 'unhealthy' : 'healthy',
      timestamp: new Date().toISOString(),
      checks,
    },
    { status: hasFailure ? 503 : 200 }
  );
}

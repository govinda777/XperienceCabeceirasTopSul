#!/usr/bin/env node
import crypto from 'node:crypto';

const args = process.argv.slice(2);
const isApply = args.includes('--apply');
const isDryRun = args.includes('--dry-run') || !isApply;
const shouldRotate = args.includes('--rotate');
const workerArg = args.find((a) => a.startsWith('--worker='))?.split('=')[1];

const workerName =
  workerArg || process.env.CF_WORKER_NAME || 'xperience-cabeceiras-top-sul-prod';
const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
const apiToken = process.env.CLOUDFLARE_API_TOKEN;

async function cfRequest(path, options = {}) {
  const res = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}${path}`,
    {
      ...options,
      headers: {
        Authorization: `Bearer ${apiToken}`,
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    }
  );
  const data = await res.json().catch(() => null);
  return { ok: res.ok, status: res.status, data };
}

async function main() {
  console.log(
    `\n[Cloudflare Worker Secrets IaC] Modo: ${isDryRun ? 'DRY-RUN (sem alterações)' : 'APPLY'}`
  );
  console.log(`[Cloudflare Worker Secrets IaC] Worker: ${workerName}\n`);

  if (isDryRun) {
    console.log('  • [PLANEJADO] Verificar segredo AUTH_JWT_SECRET no Worker.');
    console.log(
      '  • [PLANEJADO] Provisionar AUTH_JWT_SECRET (>= 32 bytes) caso ausente (ou --rotate).'
    );
    console.log(
      '\nPara aplicar na Cloudflare, defina CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID e rode: npm run cf:secrets:sync\n'
    );
    return;
  }

  if (!apiToken || !accountId) {
    console.error(
      'Erro: CLOUDFLARE_API_TOKEN e CLOUDFLARE_ACCOUNT_ID são obrigatórios para --apply.'
    );
    process.exit(1);
  }

  const listRes = await cfRequest(`/workers/scripts/${workerName}/secrets`);
  if (!listRes.ok || !listRes.data?.success) {
    const errMsg = JSON.stringify(listRes.data?.errors || listRes.status);
    if (listRes.status === 403 || listRes.status === 401) {
      console.error(
        `Permissão insuficiente no CLOUDFLARE_API_TOKEN (HTTP ${listRes.status}) para gerenciar Worker Secrets: ${errMsg}`
      );
      process.exit(2);
    }
    throw new Error(`Falha ao listar Worker Secrets: ${errMsg}`);
  }

  const existingSecrets = Array.isArray(listRes.data.result) ? listRes.data.result : [];
  const hasAuthSecret = existingSecrets.some((s) => s.name === 'AUTH_JWT_SECRET');

  if (hasAuthSecret && !shouldRotate) {
    console.log('✅ AUTH_JWT_SECRET já está configurado no Worker (nenhuma alteração feita).');
    return;
  }

  const envSecret = process.env.AUTH_JWT_SECRET?.trim();
  if (envSecret && envSecret.length < 32) {
    console.error('Erro: AUTH_JWT_SECRET fornecido possui menos de 32 caracteres.');
    process.exit(1);
  }

  const secretValue = envSecret || crypto.randomBytes(32).toString('hex');
  const putRes = await cfRequest(`/workers/scripts/${workerName}/secrets`, {
    method: 'PUT',
    body: JSON.stringify({
      name: 'AUTH_JWT_SECRET',
      text: secretValue,
      type: 'secret_text',
    }),
  });

  if (!putRes.ok || !putRes.data?.success) {
    throw new Error(
      `Falha ao gravar AUTH_JWT_SECRET: ${JSON.stringify(putRes.data?.errors || putRes.status)}`
    );
  }

  console.log(
    `✅ AUTH_JWT_SECRET ${hasAuthSecret ? 'rotacionado' : 'provisionado'} com sucesso no Worker ${workerName}.`
  );
}

main().catch((err) => {
  console.error('[Cloudflare Worker Secrets IaC] Erro:', err);
  process.exit(1);
});

#!/usr/bin/env node
/**
 * Sanity Infrastructure-as-Code (IaC) Provisioning CLI — Cabeceiras Top Sul
 *
 * Reconcilia declarativamente o projeto Sanity a partir de `sanity/sanity.infrastructure.json`:
 * - Criação opcional do projeto (`--create-project`) caso `projectId` ainda esteja vazio
 * - Datasets (`production`, `staging`)
 * - CORS Origins (localhost, cabeceirastopsul.com.br e previews da Vercel)
 * - Webhooks de revalidação (`--with-webhooks`)
 *
 * Uso:
 *   npm run sanity:provision:dry
 *   npm run sanity:provision
 *   node scripts/sanity/provision-sanity.mjs --create-project
 */

import fs from 'fs';
import os from 'os';
import path from 'path';

const ROOT = process.cwd();
const INFRA_PATH = path.join(ROOT, 'sanity/sanity.infrastructure.json');
const API_BASE = 'https://api.sanity.io';

const args = new Set(process.argv.slice(2));
const DRY_RUN = args.has('--dry-run');
const CREATE_PROJECT = args.has('--create-project');
const WITH_WEBHOOKS = args.has('--with-webhooks');

function loadEnvLocal() {
  const envPath = path.join(ROOT, '.env.local');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

function resolveSanityAuthToken() {
  if (process.env.SANITY_MANAGEMENT_TOKEN) return process.env.SANITY_MANAGEMENT_TOKEN;
  if (process.env.SANITY_AUTH_TOKEN) return process.env.SANITY_AUTH_TOKEN;

  const cliConfigPath = path.join(os.homedir(), '.config', 'sanity', 'config.json');
  if (fs.existsSync(cliConfigPath)) {
    try {
      const cfg = JSON.parse(fs.readFileSync(cliConfigPath, 'utf8'));
      if (typeof cfg.authToken === 'string' && cfg.authToken.trim().length > 0) {
        return cfg.authToken.trim();
      }
    } catch {
      // Ignora config malformado
    }
  }
  return null;
}

async function sanityApi(method, apiPath, token, body) {
  const res = await fetch(`${API_BASE}${apiPath}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    const errMsg = typeof data === 'object' && data?.message ? data.message : text;
    throw new Error(`Sanity API ${method} ${apiPath} failed (${res.status}): ${errMsg}`);
  }

  return data;
}

async function main() {
  loadEnvLocal();
  const infra = JSON.parse(fs.readFileSync(INFRA_PATH, 'utf8'));
  let projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || infra.projectId;

  console.log(`🔧 Sanity IaC Provision — ${infra.projectName} (${DRY_RUN ? 'DRY-RUN' : 'APPLY'})`);

  if (!projectId && DRY_RUN) {
    console.log('ℹ️  projectId ainda não definido em sanity/sanity.infrastructure.json.');
    console.log('   Em modo real, use --create-project (após `npx sanity login`) ou defina NEXT_PUBLIC_SANITY_PROJECT_ID.');
    console.log(`   Datasets planejados: ${infra.datasets.map((d) => d.name).join(', ')}`);
    console.log(`   CORS planejados: ${infra.corsOrigins.length} origens`);
    return;
  }

  const token = resolveSanityAuthToken();
  if (!token) {
    console.error('❌ Nenhum token de autenticação encontrado. Rode `npx sanity login` ou defina SANITY_AUTH_TOKEN.');
    process.exit(1);
  }

  if (!projectId && CREATE_PROJECT) {
    const created = await sanityApi('POST', '/v2021-06-07/projects', token, {
      displayName: infra.projectName,
      organizationId: infra.organizationId || undefined,
    });
    projectId = created.id || created.projectId;
    infra.projectId = projectId;
    fs.writeFileSync(INFRA_PATH, `${JSON.stringify(infra, null, 2)}\n`);
    console.log(`✅ Projeto Sanity criado: ${projectId} (salvo em sanity/sanity.infrastructure.json)`);
  }

  if (!projectId) {
    console.error('❌ Defina projectId em sanity/sanity.infrastructure.json, NEXT_PUBLIC_SANITY_PROJECT_ID ou passe --create-project.');
    process.exit(1);
  }

  console.log('\n📦 [1/3] Reconciliando Datasets...');
  const existingDs = await sanityApi('GET', `/v2021-06-07/projects/${projectId}/datasets`, token);
  const existingDsMap = new Map(existingDs.map((d) => [d.name, d]));
  for (const ds of infra.datasets) {
    if (existingDsMap.has(ds.name)) {
      console.log(`  ✓ Dataset "${ds.name}" já existe`);
      continue;
    }
    if (DRY_RUN) {
      console.log(`  [dry-run] Criaria dataset "${ds.name}" (${ds.aclMode})`);
    } else {
      await sanityApi('PUT', `/v2021-06-07/projects/${projectId}/datasets/${ds.name}`, token, {
        aclMode: ds.aclMode,
      });
      console.log(`  + Dataset "${ds.name}" criado (${ds.aclMode})`);
    }
  }

  console.log('\n🌐 [2/3] Reconciliando CORS Origins...');
  const existingCors = await sanityApi('GET', `/v2021-06-07/projects/${projectId}/cors`, token);
  const existingCorsMap = new Map(existingCors.map((c) => [c.origin, c]));
  for (const item of infra.corsOrigins) {
    if (existingCorsMap.has(item.origin)) {
      console.log(`  ✓ CORS "${item.origin}" já existe`);
      continue;
    }
    if (DRY_RUN) {
      console.log(`  [dry-run] Adicionaria CORS "${item.origin}"`);
    } else {
      await sanityApi('POST', `/v2021-06-07/projects/${projectId}/cors`, token, {
        origin: item.origin,
        allowCredentials: item.allowCredentials,
      });
      console.log(`  + CORS "${item.origin}" adicionado`);
    }
  }

  if (WITH_WEBHOOKS) {
    console.log('\n🔔 [3/3] Reconciliando Webhooks...');
    const existingHooks = await sanityApi('GET', `/v2021-06-07/hooks/projects/${projectId}`, token);
    const hookNames = new Set(existingHooks.map((h) => h.name));
    for (const hook of infra.webhooks) {
      if (hookNames.has(hook.name)) {
        console.log(`  ✓ Webhook "${hook.name}" já existe`);
        continue;
      }
      if (!DRY_RUN) {
        await sanityApi('POST', `/v2021-06-07/hooks/projects/${projectId}`, token, {
          type: 'document',
          name: hook.name,
          url: hook.url,
          dataset: hook.dataset,
          httpMethod: hook.httpMethod,
          on: hook.on,
          filter: hook.filter,
          projection: hook.projection,
        });
        console.log(`  + Webhook "${hook.name}" criado`);
      }
    }
  }

  console.log('\n✅ Reconciliação Sanity concluída.');
}

main().catch((err) => {
  console.error('❌ Erro no provisionamento:', err.message);
  process.exit(1);
});

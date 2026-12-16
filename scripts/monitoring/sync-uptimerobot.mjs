#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const isDryRun = args.includes('--dry-run') || !args.includes('--apply');
const baseUrlArg = args.find((a) => a.startsWith('--base-url='))?.split('=')[1];
const baseUrl = (baseUrlArg || process.env.PUBLIC_APP_URL || 'https://www.cabeceirastopsul.com.br').replace(/\/$/, '');
const apiKey = process.env.UPTIMEROBOT_API_KEY;

const specPath = path.resolve(process.cwd(), 'monitoring/uptimerobot.infrastructure.json');
const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));

const desiredMonitors = spec.monitors.map((m) => ({
  key: m.key,
  friendly_name: m.friendlyName,
  url: m.absoluteUrl ? m.absoluteUrl : `${baseUrl}${m.path}`,
  type: spec.defaultType ?? 1,
  interval: spec.defaultIntervalSeconds ?? 300,
}));

async function postUptimeRobot(endpoint, params) {
  const body = new URLSearchParams({
    api_key: apiKey,
    format: 'json',
    ...params,
  });
  const res = await fetch(`https://api.uptimerobot.com/v2/${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!res.ok) {
    throw new Error(`UptimeRobot HTTP ${res.status} em ${endpoint}`);
  }
  const data = await res.json();
  if (data.stat !== 'ok') {
    throw new Error(`UptimeRobot erro em ${endpoint}: ${JSON.stringify(data.error || data)}`);
  }
  return data;
}

async function main() {
  console.log(`\n[UptimeRobot IaC] Modo: ${isDryRun ? 'DRY-RUN (sem alterações)' : 'APPLY'}`);
  console.log(`[UptimeRobot IaC] Base URL pública: ${baseUrl}\n`);

  if (isDryRun) {
    for (const m of desiredMonitors) {
      console.log(`  • [PLANEJADO] ${m.friendly_name} -> ${m.url} (intervalo ${m.interval}s)`);
    }
    console.log('\nPara aplicar no UptimeRobot, configure UPTIMEROBOT_API_KEY e rode: npm run monitor:sync\n');
    return;
  }

  if (!apiKey) {
    console.error('Erro: UPTIMEROBOT_API_KEY não definido no ambiente.');
    process.exit(1);
  }

  const existing = await postUptimeRobot('getMonitors', {});
  const existingUrls = new Set((existing.monitors || []).map((m) => String(m.url).replace(/\/$/, '')));

  for (const m of desiredMonitors) {
    const normalizedUrl = m.url.replace(/\/$/, '');
    if (existingUrls.has(normalizedUrl)) {
      console.log(`  ✓ [JÁ EXISTE] ${m.friendly_name} (${m.url})`);
      continue;
    }
    const created = await postUptimeRobot('newMonitor', {
      friendly_name: m.friendly_name,
      url: m.url,
      type: String(m.type),
      interval: String(m.interval),
    });
    console.log(`  + [CRIADO] ${m.friendly_name} -> ${m.url} (id: ${created.monitor?.id})`);
  }
  console.log('\nSincronização com UptimeRobot concluída.\n');
}

main().catch((err) => {
  console.error('[UptimeRobot IaC] Falha:', err.message);
  process.exit(1);
});

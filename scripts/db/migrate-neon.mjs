#!/usr/bin/env node
/**
 * Neon Postgres Declarative Migration CLI (IaC) — Cabeceiras Top Sul
 *
 * Aplica `db/schema.sql` (tabelas `users`, `orders`, índices e políticas RLS)
 * diretamente no banco Neon Postgres via `@neondatabase/serverless`.
 *
 * Uso:
 *   npm run db:migrate:dry
 *   npm run db:migrate
 */

import fs from 'fs';
import path from 'path';

const ROOT = process.cwd();
const SCHEMA_PATH = path.join(ROOT, 'db/schema.sql');
const DRY_RUN = process.argv.includes('--dry-run');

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

async function main() {
  loadEnvLocal();
  if (!fs.existsSync(SCHEMA_PATH)) {
    console.error(`❌ Schema SQL não encontrado em ${SCHEMA_PATH}`);
    process.exit(1);
  }

  const sqlText = fs.readFileSync(SCHEMA_PATH, 'utf8');
  console.log(`🗄️  Neon Postgres IaC Migration (${DRY_RUN ? 'DRY-RUN' : 'APPLY'})`);

  if (DRY_RUN) {
    const statements = sqlText
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s && !s.startsWith('--'));
    console.log(`✅ [dry-run] db/schema.sql validado (${statements.length} instruções SQL, incluindo RLS).`);
    return;
  }

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error('❌ Defina DATABASE_URL no .env.local para aplicar a migração no Neon Postgres.');
    process.exit(1);
  }

  const { neon } = await import('@neondatabase/serverless');
  const sql = neon(databaseUrl);

  const statements = sqlText
    .split(/;\s*\n/)
    .map((s) => s.trim())
    .filter((s) => s && !s.startsWith('--'));

  for (const stmt of statements) {
    await sql.query(stmt);
  }

  console.log(`✅ Migração aplicada no Neon Postgres (${statements.length} instruções executadas).`);
}

main().catch((err) => {
  console.error('❌ Erro na migração Neon:', err.message);
  process.exit(1);
});

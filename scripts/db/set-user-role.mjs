#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { neon } from '@neondatabase/serverless';

function loadDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, 'utf8');
    const match = content.match(/^DATABASE_URL=(.+)$/m);
    if (match?.[1]?.trim()) return match[1].trim();
  }
  return null;
}

async function main() {
  const args = process.argv.slice(2);
  const target = args[0];
  const role = args[1];

  const databaseUrl = loadDatabaseUrl();
  if (!databaseUrl) {
    console.error('Erro: DATABASE_URL não encontrada no ambiente nem no .env.local.');
    process.exit(1);
  }

  const sql = neon(databaseUrl);

  if (!target || target === '--list') {
    const users = await sql`
      SELECT id, thirdweb_address, role, name, email, created_at
      FROM users
      ORDER BY created_at DESC
    `;
    console.table(users);
    console.log('\nUso para alterar role: npm run user:role -- <thirdweb_address_ou_id> <customer|team|admin>\n');
    return;
  }

  if (!['customer', 'team', 'admin'].includes(role)) {
    console.error('Role inválida. Use: customer | team | admin');
    process.exit(1);
  }

  const normalized = target.trim().toLowerCase();
  const updated = await sql`
    UPDATE users
    SET role = ${role}
    WHERE LOWER(thirdweb_address) = ${normalized}
       OR LOWER(email) = ${normalized}
       OR id::text = ${normalized}
    RETURNING id, thirdweb_address, role, name, email
  `;

  if (!updated[0]) {
    console.error(`Usuário "${target}" não encontrado. Rode "npm run user:role -- --list" para ver os IDs.`);
    process.exit(1);
  }

  console.log('✅ Role atualizada com sucesso:', updated[0]);
}

main().catch((err) => {
  console.error('Erro ao atualizar role:', err.message);
  process.exit(1);
});

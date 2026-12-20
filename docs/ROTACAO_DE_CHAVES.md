# Rotação de Chaves e Segredos via Linha de Comando

> Documentos relacionados: [Variáveis de Ambiente](./VARIAVEIS_AMBIENTE.md) · [ADR-0007](./adr/0007-cloudflare-workers-builds-nativo-e-escopo-terraform.md) · [ADR-0008](./adr/0008-autenticacao-token-thirdweb-e-hardening-apis.md)

Este guia descreve os comandos para **rotacionar segredos de runtime** no Cloudflare Worker (`xperience-cabeceiras-top-sul-prod`), no **GitHub Actions** e no ambiente local (`.env.local`).

---

## Pré-requisitos

1. Autentique o Wrangler uma vez na máquina:
   ```bash
   npx wrangler login
   ```
2. Para listar os nomes dos segredos atualmente configurados no Worker (sem exibir valores):
   ```bash
   npx wrangler secret list --name xperience-cabeceiras-top-sul-prod
   ```

---

## 1. `AUTH_JWT_SECRET` (Sessão `HttpOnly` `cts_session`)

> **Impacto:** rotacionar esta chave invalida imediatamente os cookies de sessão ativos; os usuários precisarão assinar o login novamente na próxima requisição autenticada.

### Opção A — Via `wrangler` (recomendado)
```bash
openssl rand -hex 32 | npx wrangler secret put AUTH_JWT_SECRET --name xperience-cabeceiras-top-sul-prod
```

### Opção B — Via script IaC do projeto (`--rotate`)
Requer um `CLOUDFLARE_API_TOKEN` com permissão `Workers Scripts:Edit`:
```bash
CLOUDFLARE_API_TOKEN="<token_com_workers_scripts_edit>" \
CLOUDFLARE_ACCOUNT_ID="90351c5c5fe657e3495c1fb695ffbad8" \
npm run cf:secrets:sync -- --rotate
```

### Ambiente local (`.env.local`)
Atualize a linha `AUTH_JWT_SECRET=` no `.env.local` com um novo valor gerado por `openssl rand -hex 32`.

---

## 2. `TEAM_ADDRESSES` (Allowlist de Colaboradores)

```bash
printf '%s' "0xEndereco1,0xEndereco2" | npx wrangler secret put TEAM_ADDRESSES --name xperience-cabeceiras-top-sul-prod
```

> Nunca use `NEXT_PUBLIC_TEAM_ADDRESSES` (removida na ADR-0008 para não expor endereços privilegiados no bundle público).

---

## 3. `DATABASE_URL` (Neon Postgres)

1. No painel do Neon (ou via Neon CLI/API), gere uma nova senha para a role da aplicação (`cabeceiras_app` / `neondb_owner`).
2. Atualize o secret no Cloudflare Worker:
   ```bash
   printf '%s' "postgresql://usuario:nova_senha@ep-xxx-pooler.sa-east-1.aws.neon.tech/cabeceiras_db?sslmode=require" \
     | npx wrangler secret put DATABASE_URL --name xperience-cabeceiras-top-sul-prod
   ```
3. Atualize também `DATABASE_URL` no `.env.local`.

---

## 4. `SANITY_API_TOKEN` (Sanity CMS)

1. Crie um novo token em [sanity.io/manage](https://www.sanity.io/manage) → **API** → **Tokens**.
2. Grave o novo token no Worker:
   ```bash
   printf '%s' "sk_novo_token" | npx wrangler secret put SANITY_API_TOKEN --name xperience-cabeceiras-top-sul-prod
   ```
3. Atualize `.env.local` e **revogue o token antigo** no painel do Sanity após validar.

---

## 5. `NEXT_PUBLIC_THIRDWEB_CLIENT_ID` (Variável Pública de Build)

Por ser `NEXT_PUBLIC_*`, ela é embutida em **tempo de build** (não é Worker Secret):
1. Crie uma nova API Key no painel da thirdweb com os *Allowed Domains* (`www.cabeceirastopsul.xperiencehubs.com`, `localhost:3000`).
2. Atualize `NEXT_PUBLIC_THIRDWEB_CLIENT_ID` nas **Build Variables** do Worker na Cloudflare (e no fallback de [next.config.js](../next.config.js) / `.env.local`).
3. Dispare um novo build na branch `main` e só então revogue a chave anterior na thirdweb.

---

## 6. Segredos do GitHub Actions (`gh` CLI)

Para rotacionar os segredos usados pelos workflows (`terraform.yml` e `worker-secrets.yml`):

```bash
gh secret set CLOUDFLARE_API_TOKEN
gh secret set NEON_API_KEY
```

---

## 7. Validação Rápida Pós-Rotação

```bash
# 1. Confirmar que o endpoint de desafio responde 200
curl -s -o /dev/null -w "login_get=%{http_code}\n" \
  "https://www.cabeceirastopsul.xperiencehubs.com/api/auth/login?address=0x5A806D05476C7238Ab2036242b3976efCbe106D0"

# 2. Confirmar que rotas protegidas continuam bloqueando sem cookie (401)
curl -s -o /dev/null -w "orders_unauth=%{http_code}\n" \
  "https://www.cabeceirastopsul.xperiencehubs.com/api/orders"
```

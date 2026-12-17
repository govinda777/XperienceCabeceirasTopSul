# Guia de Setup & Infraestrutura (Open Source)

Este guia explica passo a passo como configurar todos os provedores do projeto **Xperience Cabeceiras Top Sul** (**Vercel**, **Sanity CMS** via Infraestrutura como Código e **thirdweb v5**) para rodar localmente ou fazer deploy em uma nova conta.

---

## 1. Pré-requisitos

- **Node.js** `18+` (recomendado `20 LTS`)
- **npm** `9+`
- Conta no **GitHub** / **Vercel** (opcional para deploy)
- Conta gratuita no **Sanity** (`sanity.io`) e na **thirdweb** (`thirdweb.com`)

### Instalação inicial

```bash
git clone https://github.com/govinda777/XperienceCabeceirasTopSul.git
cd XperienceCabeceirasTopSul
npm install --legacy-peer-deps
cp .env.example .env.local
```

> **Sem chaves configuradas:** O site funciona imediatamente em **modo demonstração local** (`npm run dev`), usando os dados padrão e as fotos reais de `public/images/galeria/`. Para habilitar edição via CMS e autenticação real, configure os provedores abaixo.

---

## 2. Configurando o Neon Postgres (Dados Privados de Pedidos e Usuários)

Para manter os dados pessoais de clientes, pedidos do Kanban e agendamentos **100% privados e isolados por usuário (RLS)** sem precisar pagar por datasets privados no Sanity, utilizamos o **Neon Postgres** (plano gratuito).

1. Crie um banco serverless no [Neon](https://neon.tech) ou integre diretamente pela **Vercel Marketplace (Neon Postgres)**.
2. Copie a connection string (`DATABASE_URL`) e adicione no `.env.local`:
   ```env
   DATABASE_URL=postgresql://usuario:senha@ep-xxxx.us-east-2.aws.neon.tech/neondb?sslmode=require
   ```
3. Valide e aplique o schema declarativo ([`db/schema.sql`](../db/schema.sql)), que cria `users`, `orders`, `order_items` e ativa as políticas de **Row-Level Security (RLS)** na criação:
   ```bash
   npm run db:migrate:dry
   npm run db:migrate
   ```
4. Detalhes das tabelas e das políticas de isolamento estão em [`docs/MODELO_DADOS_ER.md`](./MODELO_DADOS_ER.md) e [`docs/adr/0001-modelo-er-normalizado-rls-e-rbac.md`](./adr/0001-modelo-er-normalizado-rls-e-rbac.md).

---

## 3. Configurando o Sanity CMS (Infraestrutura como Código)

Todo o provisionamento do Sanity é declarativo a partir de [`sanity/sanity.infrastructure.json`](../sanity/sanity.infrastructure.json) e dos scripts em [`scripts/sanity/`](../scripts/sanity/).

### Passo A — Autenticar a CLI do Sanity (sem tokens estáticos)

```bash
npx sanity login
```

Isso salva sua sessão OAuth localmente em `~/.config/sanity/config.json`, usada automaticamente pelos scripts de provisionamento e seed.

### Passo B — Provisionar Projeto, Datasets e CORS (IaC)

1. Valide o plano em modo *dry-run*:
   ```bash
   npm run sanity:provision:dry
   ```
2. Se ainda não tiver um `projectId`, crie e reconcilie tudo automaticamente (`datasets`: `staging` e `production`, além das origens CORS):
   ```bash
   node scripts/sanity/provision-sanity.mjs --create-project
   ```
   *(Se já tiver um `projectId`, preencha-o em `sanity/sanity.infrastructure.json` ou em `NEXT_PUBLIC_SANITY_PROJECT_ID` no `.env.local` e rode `npm run sanity:provision`.)*
3. Copie o `projectId` gerado para o `.env.local`:
   ```env
   NEXT_PUBLIC_SANITY_PROJECT_ID=seu_project_id
   NEXT_PUBLIC_SANITY_DATASET=staging
   NEXT_PUBLIC_SANITY_API_VERSION=2026-12-01
   ```

### Passo C — Popular Conteúdo, SEO e Imagens (Seed Idempotente)

O script `seed-sanity.mjs` faz upload deduplicado por SHA-1 das fotos reais em `public/images/galeria/` e cria o documento singleton `siteSettings` (SEO + Hero + 6 projetos reais + 3 combos):

```bash
# 1. Validar localmente antes de enviar
npm run sanity:seed:dry

# 2. Popular dataset de staging
npm run sanity:seed:staging

# 3. Popular dataset de production (exige confirmação explícita)
npm run sanity:seed:prod
```

### Passo D — Acessar e Convidar Administradores no Painel Editorial (`/studio`)

Com o servidor rodando (`npm run dev` ou no domínio publicado na Vercel), acesse `/studio` e faça login com a conta Sanity do projeto para editar:
- **SEO & Metadados:** Título `<title>`, Meta Description, palavras-chave, URL canônica e imagem Open Graph.
- **Conteúdo:** Hero, Galeria de Projetos Reais, WhatsApp e rodapé.
- **Catálogo:** Produtos individuais (`product`) e combos/agrupamentos (`comboOffer`) — pedidos e leads ficam no **Neon Postgres** (`/interno`), não no Sanity.

> **Como liberar outro administrador no `/studio`:** acesse [sanity.io/manage](https://www.sanity.io/manage) → selecione o projeto → **Members** → **Invite members** com papel **Administrator** ou **Editor**.

---

## 4. Configurando a thirdweb v5 (Login por E-mail igual ao SobrietyChain) e Acesso do Time

A autenticação via **thirdweb SDK v5** (`src/lib/thirdweb.ts`) usa **`inAppWallet`** com login por **e-mail (código OTP), Google e Passkey** (mesmo padrão do projeto *SobrietyChain*, sem exigir carteira cripto/MetaMask) e controla o início do pré-orçamento, `/meus-pedidos` e `/interno`:

1. Acesse [thirdweb.com/dashboard/settings/api-keys](https://thirdweb.com/dashboard/settings/api-keys) e clique em **Create API Key**.
2. Em **Allowed Domains**, adicione estritamente os domínios autorizados (sem usar curingas amplos):
   - `localhost:3000`
   - `xperience-cabeceiras-top-sul.vercel.app` (e `*.vercel.app` para previews / `www.cabeceirastopsul.com.br` quando o domínio próprio estiver apontado para a Vercel)
3. Copie o **Client ID** público e preencha no `.env.local` (e na Vercel):
   ```env
   NEXT_PUBLIC_THIRDWEB_CLIENT_ID=seu_client_id_thirdweb
   ```

### Como configurar Colaboradores (Time) no `/interno`

Por padrão, toda conta nova autenticada via thirdweb entra com o perfil **`customer`** (acessa apenas `/meus-pedidos` e vê só os próprios pedidos). Para liberar o painel interno (`/interno` — Mini CRM, Kanban e Rotas) para um colaborador:

1. **Via variáveis de ambiente (recomendado para os donos/gestores iniciais):**
   Peça para o colaborador conectar a conta uma vez no site e adicione o endereço (`0x...`) nas variáveis abaixo, separados por vírgula:
   ```env
   TEAM_ADDRESSES=0xEnderecoColaborador1,0xEnderecoColaborador2
   NEXT_PUBLIC_TEAM_ADDRESSES=0xEnderecoColaborador1,0xEnderecoColaborador2
   ```
2. **Via script oficial do projeto (recomendado para promover `team` ou `admin`):**
   ```bash
   # Listar usuários já autenticados no banco
   npm run user:role -- --list

   # Promover para admin ou team pelo endereço thirdweb ou ID
   npm run user:role -- 0xEnderecoDoColaborador admin
   ```
3. **Ou diretamente no Neon Postgres (SQL Editor):**
   ```sql
   UPDATE users
   SET role = 'admin' -- ou 'team' / 'customer'
   WHERE LOWER(thirdweb_address) = LOWER('0xEnderecoDoColaborador');
   ```

> **Plano recomendado:** *Starter / Free* cobre gratuitamente até **1.000 usuários ativos/mês (MAUs)**, suficiente para a operação inicial.

---

## 5. Configurando o WhatsApp Comercial

Defina o número que receberá os resumos estruturados do **Fluxo de Pré-Atendimento Guiado** (somente dígitos, com DDI `55` + DDD):

```env
NEXT_PUBLIC_WHATSAPP_NUMBER=5511982038927
```

---

## 6. Monitoração das URLs Públicas como Código (UptimeRobot IaC)

As URLs públicas (`/`, `/#pre-orcamento`, `/meus-pedidos`, `/interno`, `/studio` e GitHub Pages) são declaradas em [`monitoring/uptimerobot.infrastructure.json`](../monitoring/uptimerobot.infrastructure.json) e sincronizadas pela API v2 do **UptimeRobot** via [`scripts/monitoring/sync-uptimerobot.mjs`](../scripts/monitoring/sync-uptimerobot.mjs):

1. No painel do [UptimeRobot](https://uptimerobot.com/), vá em **My Settings → API Settings → Main API Key** e gere sua chave.
2. Defina no `.env.local` (sem commitar):
   ```env
   PUBLIC_APP_URL=https://www.cabeceirastopsul.com.br
   UPTIMEROBOT_API_KEY=sua_api_key_uptimerobot
   ```
3. Valide o plano e sincronize os monitores:
   ```bash
   npm run monitor:dry   # Pré-visualiza todas as URLs sem alterar o UptimeRobot
   npm run monitor:sync  # Cria os monitores ausentes no UptimeRobot de forma idempotente
   ```

---

## 7. Deploy na Vercel e Checklist de Inauguração (Go-Live)

> **Importante — Vercel vs. GitHub Pages:** O GitHub Pages publica apenas uma vitrine estática (sem `/api/*`, sem `/studio` e sem gravação no Neon Postgres). Para **inaugurar em produção** com login real, captura de leads, `/meus-pedidos`, `/interno` e `/studio`, o deploy oficial deve ser feito na **Vercel**.

### Como funciona o Deploy na Vercel (Sem `VERCEL_TOKEN`)
1. O arquivo [`vercel.json`](../vercel.json) define a infraestrutura do projeto Next.js como código (região `gru1` em São Paulo, próxima ao Neon `sa-east-1`).
2. A publicação é feita pela **integração nativa GitHub ↔ Vercel** (não exige `VERCEL_TOKEN` no GitHub Actions):
   - No painel da [Vercel](https://vercel.com), importe `govinda777/XperienceCabeceirasTopSul` (**Add New → Project**).
   - Em **Settings → Environment Variables**, configure todas as variáveis do [`.env.example`](../.env.example) para *Production* e *Preview*.
   - A partir daí, todo `git push` na branch `main` dispara automaticamente:
     - O workflow [`ci.yml`](../.github/workflows/ci.yml) no GitHub Actions (`type-check`, `lint`, `db:migrate:dry`, `monitor:dry`).
     - O build e deploy completo (`/api/*`, `/interno`, `/meus-pedidos` e `/studio`) diretamente na **Vercel**.
3. *(Opcional)* Para revalidação automática ao publicar no Sanity, configure `SANITY_WEBHOOK_SECRET` e rode `node scripts/sanity/provision-sanity.mjs --with-webhooks`.

### Checklist Final antes de Inaugurar
- [ ] `DATABASE_URL` configurada e `npm run db:migrate` executado no Neon Postgres (`users`, `orders`, `order_items` + RLS ativos).
- [ ] `NEXT_PUBLIC_SANITY_PROJECT_ID` e `SANITY_API_TOKEN` configurados e `npm run sanity:seed:prod` executado.
- [ ] `NEXT_PUBLIC_THIRDWEB_CLIENT_ID` configurado com os domínios de produção em *Allowed Domains*.
- [ ] `TEAM_ADDRESSES` e `NEXT_PUBLIC_TEAM_ADDRESSES` preenchidos com as contas dos colaboradores que operarão o `/interno`.
- [ ] Administradores convidados no [sanity.io/manage](https://www.sanity.io/manage) para editar o `/studio`.
- [ ] `NEXT_PUBLIC_WHATSAPP_NUMBER` validado com o número comercial oficial.

---

## 8. Comandos de Verificação

```bash
npm run type-check      # Verificação TypeScript
npm run lint            # ESLint (Next.js)
npm run build           # Build de produção
npm run test:e2e:report # Executa testes E2E + BDD e abre o relatório HTML
```

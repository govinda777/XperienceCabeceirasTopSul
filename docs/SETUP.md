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
3. Detalhes das tabelas (`users`, `orders`) e das políticas de **Row-Level Security (RLS)** estão documentados em [`docs/MODELO_DADOS_ER.md`](./MODELO_DADOS_ER.md).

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

### Passo D — Acessar o Painel Editorial (`/studio`)

Com o servidor rodando (`npm run dev`), acesse `http://localhost:3000/studio` e faça login com a mesma conta Sanity para editar:
- **SEO & Metadados:** Título `<title>`, Meta Description, palavras-chave, URL canônica e imagem Open Graph.
- **Conteúdo:** Hero, Galeria de Projetos Reais, Combos & Linhas, WhatsApp e rodapé.
- **Operação:** Catálogo de produtos (`product`) e pedidos (`order`).

---

## 3. Configurando a thirdweb v5 (Autenticação da Área Interna)

A rota `/interno` utiliza o **thirdweb SDK v5** (`src/lib/thirdweb.ts`) para autenticar a equipe no painel de **Kanban de Produção & Roteirização**.

1. Acesse [thirdweb.com/dashboard](https://thirdweb.com/dashboard) e crie um projeto (ou selecione um existente).
2. Copie o **Client ID** público do projeto.
3. Adicione os domínios permitidos (*Allowed Domains*) nas configurações do Client ID:
   - `localhost:3000`
   - `www.cabeceirastopsul.com.br` (e o domínio preview `*.vercel.app`)
4. Preencha no `.env.local`:
   ```env
   NEXT_PUBLIC_THIRDWEB_CLIENT_ID=seu_client_id_thirdweb
   ```

> **Plano recomendado:** *Starter / Free* cobre gratuitamente até **1.000 usuários ativos/mês (MAUs)**, suficiente para a operação inicial.

---

## 4. Configurando o WhatsApp Comercial

Defina o número que receberá os resumos estruturados do **Fluxo de Pré-Atendimento Guiado** (somente dígitos, com DDI `55` + DDD):

```env
NEXT_PUBLIC_WHATSAPP_NUMBER=5511982038927
```

---

## 5. Deploy na Vercel

1. Conecte este repositório no painel da [Vercel](https://vercel.com).
2. Configure as mesmas variáveis do `.env.example` nas **Environment Variables** do projeto (`Production` e `Preview`).
3. Para deploy com webhook de revalidação automática no Sanity, adicione `SANITY_WEBHOOK_SECRET` e rode:
   ```bash
   node scripts/sanity/provision-sanity.mjs --with-webhooks
   ```

---

## 6. Comandos de Verificação

```bash
npm run type-check   # Verificação TypeScript
npm run lint         # ESLint (Next.js)
npm run build        # Build de produção
```

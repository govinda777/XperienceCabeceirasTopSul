# Guia Completo de Variáveis de Ambiente (`.env.local`) e Segurança

> Documentos relacionados: [Setup & Infraestrutura](./SETUP.md) · [Controle de Acesso & Roles](./CONTROLE_ACESSO_E_ROLES.md) · [Rotação de Chaves via CLI](./ROTACAO_DE_CHAVES.md) · [ADR-0001](./adr/0001-modelo-er-normalizado-rls-e-rbac.md)

Este documento detalha **todas as variáveis de ambiente** usadas pelo projeto, como obtê-las, **o que fica exposto no navegador / GitHub Pages vs. o que é exclusivo do servidor**, e as boas práticas de conexão com o **Neon Postgres**.

---

## 1. Análise de Exposição no GitHub Pages

O arquivo `.env.local` está listado no `.gitignore` e **nunca é enviado para o Git**.

No Next.js, existe uma divisão rígida:
- **Variáveis com prefixo `NEXT_PUBLIC_*`:** são embutidas no JavaScript enviado ao navegador (inclusive no build estático do GitHub Pages em [`.github/workflows/deploy-pages.yml`](../.github/workflows/deploy-pages.yml)). **Nunca coloque segredos nelas.**
- **Variáveis sem `NEXT_PUBLIC_*`:** existem **apenas no servidor** (API Routes da Vercel ou scripts CLI locais). Além disso, o workflow do GitHub Pages remove `src/app/api` e `src/app/studio` antes do build, garantindo que **`DATABASE_URL`, `SANITY_API_TOKEN`, `UPTIMEROBOT_API_KEY` e `TEAM_ADDRESSES` nunca vão para o GitHub Pages**.

---

## 2. Catálogo Completo de Variáveis

| Variável | Escopo | Vai para GitHub Pages? | Onde configurar | Como obter e para que serve |
| :--- | :--- | :---: | :--- | :--- |
| **`DATABASE_URL`** | Privada (Server) | **Não** | `.env.local` + Vercel | Connection string do **Neon Postgres** (`console.neon.tech`). Armazena `users`, `orders` e `order_items`. |
| **`NEXT_PUBLIC_SANITY_PROJECT_ID`** | Pública | Sim (build estático) | `.env.local` + Vercel | ID do projeto no **Sanity** (`sanity.io/manage`, ex.: `6ncet8eb`). Permite ler textos, SEO e fotos públicas. |
| **`NEXT_PUBLIC_SANITY_DATASET`** | Pública | Sim | `.env.local` + Vercel | Dataset do Sanity (`production` ou `staging`). |
| **`NEXT_PUBLIC_SANITY_API_VERSION`** | Pública | Sim | `.env.local` + Vercel | Versão da API GROQ do Sanity (ex.: `2026-12-01`). |
| **`SANITY_API_TOKEN`** | Privada (Server) | **Não** | `.env.local` + Vercel | Token de escrita/leitura autenticada do Sanity (usado em scripts/webhooks server-side). |
| **`NEXT_PUBLIC_THIRDWEB_CLIENT_ID`** | Pública | Sim | `.env.local` + Vercel + GH Pages | Client ID público da **thirdweb** (`thirdweb.com/dashboard/settings/api-keys`). Protegido por **Allowed Domains** (`localhost:3000`, `govinda777.github.io`, `www.cabeceirastopsul.com.br`). |
| **`AUTH_JWT_SECRET`** | Privada (Server) | **Não** | `.env.local` + Worker Secret (`npm run cf:secrets:sync`) | Segredo HMAC-SHA256 (≥ 32 chars) usado para assinar/validar o cookie `HttpOnly` `cts_session` (ADR-0008). |
| **`NEXT_PUBLIC_RPC_URL`** | Pública | Sim (opcional) | `.env.local` + Vercel + GH Variable | Endpoint HTTPS dedicado da **QuickNode** (ADR-0002). Protegido por **Referrer Whitelist** no painel da QuickNode. |
| **`NEXT_PUBLIC_CHAIN_ID`** | Pública | Sim | `.env.local` + Vercel | ID da rede usada no `thirdwebChain` (ex.: `8453` para Base Mainnet). |
| **`TEAM_ADDRESSES`** | Privada (Server) | **Não** | `.env.local` + Worker Secret | Lista separada por vírgula de endereços `0x...` autorizados como colaboradores (`team`) no servidor. *(Substitui `NEXT_PUBLIC_TEAM_ADDRESSES`, removida na ADR-0008).* |
| **`NEXT_PUBLIC_WHATSAPP_NUMBER`** | Pública | Sim | `.env.local` + Vercel | Número comercial do WhatsApp com DDI + DDD (ex.: `5511982038927`). |
| **`PUBLIC_APP_URL`** | CLI / Infra | **Não** | `.env.local` | URL base monitorada pelo script do UptimeRobot (ex.: `https://www.cabeceirastopsul.com.br`). |
| **`UPTIMEROBOT_API_KEY`** | Privada (CLI) | **Não** | `.env.local` | *Main API Key* do **UptimeRobot** (`dashboard.uptimerobot.com/integrations`), usada por `npm run monitor:sync`. |
| **`GOOGLE_PLACES_API_KEY`** | Privada (Server) | **Não** | `.env.local` + Vercel | *(Opcional)* Chave da Google Places API para buscar reviews ao vivo do Google Maps. |
| **`GOOGLE_PLACE_ID`** | Privada (Server) | **Não** | `.env.local` + Vercel | *(Opcional)* Place ID do perfil da Cabeceiras Top Sul no Google Maps. |

---

## 3. Análise da Conexão com o Neon Postgres (`DATABASE_URL`)

Atualmente o projeto usa `@neondatabase/serverless` (`neon(databaseUrl)`) via HTTPS em [`src/lib/neon.ts`](../src/lib/neon.ts). Essa escolha é excelente para **Vercel Serverless**, mas exige atenção a **3 pontos importantes** para produção:

1. **Direct URL vs. Pooled URL (`-pooler`):**
   - A URL direta (`ep-....sa-east-1.aws.neon.tech/neondb`) é ideal para **migrações** (`npm run db:migrate`).
   - Em **produção na Vercel** com múltiplos acessos simultâneos, o Neon recomenda usar a **Connection String Pooled** (que contém `-pooler` no host) em `DATABASE_URL` para evitar esgotamento de conexões.
2. **Transação única para `SET LOCAL` (RLS):**
   - No driver HTTP `neon()`, cada `await sql\`...\`` isolado roda em uma requisição HTTP própria — portanto, um `SET LOCAL app.current_role` em uma chamada separada não persiste na chamada seguinte.
   - Hoje o isolamento é garantido pelo filtro explícito `WHERE customer_id = ...` no servidor (`src/lib/neon.ts` + `src/app/api/orders/route.ts`). Para que a trava física de **RLS no Postgres** atue junto na mesma sessão, as queries devem ser agrupadas em `sql.transaction([...])` (ou usar `Pool` do `@neondatabase/serverless`).
3. **Owner da tabela (`neondb_owner`) vs. `FORCE ROW LEVEL SECURITY`:**
   - No PostgreSQL, o dono da tabela (`neondb_owner`) ignora políticas de RLS por padrão, a menos que a tabela tenha `ALTER TABLE ... FORCE ROW LEVEL SECURITY` ou a aplicação se conecte com uma role dedicada sem `BYPASSRLS`.
   - **Nunca** compartilhe sua `DATABASE_URL` em commits, issues ou variáveis `NEXT_PUBLIC_*`.

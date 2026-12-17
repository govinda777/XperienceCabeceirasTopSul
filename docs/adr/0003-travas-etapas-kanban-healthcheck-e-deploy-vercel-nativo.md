# ADR-0003: Travas de Transição no Kanban, Health Check de Infraestrutura e Deploy Nativo na Vercel

- **Status:** Aprovada para Implementação
- **Data:** 2026-12-17
- **Projeto:** Xperience Cabeceiras Top Sul
- **Referências:** [ADR-0001](./0001-modelo-er-normalizado-rls-e-rbac.md) · [ADR-0002](./0002-mitigacao-rpc-rps-e-migracao-quicknode.md) · [SETUP.md](../SETUP.md)

---

## 1. Contexto

1. **Governança na linha de produção (`/interno`):** sem travas de negócio no Kanban e na API, um pedido poderia avançar para fabricação antes de ser quitado ou ir para logística/instalação antes de a fábrica finalizar a produção.
2. **Observabilidade pelo Admin (`/api/health`):** ao operar com múltiplos serviços externos (Neon Postgres, Sanity CMS, thirdweb e QuickNode RPC), o administrador precisa de um endpoint único de *Health Check* para validar se toda a comunicação está saudável.
3. **Deploy contínuo sem complexidade de tokens:** em vez de gerenciar `VERCEL_TOKEN` manualmente em secrets do GitHub Actions, a própria integração nativa **GitHub ↔ Vercel** já publica a cada push na `main`, bastando manter `vercel.json` como código e um workflow simples de CI.

---

## 2. Decisão Arquitetural

### 2.1. Travas Obrigatórias de Transição de Etapas

1. **`orcamento_aprovado` → `fabricacao`:**
   - Exige **`payment_status IN ('partial', 'paid')`** (*Sinal pago* ou *Quitado*) **e** **`payment_code`** preenchido (código/transação do pagamento).
   - Validado tanto na UI (`KanbanBoard.tsx`) quanto no servidor (`PATCH /api/orders` + `validateStageTransition`), retornando **HTTP 400** se descumprido.
2. **`fabricacao` → `logistica_instalacao`:**
   - Exige **`fabrication_completed = true`** (*Subetapa da Fábrica concluída*).
   - Validado na UI e no servidor, retornando **HTTP 400** se descumprido.
3. **`qualquer etapa` → `concluido`:**
   - Exige **`payment_status = 'paid'`** (*Quitado*).
   - Validado na UI e no servidor, retornando **HTTP 400** se descumprido.

### 2.2. Endpoint de Health Check (`GET /api/health`)

- Verifica em tempo real a conectividade e latência (`ms`) de:
  - **Neon Postgres:** consulta `SELECT 1`
  - **Sanity CMS:** leitura leve via API GROQ em `siteSettings`
  - **QuickNode RPC:** chamada `eth_blockNumber` quando `NEXT_PUBLIC_RPC_URL` estiver configurada
  - **thirdweb:** verificação da presença de `NEXT_PUBLIC_THIRDWEB_CLIENT_ID`
- Retorna JSON estruturado (`healthy` / `degraded`) sem expor credenciais, consumível tanto pelo painel `/interno` (botão **Health Check** para `admin`) quanto pelo **UptimeRobot**.

### 2.3. Deploy na Vercel como Código sem `VERCEL_TOKEN`

- **`vercel.json`:** declara configuração de build Next.js, região `gru1` (São Paulo, mesma região `sa-east-1` do Neon Postgres) e headers de segurança.
- **GitHub Actions (`.github/workflows/ci.yml`):** roda `type-check`, `lint`, `db:migrate:dry` e `monitor:dry` em todo push/PR para `main`, enquanto a **integração nativa GitHub ↔ Vercel** cuida do deploy automático sem exigir `VERCEL_TOKEN`.

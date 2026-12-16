# Guia de Arquitetura, Segurança (RBAC/RLS) e Testes BDD

> Documentos relacionados: [ADR-0001](./adr/0001-modelo-er-normalizado-rls-e-rbac.md) · [Modelo ER](./MODELO_DADOS_ER.md) · [Setup dos Provedores](./SETUP.md)

Este guia consolida como os dados, permissões e testes de integração funcionam no projeto **Xperience Cabeceiras Top Sul**.

---

## 1. Visão Geral da Arquitetura

| Camada / Banco | Responsabilidade | O que armazena | Quem gerencia |
| :--- | :--- | :--- | :--- |
| **Sanity CMS (`/studio`)** | Conteúdo público, catálogo e SEO | `siteSettings`, `galleryProject`, `product`, `comboOffer` e fotos (`cdn.sanity.io`) | `admin` |
| **Neon Postgres** | Dados privados e transacionais | `users`, `orders` (endereço, etapa, entrega, responsável) e `order_items` (cópia/snapshot do produto) | API Next.js (com RLS) |
| **thirdweb SDK v5** | Autenticação de identidade | `thirdweb_address` vinculado a `users` | Login do usuário no site |

---

## 2. Controle de Acesso (RBAC) e Isolamento (RLS)

### Papéis (`users.role`)
- **`customer`:** acessa `/#pre-orcamento` (obrigatório logar antes de enviar para o WhatsApp) e `/meus-pedidos`. Vê apenas seus próprios pedidos aprovados (`record_type = 'order'`), sem `notes` internas e sem leads em `prospeccao`.
- **`team`:** acessa `/interno` (Mini CRM, Kanban de fábrica e roteirizador). Vê e atualiza todos os leads e pedidos, converte `lead -> order` e agenda entrega/instalação.
- **`admin`:** além do acesso de `team` em `/interno`, administra usuários/colaboradores e edita todo o conteúdo, catálogo e SEO no **Sanity Studio (`/studio`)**.

### Como as 3 travas protegem os dados
1. **Identidade (`thirdweb`):** toda ação privada exige usuário autenticado (`actorAddress`). Sem identificação, `/api/leads` e `/api/orders` retornam **HTTP 401**.
2. **Validação no Servidor ([`/api/orders`](../src/app/api/orders/route.ts)):** o backend consulta `users` pelo `thirdweb_address`, ignora qualquer `?role=team` enviado na URL por um cliente e bloqueia mutações (`PATCH`) de não-colaboradores com **HTTP 403**.
3. **Row-Level Security ([`db/schema.sql`](../db/schema.sql)):** as policies de RLS nascem junto com `users`, `orders` e `order_items`. Antes de executar queries no Neon, [`src/lib/neon.ts`](../src/lib/neon.ts) injeta `app.current_role` e `app.current_user_id` via `SET LOCAL` para que o PostgreSQL filtre as linhas no nível do banco.

---

## 3. Jornadas BDD Implementadas

Os cenários de integração entre **Sanity CMS** e **Neon Postgres** estão em [`tests/e2e/bdd-integration.spec.ts`](../tests/e2e/bdd-integration.spec.ts) com passos explícitos **Dado / Quando / Então**:

1. **Jornada 1 — Captura de Pré-Orçamento com Snapshot:** valida bloqueio sem login (`401`) e criação de `lead` vinculado ao cliente com endereço completo + cópia imutável do produto/combo em `order_items`.
2. **Jornada 2 — Imutabilidade do Snapshot:** comprova que alterações posteriores de preço/nome no catálogo não alteram pedidos históricos já salvos em `order_items`.
3. **Jornada 3 — Isolamento RBAC/RLS:** valida `401` sem autenticação, bloqueio de `?role=team` forjado por cliente (retorna apenas seus próprios `order`) e `403` ao tentar mutar pedidos via `PATCH`.
4. **Jornada 4 — Conversão e Agendamento (`/interno`):** valida que o colaborador converte `lead -> order`, grava `assignedTo`, `convertedAt`, endereço completo e data/período agendado.

---

## 4. Comandos Úteis

```bash
# Rodar todos os testes (E2E + BDD) e abrir o relatório HTML no navegador
npm run test:e2e:report

# Apenas abrir o último relatório HTML gerado
npm run test:report

# Validar tipos e lint
npm run type-check && npm run lint

# Dry-run da migração declarativa do Neon Postgres
npm run db:migrate:dry
```

# ADR-0008: Autenticação por Token Verificado (thirdweb Auth + Cookie HttpOnly) e Hardening das APIs

- **Status:** Aceita e Implementada
- **Data:** 2026-12-20
- **Autores:** Time de Engenharia & Segurança — Cabeceiras Top Sul
- **Relacionadas:** [ADR-0001](0001-modelo-er-normalizado-rls-e-rbac.md), [ADR-0003](0003-travas-etapas-kanban-healthcheck-e-deploy-vercel-nativo.md), [ADR-0007](0007-cloudflare-workers-builds-nativo-e-escopo-terraform.md)

---

## 1. Contexto

Durante auditoria de segurança nas rotas de API e na camada de sessão da aplicação, identificou-se que o cliente envia o endereço da carteira/conta thirdweb (`address` / `actorAddress` / `x-user-address`) diretamente nas requisições, e o backend confia nesse identificador sem exigir prova criptográfica de posse (assinatura) nem token de sessão assinado.

Além disso, a inspeção completa do backend revelou outros pontos de exposição e controle de acesso que devem ser corrigidos em conjunto.

---

## 2. Mapeamento das Vulnerabilidades Identificadas

### V1 (Crítica) — Identidade declarativa sem verificação de token (`x-user-address` / `actorAddress`)
Todas as rotas protegidas extraem a identidade do ator a partir de headers, query strings ou corpo da requisição enviados livremente pelo cliente, sem verificar assinatura ou JWT:
- **`/api/orders` ([src/app/api/orders/route.ts](../../src/app/api/orders/route.ts)):**
  - `GET`: lê `x-user-address`, `actorAddress` ou `customerId` como `actorAddress` e chama `resolveOrCreateUser`. Informando o endereço de um colaborador/admin, qualquer cliente pode listar todos os pedidos; informando o de outro cliente, pode consultar os pedidos dele.
  - `PATCH`: lê `x-user-address` ou `body.actorAddress` para autorizar `team`/`admin` a alterar estágio do Kanban, endereço, pagamento e agendamento.
- **`/api/admin/users` ([src/app/api/admin/users/route.ts](../../src/app/api/admin/users/route.ts)):**
  - `GET` e `PATCH`: validam `actor.role === 'admin'` apenas com base em `x-user-address` ou `actorAddress`, permitindo listagem de usuários e escalonamento de privilégios (`customer` → `team`/`admin`) se um endereço de administrador for informado.
- **`/api/health` ([src/app/api/health/route.ts](../../src/app/api/health/route.ts)):**
  - `GET`: valida `team`/`admin` usando apenas `x-user-address` ou `actorAddress`.
- **`/api/auth/role` ([src/app/api/auth/role/route.ts](../../src/app/api/auth/role/route.ts)):**
  - `GET` e `POST`: aceitam qualquer `address` sem verificação de posse e retornam dados do usuário (`id`, `role`, endereço físico, telefone, e-mail).
- **`/api/leads` ([src/app/api/leads/route.ts](../../src/app/api/leads/route.ts)):**
  - `POST`: aceita `body.customerId` ou `body.thirdwebAddress` diretamente, permitindo vincular leads a terceiros sem sessão autenticada.

### V2 (Crítica) — Identificador privilegiado hardcoded (`demo-colaborador`)
Em [src/lib/neon.ts](../../src/lib/neon.ts) (`isTeamAddress`), a condição:
```ts
if (normalized === 'demo-colaborador') return true;
```
concede automaticamente o papel `team` (`isCollaborator = true`) a qualquer requisição que informe `demo-colaborador`, inclusive em produção.

### V3 (Alta) — Exposição de configurações sensíveis com prefixo `NEXT_PUBLIC_`
- `NEXT_PUBLIC_TEAM_ADDRESSES` (lido como fallback em `isTeamAddress` em [src/lib/neon.ts](../../src/lib/neon.ts)) expõe os endereços autorizados da equipe no bundle público do navegador caso seja configurada.
- `NEXT_PUBLIC_RPC_URL` expõe a URL completa (incluindo token do provedor RPC) no cliente se usada no frontend.

### V4 (Média) — Efeito colateral de escrita em `GET` e fallback de `customerId`
- `GET /api/auth/role` chama `resolveOrCreateUser`, permitindo criação arbitrária de registros na tabela `users` via requisições `GET` não autenticadas.
- `GET /api/orders` usa `customerId` como fallback de `actorAddress` quando `x-user-address` e `actorAddress` estão ausentes.

### V5 (Média) — Ausência de headers de segurança HTTP e proteção de mutações
- [next.config.js](../../next.config.js) não define headers de segurança (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`).
- Endpoints públicos como `POST /api/leads` e `POST /api/auth/role` não possuem validação de sessão/origem nem rate limiting de borda.

---

## 3. Decisão Arquitetural Proposta

Substituir o envio repetido de `address` pelo cliente por **autenticação baseada em desafio criptográfico (`thirdweb/auth`) + token de sessão em cookie `HttpOnly` assinado**.

### 3.1 Fluxo de Autenticação (SIWE / thirdweb Auth + JWT `HttpOnly`)

```mermaid
sequenceDiagram
    participant C as Cliente (Browser + thirdweb)
    participant A as API Next.js (Workers)
    participant DB as Neon Postgres

    C->>A: GET /api/auth/login?address=0x...
    A-->>C: Payload EIP-4361 (nonce, domain, expiration)
    C->>C: Assina payload com conta thirdweb
    C->>A: POST /api/auth/login { payload, signature }
    A->>A: verifyPayload(payload, signature)
    A->>DB: resolveOrCreateUser({ thirdwebAddress })
    A->>A: Assina JWT (HMAC-SHA256 / AUTH_JWT_SECRET)
    A-->>C: Set-Cookie: cts_session=<jwt>; HttpOnly; Secure; SameSite=Lax
    Note over C,A: Requisições seguintes (/api/orders, /api/admin/users, /api/health, /api/leads)
    C->>A: GET /api/orders (cookie enviado automaticamente)
    A->>A: requireSession(request) extrai address do JWT
    A->>DB: Consulta/mutação autorizada pelo papel real no banco
```

### 3.2 Regras de Implementação

1. **Extração exclusiva via token no servidor (`src/lib/session.ts`):**
   - Criar helper `getSessionFromRequest(request)` / `requireSession(request, allowedRoles?)` usando Web Crypto API (`HMAC-SHA256`, compatível com Cloudflare Workers e Node.js) e segredo `AUTH_JWT_SECRET` (variável privada de runtime).
   - O payload do token armazena apenas `sub` (`thirdwebAddress` verificado), `uid` (`users.id`), `iat` e `exp` (ex.: 24h).
   - **O papel (`role`) continua sendo consultado no Neon** a cada requisição crítica (ou validado contra o banco), evitando que rebaixamento de permissão demore a fazer efeito.
   - **Remover completamente** a leitura de `x-user-address`, `actorAddress` e o fallback de `customerId` nas rotas `/api/orders`, `/api/admin/users`, `/api/health` e `/api/leads`.

2. **Endpoints de Sessão:**
   - `GET /api/auth/login`: gera payload de login via `createAuth` (`thirdweb/auth`) com `ADMIN_WALLET` / domínio oficial.
   - `POST /api/auth/login`: valida `{ payload, signature }` com `verifyPayload`, sincroniza usuário via `resolveOrCreateUser` e grava cookie `HttpOnly`, `Secure` (em produção), `SameSite=Lax`, `Path=/`.
   - `POST /api/auth/logout`: expira o cookie `cts_session`.
   - `GET /api/auth/session`: retorna dados da sessão apenas se o cookie for válido (`401` caso contrário).
   - Deprecar/remover `GET` com criação de usuário em `/api/auth/role` (manter apenas leitura autenticada ou migrar clientes para `/api/auth/session`).

3. **Remoção do backdoor `demo-colaborador` e limpeza de variáveis:**
   - Remover `if (normalized === 'demo-colaborador') return true;` de `isTeamAddress` em [src/lib/neon.ts](../../src/lib/neon.ts).
   - Ler apenas `process.env.TEAM_ADDRESSES` (privada no servidor), removendo `NEXT_PUBLIC_TEAM_ADDRESSES`.
   - Mover chamadas RPC autenticadas/sensíveis para `RPC_URL` server-side quando aplicável.

4. **Hardening HTTP e Sanitização de Erros:**
   - Configurar `headers()` em [next.config.js](../../next.config.js) com `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin` e `Permissions-Policy`.
   - Garantir que respostas `500` não exponham detalhes internos de banco ou stack traces ao cliente.

---

## 4. Plano de Validação Pós-Implementação

1. **Testes negativos de API (sem cookie ou com cookie inválido/adulterado):**
   - `GET /api/orders`, `PATCH /api/orders`, `GET /api/admin/users`, `PATCH /api/admin/users`, `GET /api/health` e `POST /api/leads` devem retornar `401` mesmo se `x-user-address` ou `actorAddress` forem enviados.
   - Requisição autenticada como `customer` tentando acessar `/api/admin/users` ou `PATCH /api/orders` deve retornar `403`.
   - Tentativa com identificador `demo-colaborador` deve falhar (`401` sem assinatura válida / `customer` sem privilégio).
2. **Testes funcionais E2E e de sessão:**
   - Login via thirdweb assina o payload, recebe cookie `HttpOnly` e carrega `/meus-pedidos`, `/interno` (para `team`/`admin`) e `/admin` (para `admin`).
   - `npm run type-check`, `npm run lint` e `npx playwright test` passando integralmente.
3. **Variável obrigatória de runtime:**
   - Definir `AUTH_JWT_SECRET` (chave aleatória ≥ 32 bytes) nos **Worker Secrets** da Cloudflare e em `.env.local`.

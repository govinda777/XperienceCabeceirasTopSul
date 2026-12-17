# Controle de Acesso, Papéis (`role`) e Liberação de Time

> Documentos relacionados: [Setup & Infraestrutura](./SETUP.md) · [ADR-0001](./adr/0001-modelo-er-normalizado-rls-e-rbac.md) · [Modelo ER](./MODELO_DADOS_ER.md)

Este documento explica como o sistema identifica se uma pessoa logada é **Cliente (`customer`)**, **Colaborador (`team`)** ou **Administrador (`admin`)**, e como liberar ou revogar acessos no painel interno (`/interno`).

---

## 1. Como funciona o Login e a Identificação (`thirdweb` + Neon)

1. Quando qualquer pessoa entra no site com **e-mail, Google ou Passkey** via `thirdweb`, a thirdweb gera um identificador único (`thirdweb_address`, formato `0x...`) vinculado àquela conta.
2. O usuário **não vê** esse código na interface (o menu mostra apenas o nome), mas o servidor usa esse identificador para localizar ou criar o registro na tabela `users` do **Neon Postgres**.
3. Por padrão, **toda conta nova nasce com `role = 'customer'`** (vê apenas `/#pre-orcamento` e seus próprios pedidos em `/meus-pedidos`).

| Role | O que pode acessar |
| :--- | :--- |
| **`customer`** | Vitrine (`/`), Pré-Orçamento (`/#pre-orcamento`) e seus próprios pedidos aprovados (`/meus-pedidos`). |
| **`team`** | Tudo de `customer` + Painel Interno (`/interno` com Mini CRM de leads, Kanban de fabricação e cálculo de rotas). |
| **`admin`** | Tudo de `team` + gestão de papéis de usuários e administração editorial/SEO no Sanity (`/studio`). |

---

## 2. Para que servem `TEAM_ADDRESSES` e `NEXT_PUBLIC_TEAM_ADDRESSES`

```env
# Endereços thirdweb autorizados como Colaboradores/Time no Kanban (/interno), separados por vírgula
TEAM_ADDRESSES=0x5a806d05476c7238ab2036242b3976efcbe106d0
NEXT_PUBLIC_TEAM_ADDRESSES=0x5a806d05476c7238ab2036242b3976efcbe106d0
```

- **`TEAM_ADDRESSES` (Servidor):** lida pelas API Routes (`/api/auth/role`, `/api/orders`, `/api/leads`) em [`src/lib/neon.ts`](../src/lib/neon.ts). Se o endereço estiver nessa lista, o servidor garante o papel de colaborador mesmo que o banco seja recriado do zero.
- **`NEXT_PUBLIC_TEAM_ADDRESSES` (Navegador):** lida por [`src/lib/auth.ts`](../src/lib/auth.ts) como fallback em exportação estática (ex.: GitHub Pages, onde não há rotas `/api`).
- **Formato:** múltiplos endereços podem ser informados separados por vírgula, sem espaços obrigatórios e sem diferenciação entre maiúsculas e minúsculas (ex.: `0xAbc...,0xDef...`).

> **Segurança:** nunca coloque `TEAM_ADDRESSES` no Git (mantenha apenas em `.env.local` localmente e nas *Environment Variables* da **Vercel**).

---

## 3. Passo a Passo: Como Liberar um Novo Colaborador ou Administrador

### Passo 1 — Descobrir o `thirdweb_address` da pessoa
Peça para o colaborador fazer login uma vez no site (clicando em **Entrar** no topo). Isso registra automaticamente o usuário no Neon Postgres.

Em seguida, liste os usuários cadastrados no terminal:

```bash
npm run user:role -- --list
```

A saída mostrará a tabela com `id`, `thirdweb_address`, `role` e `name`.

### Passo 2 — Promover o usuário

Você tem **duas formas** (pode usar uma ou ambas):

#### Opção A — Via CLI no Neon Postgres (imediata, sem precisar reiniciar ou fazer redeploy)
```bash
# Liberar acesso ao /interno como Colaborador:
npm run user:role -- 0xEnderecoDoColaborador team

# Ou promover para Administrador:
npm run user:role -- 0xEnderecoDoColaborador admin

# Para revogar acesso e voltar a ser cliente comum:
npm run user:role -- 0xEnderecoDoColaborador customer
```

*(Também é possível executar diretamente no SQL Editor do Neon Console: `UPDATE users SET role = 'team' WHERE LOWER(thirdweb_address) = LOWER('0x...');`)*

#### Opção B — Via Variáveis de Ambiente (`.env.local` e Vercel)
Adicione o endereço separado por vírgula em `TEAM_ADDRESSES` e `NEXT_PUBLIC_TEAM_ADDRESSES`:
- **Localmente:** edite `.env.local` e reinicie `npm run dev`.
- **Em produção (Vercel):** vá em **Settings → Environment Variables**, atualize as duas variáveis e faça um **Redeploy**.

---

## 4. Resolução de Problemas Comuns

- **"Entrei com meu e-mail no `/interno`, mas apareceu *Acesso exclusivo para Colaboradores*":**
  1. Rode `npm run user:role -- --list` e confira qual `role` está gravada para sua conta.
  2. Se estiver `customer`, rode `npm run user:role -- <seu_thirdweb_address> admin` (ou `team`) e adicione seu endereço em `TEAM_ADDRESSES` / `NEXT_PUBLIC_TEAM_ADDRESSES`.
- **"Criei um lead no `/interno`, mas ele não apareceu":**
  - Certifique-se de que a chamada inclui o `thirdwebAddress` do usuário logado (`actorAddress`), pois `POST /api/leads` bloqueia requisições sem usuário autenticado com **HTTP 401**.

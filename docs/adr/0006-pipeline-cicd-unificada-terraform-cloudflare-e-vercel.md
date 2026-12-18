# ADR-0006: Pipeline de CI/CD Unificada (App, Neon IaC, UptimeRobot e Terraform)

- **Status:** Aceita (Em revisão antes da ativação dos secrets remotos)
- **Data:** 2026-12-18
- **Autores:** Time de Engenharia & Produto — Cabeceiras Top Sul
- **Relacionadas:** [ADR-0003](0003-travas-etapas-kanban-healthcheck-e-deploy-vercel-nativo.md), [ADR-0004](0004-politicas-empresa-seo-e-lgpd.md), [ADR-0005](0005-estudo-custo-cloudflare-e-terraform-iac.md)

---

## 1. Contexto

Após evoluirmos rapidamente o projeto — removendo o deploy estático no GitHub Pages, unificando o domínio em `https://www.cabeceirastopsul.xperiencehubs.com`, adicionando SEO/LGPD/Ads (GA4, Meta Pixel, OpenAI Ads) e criando a base Terraform em `infra/terraform/` (ADR-0005) — precisamos consolidar **como a pipeline de CI/CD no GitHub Actions orquestra código, banco de dados, monitoramento e infraestrutura** de forma segura e sem dependência de execução manual local.

---

## 2. Arquitetura da Nova Pipeline de CI/CD

```mermaid
flowchart LR
  PUSH["Push / PR em main"] --> CI["1. CI — Validação & Dry-Run<br/>(.github/workflows/ci.yml)"]
  PUSH --> TF["2. Terraform IaC<br/>(.github/workflows/terraform.yml)"]

  CI -->|"type-check, lint, db:migrate:dry, monitor:dry"| GATE{"Tudo verde?"}
  TF -->|"PR: fmt + validate + plan<br/>main: apply (se secrets ativos)"| INFRA["Cloudflare (KV, R2, DNS, Routes)<br/>+ Neon Postgres"]

  GATE -->|"Sim (atual)"| VERCEL["3a. Deploy Nativo Vercel<br/>(sem VERCEL_TOKEN)"]
  INFRA -->|"Sim (pós-migração ADR-0005)"| CFDEPLOY["3b. Deploy Cloudflare Workers<br/>(@opennextjs/cloudflare)"]

  VERCEL --> HEALTH["4. Pós-Deploy<br/>/api/health + UptimeRobot"]
  CFDEPLOY --> HEALTH
```

---

## 3. Estágios e Responsabilidades

### Estágio 1 — Validação Contínua (`.github/workflows/ci.yml`)
Executado em todo **Pull Request** e **Push** para `main`:
1. `npm run type-check && npm run lint` (garante tipagem TypeScript e zero erros de ESLint).
2. `npm run db:migrate:dry` (valida a sintaxe/consistência do schema declarativo `db/schema.sql`).
3. `npm run monitor:dry` (valida o manifesto IaC do UptimeRobot em `monitoring/uptimerobot.infrastructure.json`).

### Estágio 2 — Infraestrutura como Código (`.github/workflows/terraform.yml`)
Executado quando há alterações em `infra/terraform/**` ou disparo manual (`workflow_dispatch`):
1. **Sempre (offline, sem exigir segredos):** `terraform fmt -check -recursive` + `terraform init -backend=false` + `terraform validate`.
2. **Em Pull Requests (com segredos configurados):** `terraform init` (state remoto em Cloudflare R2) + `terraform plan` para revisão visual antes do merge.
3. **Em Push na `main` (com segredos configurados):** `terraform apply -auto-approve` para manter **Cloudflare** (KV, R2, DNS, Worker Routes) e **Neon** sincronizados.
4. **Destruição segura (`destroy`):** bloqueada em pushes automáticos; permitida **exclusivamente** via `workflow_dispatch` manual com seleção explícita de ambiente (`staging` / `prod`) e ação `destroy`.

### Estágio 3 — Deploy da Aplicação e Cutover DNS
- **Momento atual (Vercel nativa):** ao aprovar o merge na `main`, a integração nativa GitHub ↔ Vercel realiza o build e publica em `https://www.cabeceirastopsul.xperiencehubs.com`, sem necessidade de `VERCEL_TOKEN` no GitHub.
- **Delegação DNS (Squarespace → Cloudflare):** como a Squarespace não possui API pública nem provider Terraform, a migração do DNS ocorre em uma única alteração manual de Nameservers (`NS`) de `xperiencehubs.com` na Squarespace para os nameservers gerados por `cloudflare_zone.root` no Terraform (espelhando antes registros existentes como MX/TXT). A partir daí, 100% da zona DNS, SSL e rotas do Worker ficam sob controle do Terraform.
- **Pós-migração para Cloudflare (ADR-0005):** o workflow passará a rodar `opennextjs-cloudflare build` e publicar no Worker provisionado pelo Terraform. **Somente após** validar o Worker no ar com SSL ativo e `/api/health` saudável, o projeto na **Vercel** é descomissionado (`vercel project rm`), evitando indisponibilidade em produção durante a transição.

### Estágio 4 — Pós-Deploy e Observabilidade
- **Health Check (`/api/health`):** valida Neon, Sanity e thirdweb (chamando QuickNode apenas sob demanda com `?includeQuickNode=true`).
- **UptimeRobot:** monitora o domínio oficial (`https://www.cabeceirastopsul.xperiencehubs.com/`).

---

## 4. Segredos e Variáveis Necessários no GitHub

Para que o estágio remoto do Terraform (`plan` / `apply`) rode automaticamente no GitHub Actions (*Settings → Secrets and variables → Actions*):

| Tipo | Nome | Descrição |
| :--- | :--- | :--- |
| **Secret** | `CLOUDFLARE_API_TOKEN` | Token com permissão de Workers, KV, R2 e DNS |
| **Secret** | `NEON_API_KEY` | Chave de API do Neon Postgres |
| **Variable** | `CLOUDFLARE_ACCOUNT_ID` | ID da conta Cloudflare |
| **Variable** | `CLOUDFLARE_ZONE_ID` | *(Opcional)* Zone ID caso o DNS do domínio esteja na Cloudflare |

> **Regra de segurança e OIDC:**
> - **Cloudflare e Neon não oferecem OIDC nativo direto** para troca de JWT do GitHub Actions por credenciais temporárias (como AWS/GCP/Azure).
> - Na **Cloudflare**, a prática recomendada é um **API Token com escopo mínimo** (apenas Account/Zone, Workers, KV, R2 e DNS — nunca a Global API Key) protegido por um **GitHub Environment** (`production`) na branch `main`.
> - No **Neon**, é possível usar a **Neon GitHub Integration** oficial no console do Neon para provisionar `NEON_API_KEY` e `NEON_PROJECT_ID` automaticamente no repositório.
> - Se os segredos ainda não estiverem cadastrados no GitHub, o workflow `terraform.yml` executa `fmt` + `validate` normalmente e pula `plan`/`apply` sem quebrar a esteira.

---

## 5. Consequências

- **Zero drift manual:** toda alteração de infra ou código passa por PR/commit rastreável no Git.
- **Proteção contra destruição acidental:** `destroy` só ocorre via disparo manual intencional; banco de produção deve ser importado (`terraform import`) antes do primeiro `apply` em `prod`.

# ADR-0005: Estudo de Custo (Vercel vs. Cloudflare) e Migração de Infraestrutura para Terraform (IaC)

- **Status:** Proposta (Estudo & Plano de Migração)
- **Data:** 2026-12-18
- **Autores:** Time de Engenharia & Produto — Cabeceiras Top Sul

---

## 1. Contexto

Atualmente a aplicação roda em **domínio único na Vercel** (Next.js Fullstack em `gru1`), conectada ao **Neon Postgres** (`aws-sa-east-1`), **Sanity CMS** (catálogo e conteúdo) e **thirdweb** (login por e-mail/Google/Passkey). Como o projeto tem fins comerciais (tráfego pago Google Ads, Meta Ads e OpenAI Ads), o plano gratuito da Vercel (*Hobby*) não cobre uso comercial pelos termos da plataforma, exigindo evolução para o plano **Pro** à medida que o tráfego ou a equipe crescem.

Este documento compara os custos reais da arquitetura atual versus a **Cloudflare** e define o plano arquitetural para provisionar toda a infraestrutura via **Terraform** (permitindo criar, alterar e destruir ambientes de forma reproduzível).

---

## 2. Estudo Comparativo de Custo (Vercel vs. Cloudflare)

### 2.1. Comparativo por Componente (Valores de Referência 2026)

| Camada | Arquitetura Atual (Vercel) | Arquitetura Cloudflare (Híbrida c/ Neon) | Arquitetura 100% Cloudflare |
| :--- | :--- | :--- | :--- |
| **Compute & Hospedagem Next.js** | **Vercel Pro:** **$20/assento/mês** (inclui $20 de crédito; 3 pessoas = $60/mês) | **Cloudflare Workers Paid (`@opennextjs/cloudflare`):** **$5/mês** por conta (**assentos ilimitados**) | **Cloudflare Workers Paid:** **$5/mês** por conta |
| **Tráfego / Banda (Egress)** | 1 TB incluso no Pro; **~$0,15/GB** excedente | **$0 (Zero taxa de egress/banda)** | **$0 (Zero taxa de egress/banda)** |
| **Execução Serverless** | Cobra tempo ativo + memória (GB-hora) + invocações ($0,60/M após crédito) | **10M reqs** + **30M CPU ms** inclusos; espera de I/O (banco/API) custa **$0** | Idem (**$0,30/M reqs** adicionais) |
| **Banco de Dados** | **Neon Postgres** (`Free` $0: 1 GB / 100 CU-h; `Launch`: $0 fixo + $0,106/CU-h) | **Neon Postgres** (`Free` $0 ou `Launch` ~$5–$15/mês com RLS nativo) | **Cloudflare D1** (SQLite; 5 GB + 25B leituras inclusos nos $5; *sem RLS nativo*) |
| **CMS Editorial** | **Sanity** (`Free` $0 até 100k reqs API/mês) | **Sanity** (`Free` $0) | **Sanity** (`Free` $0) |
| **Autenticação** | **thirdweb** (`Free` $0 nos volumes iniciais) | **thirdweb** (`Free` $0) | **thirdweb** (`Free` $0) |
| **DNS, SSL, DDoS & WAF** | Vercel Edge (WAF avançado pago à parte) | **Incluso grátis** na Cloudflare (WAF + DDoS ilimitado) | **Incluso grátis** na Cloudflare |

### 2.2. Projeção Mensal Estimada por Cenário de Negócio

| Cenário | Stack Atual (Vercel Pro + Neon + Sanity) | Stack Cloudflare Híbrida (`Workers Paid + Neon + Sanity`) | Economia Estimada |
| :--- | :--- | :--- | :--- |
| **1. Operação Inicial / Tráfego Pago Leve** (1–2 usuários no painel, < 100k visitas/mês, 50 GB egress) | **$20/mês** (1 assento Pro) + $0 Neon Free = **$20/mês** | **$5/mês** (Workers) + $0 Neon Free = **$5/mês** | **-75%** (~$15/mês) |
| **2. Equipe Familiar Completa + Escala de Ads** (3 assentos admin/dev, 300k–500k visitas/mês, 300 GB egress) | **$60/mês** (3 assentos Pro) + ~$10 Neon Launch = **$70/mês** | **$5/mês** (Workers, assentos ilimitados) + ~$10 Neon Launch = **$15/mês** | **-78%** (~$55/mês) |
| **3. Alto Volume de Mídia / Catálogo** (3 assentos, 2 TB egress de imagens/vídeos) | **$60/mês** + **~$150/mês** (1 TB extra) + ~$15 Neon = **~$225/mês** | **$5/mês** (egress grátis) + ~$15 Neon = **~$20/mês** | **-91%** (~$205/mês) |

### 2.3. Recomendação de Migração

- **Recomendação: Cloudflare Workers (`@opennextjs/cloudflare`) + Neon Postgres (Arquitetura Híbrida).**
- **Por quê não trocar Neon Postgres por Cloudflare D1 imediatamente?**
  - O projeto depende de **Row-Level Security (RLS)** nativo do PostgreSQL (`db/schema.sql`, `ADR-0001`), tipos `UUID`, `JSONB` e `set_config('app.current_role', ...)`. O Cloudflare D1 (SQLite) **não possui RLS nativo**, exigindo reescrever toda a camada de segurança em código. Manter o Neon Postgres (`Free` ou `Launch`) garante custo próximo de zero mantendo 100% da segurança atual.

---

## 3. Decisão Arquitetural: Infraestrutura como Código (IaC) com Terraform

Para permitir **criar, alterar, versionar e destruir ambientes** (`staging` / `production`) com um único comando (`terraform apply` / `terraform destroy`), toda a infraestrutura passará a ser declarada em `infra/terraform/`.

### 3.1. Recursos Gerenciados pelo Terraform

```mermaid
flowchart TB
  TF["Terraform (infra/terraform/)<br/>State remoto em Cloudflare R2"] --> CF["Provider: cloudflare/cloudflare"]
  TF --> NEON["Provider: kislerdm/neon"]
  TF --> SANITY["Provider/CLI: Sanity & thirdweb (vars)"]

  CF --> DNS["DNS Records (cabeceirastopsul.xperiencehubs.com)"]
  CF --> WORKER["Cloudflare Worker (@opennextjs/cloudflare)"]
  CF --> R2["Cloudflare R2 (Terraform State + Mídia)"]
  CF --> WAF["Cloudflare WAF & Rate Limiting"]

  NEON --> NPROJ["Neon Project (sa-east-1)"]
  NEON --> NBRANCH["Branches (main / staging)"]
  NEON --> NDB["Database neondb + Roles"]
```

### 3.2. Estrutura de Arquivos Proposta (`infra/terraform/`)

```text
infra/terraform/
├── versions.tf          # Terraform >= 1.8, providers cloudflare (~> 5.0) e neon (~> 0.6)
├── backend.tf           # Remote state em Cloudflare R2 (API compatível S3, egress $0)
├── variables.tf         # account_id, domain, neon_api_key, env_vars (sensitive)
├── main.tf              # Módulos: cloudflare_dns, cloudflare_worker, neon_database, waf
├── outputs.tf           # URLs públicas, Worker ID, Neon host e endpoints
└── environments/
    ├── staging.tfvars   # Ambiente efêmero para testes (fácil de criar e destruir)
    └── prod.tfvars      # Ambiente oficial de produção
```

### 3.3. Ciclo de Vida (Construir, Alterar e Destruir)

```bash
# 1. Inicializar backend R2 e providers
terraform -chdir=infra/terraform init

# 2. Validar impacto antes de aplicar
terraform -chdir=infra/terraform plan -var-file=environments/prod.tfvars

# 3. Provisionar / atualizar infraestrutura completa
terraform -chdir=infra/terraform apply -var-file=environments/prod.tfvars

# 4. Destruir ambiente efêmero (ex.: staging) sem afetar produção
terraform -chdir=infra/terraform destroy -var-file=environments/staging.tfvars
```

---

## 4. Plano de Migração em Fases (Sem Downtime)

1. **Fase 1 — Bootstrap Terraform & State (Zero impacto em produção):**
   - Criar bucket **Cloudflare R2** para o `tfstate` e importar recursos existentes do Neon (`terraform import`) para evitar recriação destrutiva do banco em produção.
2. **Fase 2 — Build Next.js no Edge da Cloudflare (`@opennextjs/cloudflare`):**
   - Adaptar `package.json` (`opennextjs-cloudflare build`), validar rotas `/api/*` (`@neondatabase/serverless` via HTTP/WebSocket já é 100% compatível com Cloudflare Workers) e remover dependência de runtime Node exclusivo onde necessário.
3. **Fase 3 — DNS Cutover & Desligamento da Vercel:**
   - Provisionar Worker + WAF + Custom Domain via Terraform (`terraform apply`), validar `/api/health` e login thirdweb na URL de preview `.workers.dev`, virar o `CNAME` no DNS para a Cloudflare e encerrar o projeto na Vercel.

---

## 5. Consequências e Riscos

- **Positivas:** redução de custo mensal de **75% a 91%**, zero cobrança por assento de equipe, zero taxa de egress, WAF/DDoS embutidos e provisionamento reproduzível via Terraform (`plan`/`apply`/`destroy`).
- **Atenções:**
  - `META_CAPI_ACCESS_TOKEN`, `OPENAI_CONVERSIONS_API_KEY`, `DATABASE_URL` e `CLOUDFLARE_API_TOKEN` devem ser passados via `TF_VAR_*` / secrets do GitHub Actions e **nunca** commitados em `.tfvars`.
  - O módulo `@opennextjs/cloudflare` exige teste completo da suíte E2E/BDD (`Playwright`) antes da virada de DNS, especialmente nas rotas `/studio` (Sanity Studio) e `/api/*`.

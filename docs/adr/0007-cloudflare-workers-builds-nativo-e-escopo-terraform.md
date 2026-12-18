# ADR-0007: Deploy Nativo via Cloudflare Workers Builds e Delimitação do Escopo Terraform

- **Status:** Aceita (Opção A — Workers Builds nativo + Terraform no GitHub Actions com token de escopo reduzido)
- **Data:** 2026-12-18
- **Autores:** Time de Engenharia & Produto — Cabeceiras Top Sul
- **Relacionadas:** [ADR-0005](0005-estudo-custo-cloudflare-e-terraform-iac.md), [ADR-0006](0006-pipeline-cicd-unificada-terraform-cloudflare-e-vercel.md)

---

## 1. Contexto

Após removermos o projeto legado da Vercel e publicarmos a aplicação completa (`@opennextjs/cloudflare`) no Cloudflare Workers (`xperience-cabeceiras-top-sul-prod`), surgiu a pergunta arquitetural:

> **É mais seguro usar o padrão nativo da Cloudflare (*Workers Builds / Git Integration*) para publicar a aplicação sem depender de `CLOUDFLARE_API_TOKEN` no GitHub Actions? O que isso muda no Terraform e o que realmente vale a pena manter como IaC?**

---

## 2. Análise Técnica: Workers Builds Nativo vs. API Token no GitHub

### 2.1 O que o Cloudflare Workers Builds resolve (e o que NÃO resolve)

1. **Deploy de código da aplicação (Next.js + API Routes):**
   - Ao conectar o repositório via **Cloudflare Workers Builds** (*Automate your CI → Connect your Git repository*), a Cloudflare usa sua **GitHub App oficial** com OAuth/instalação autorizada.
   - **Resultado:** **não é necessário nenhum `CLOUDFLARE_API_TOKEN` no GitHub Actions para fazer build e deploy da aplicação** (`opennextjs-cloudflare build && deploy`), além de gerar *Preview URLs* automáticas por Pull Request.
2. **Infraestrutura declarativa no Terraform (`provider "cloudflare"`):**
   - A Cloudflare **não** oferece OIDC nativo para o GitHub Actions e o *Workers Builds* **não** executa Terraform para gerenciar recursos de conta/zona (DNS, KV, R2, WAF).
   - Portanto:
     - **Se o Terraform continuar rodando `apply` pelo GitHub Actions**, ele ainda precisará de um `CLOUDFLARE_API_TOKEN` nos Secrets do GitHub — porém **com escopo bem menor**, sem permissão de publicar código (`Workers Scripts:Edit`), restrito apenas a `Zone/DNS`, `KV`, `R2` e `Workers Routes`.
     - **Se o objetivo for zero `CLOUDFLARE_API_TOKEN` armazenado no GitHub**, o Terraform passa a rodar apenas `fmt` + `validate` na esteira (sem segredo), e o `apply`/`destroy` de infra fica restrito a execução sob demanda (local com `wrangler`/token temporário ou **HCP Terraform** com workspace protegido), enquanto o **Workers Builds** cuida 100% do deploy contínuo do app.

### 2.2 Comparativo de Segurança e Operação

| Critério | Deploy via GitHub Actions (`API Token`) | Deploy Nativo (`Workers Builds`) + GitHub Branch Protection |
| :--- | :--- | :--- |
| **Token de deploy no GitHub Secrets** | Necessário (`CLOUDFLARE_API_TOKEN`) | **Zero token de deploy no GitHub** |
| **Preview Deployments por PR** | Requer workflow customizado | **Nativo automático** |
| **Gate de qualidade antes do deploy** | Job `deploy` depende de `validate` | **Branch Protection Rules** exigindo `CI — Validação` verde antes do merge na `main` |
| **Onde ficam `NEXT_PUBLIC_*` de build** | GitHub Secrets/Variables | **Cloudflare Dashboard** (*Worker → Settings → Build → Variables*) |
| **Risco de deploy duplicado** | Nenhum se Workers Builds desligado | **Não ligar ambos na `main`** |

---

## 3. O que Muda no Terraform e o que Vale a Pena Manter

### 3.1 O que vale a pena MANTER no Terraform (`infra/terraform/`)

1. **Cloudflare DNS (`cloudflare_zone`, `cloudflare_dns_record`, `cloudflare_workers_route`):**
   - Garante versionamento de registros DNS (`AAAA`, `CNAME`, `MX`, `TXT` de verificação Google/Meta/OpenAI), SSL e rotas do Worker sem risco de alteração manual acidental na UI.
2. **Cloudflare KV e R2 (`cloudflare_workers_kv_namespace`, `cloudflare_r2_bucket`):**
   - Recursos com estado/dados que não mudam a cada commit e precisam de ciclo de vida controlado (`prevent_destroy` / `state`).
3. **Cloudflare WAF / Rate Limiting (futuro):**
   - Regras de segurança e proteção contra bots versionadas em PR.
4. **Neon Postgres (`neon_project`, `neon_branch`, `neon_endpoint`, `neon_role`, `neon_database`):**
   - Criação, destruição e recriação reproduzíveis de ambientes (`staging` / `prod`), já validadas com sucesso na pipeline (`lifecycle-test`).

### 3.2 O que NÃO vale a pena manter no Terraform

1. **Deploy do código/bundle do Worker (`cloudflare_workers_script`):**
   - Muda em todo commit; deve ficar sob responsabilidade do **Cloudflare Workers Builds**.
2. **Segredos de runtime da aplicação (`DATABASE_URL`, `SANITY_API_TOKEN`, `TEAM_ADDRESSES`, `OPENAI_CONVERSIONS_API_KEY`):**
   - Não devem trafegar em `terraform.tfstate`; devem ser mantidos exclusivamente nos **Worker Secrets** criptografados na Cloudflare (`wrangler secret` / Dashboard).

---

## 4. Decisão Proposta

1. **Adotar o Cloudflare Workers Builds (Git Integration)** como mecanismo oficial de deploy contínuo da aplicação (`xperience-cabeceiras-top-sul-prod`), eliminando a necessidade de token de deploy de aplicação no GitHub.
2. **Proteger a branch `main` no GitHub** exigindo o status check `CI — Validação & Dry-Run IaC` verde antes do merge (garantindo que o Workers Builds só publique código validado).
3. **Manter o Terraform exclusivamente para infraestrutura durável** (Cloudflare DNS/Zone, KV, R2, WAF e Neon Postgres).
4. **Reduzir ou zerar tokens da Cloudflare no GitHub:**
   - **Passo imediato:** remover a permissão `Workers Scripts:Edit` do token de Terraform no GitHub (ou remover `CLOUDFLARE_API_TOKEN` dos Secrets do GitHub caso opte por executar `terraform apply` apenas manualmente/HCP Terraform).
5. **Atualizar a ADR-0006** após aprovação desta ADR para refletir que o Estágio 3 (Deploy da Aplicação) pertence ao **Workers Builds** nativo da Cloudflare.

---

## 5. Consequências

- **Superfície de ataque reduzida:** nenhum segredo capaz de sobrescrever o código em produção fica exposto no GitHub Actions.
- **Separação clara de responsabilidades:** *Workers Builds* publica o app; *GitHub Actions* valida qualidade (`type-check`, `lint`, `db:migrate:dry`, `monitor:dry`, `terraform fmt/validate`); *Terraform* cuida apenas de infra durável (DNS, KV, R2, Neon).
- **Atenção operacional:** toda nova variável `NEXT_PUBLIC_*` precisa existir tanto em `.env.local` quanto nas *Build Variables* do Worker no painel da Cloudflare.

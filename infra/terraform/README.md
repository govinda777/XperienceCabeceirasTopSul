# Infraestrutura como Código (Terraform) — Cloudflare + Neon Postgres

Provisiona e gerencia o ciclo de vida completo (`init`, `plan`, `apply`, `destroy`) da infraestrutura da **Cabeceiras Top Sul** conforme a [ADR-0005](../../docs/adr/0005-estudo-custo-cloudflare-e-terraform-iac.md).

## Pré-requisitos

1. Instalar Terraform `>= 1.8.0` (`brew install hashicorp/tap/terraform`).
2. Definir as credenciais via variáveis de ambiente (nunca commitar tokens):
   ```bash
   export TF_VAR_cloudflare_api_token="seu_token_cloudflare"
   export TF_VAR_neon_api_key="sua_chave_neon"
   ```
3. Copiar `environments/staging.tfvars.example` (ou `prod.tfvars.example`) para `.tfvars` local.

## Comandos Principais

```bash
# Inicializar providers (Cloudflare + Neon)
terraform -chdir=infra/terraform init

# Simular mudanças antes de aplicar
terraform -chdir=infra/terraform plan -var-file=environments/staging.tfvars

# Criar ou atualizar todo o ambiente
terraform -chdir=infra/terraform apply -var-file=environments/staging.tfvars

# Destruir ambiente efêmero (ex.: staging)
terraform -chdir=infra/terraform destroy -var-file=environments/staging.tfvars
```

## Importando Banco Neon Existente (Produção)

Antes do primeiro `apply` em produção, importe o projeto Neon atual para não recriar o banco:

```bash
terraform -chdir=infra/terraform import -var-file=environments/prod.tfvars neon_project.app <NEON_PROJECT_ID>
```

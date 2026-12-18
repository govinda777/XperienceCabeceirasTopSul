locals {
  name_prefix       = "${var.worker_name}-${var.environment}"
  effective_zone_id = var.cloudflare_zone_id != "" ? var.cloudflare_zone_id : (var.manage_cloudflare_zone ? cloudflare_zone.root[0].id : "")
}

# 1. Neon Postgres (Projeto, Branch do Ambiente e Banco neondb)
resource "neon_project" "app" {
  name                      = "${var.neon_project_name}-${var.environment}"
  org_id                    = var.neon_org_id != "" ? var.neon_org_id : null
  region_id                 = var.neon_region_id
  pg_version                = var.neon_pg_version
  history_retention_seconds = 21600
}

resource "neon_branch" "env" {
  project_id = neon_project.app.id
  name       = var.environment
}

resource "neon_endpoint" "env" {
  project_id = neon_project.app.id
  branch_id  = neon_branch.env.id
  type       = "read_write"
}

resource "neon_role" "app_owner" {
  project_id = neon_project.app.id
  branch_id  = neon_branch.env.id
  name       = "cabeceiras_app"
  depends_on = [neon_endpoint.env]
}

resource "neon_database" "neondb" {
  project_id = neon_project.app.id
  branch_id  = neon_branch.env.id
  name       = "cabeceiras_db"
  owner_name = neon_role.app_owner.name
}

# 2. Cloudflare KV Namespace para cache incremental do Next.js (@opennextjs/cloudflare)
resource "cloudflare_workers_kv_namespace" "next_cache" {
  account_id = var.cloudflare_account_id
  title      = "${local.name_prefix}-next-cache"
}

# 3. Cloudflare R2 Bucket para assets e/ou state remoto ($0 egress)
resource "cloudflare_r2_bucket" "assets" {
  count      = var.enable_r2_state_bucket ? 1 : 0
  account_id = var.cloudflare_account_id
  name       = "${local.name_prefix}-assets"
  location   = "WEUR"
}

# 4. Cloudflare DNS Zone (opcional: habilitada quando manage_cloudflare_zone = true)
resource "cloudflare_zone" "root" {
  count = var.manage_cloudflare_zone ? 1 : 0
  account = {
    id = var.cloudflare_account_id
  }
  name = var.root_domain
  type = "full"
}

# 5. Cloudflare DNS Record (habilitado quando effective_zone_id estiver definido)
resource "cloudflare_dns_record" "app" {
  count   = local.effective_zone_id != "" ? 1 : 0
  zone_id = local.effective_zone_id
  name    = var.domain_name
  type    = "AAAA"
  content = "100::"
  ttl     = 1
  proxied = true
  comment = "Gerenciado via Terraform (${var.environment}) — roteado para Cloudflare Worker"
}

# 6. Rota do Worker vinculada ao domínio na Cloudflare
resource "cloudflare_workers_route" "app" {
  count   = local.effective_zone_id != "" ? 1 : 0
  zone_id = local.effective_zone_id
  pattern = "${var.domain_name}/*"
  script  = local.name_prefix
}

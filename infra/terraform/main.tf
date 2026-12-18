locals {
  name_prefix = "${var.worker_name}-${var.environment}"
}

# 1. Neon Postgres (Projeto, Branch do Ambiente e Banco neondb)
resource "neon_project" "app" {
  name       = "${var.neon_project_name}-${var.environment}"
  region_id  = var.neon_region_id
  pg_version = var.neon_pg_version
}

resource "neon_branch" "env" {
  project_id = neon_project.app.id
  name       = var.environment
}

resource "neon_role" "app_owner" {
  project_id = neon_project.app.id
  branch_id  = neon_branch.env.id
  name       = "neondb_owner"
}

resource "neon_database" "neondb" {
  project_id = neon_project.app.id
  branch_id  = neon_branch.env.id
  name       = "neondb"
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

# 4. Cloudflare DNS Record (habilitado quando cloudflare_zone_id for informado)
resource "cloudflare_dns_record" "app" {
  count   = var.cloudflare_zone_id != "" ? 1 : 0
  zone_id = var.cloudflare_zone_id
  name    = var.domain_name
  type    = "AAAA"
  content = "100::"
  ttl     = 1
  proxied = true
  comment = "Gerenciado via Terraform (${var.environment}) — roteado para Cloudflare Worker"
}

# 5. Rota do Worker vinculada ao domínio na Cloudflare
resource "cloudflare_workers_route" "app" {
  count   = var.cloudflare_zone_id != "" ? 1 : 0
  zone_id = var.cloudflare_zone_id
  pattern = "${var.domain_name}/*"
  script  = local.name_prefix
}

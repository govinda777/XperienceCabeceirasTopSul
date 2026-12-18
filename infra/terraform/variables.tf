variable "environment" {
  description = "Nome do ambiente (ex.: staging, prod)"
  type        = string
}

variable "cloudflare_api_token" {
  description = "Token de API da Cloudflare (Workers, R2, DNS, KV)"
  type        = string
  sensitive   = true
}

variable "cloudflare_account_id" {
  description = "ID da conta Cloudflare"
  type        = string
}

variable "cloudflare_zone_id" {
  description = "Zone ID do domínio na Cloudflare (opcional se o DNS estiver externo ou se manage_cloudflare_zone = true)"
  type        = string
  default     = ""
}

variable "manage_cloudflare_zone" {
  description = "Quando true, cria/gerencia a zona DNS raiz na Cloudflare (requer delegação manual única dos Nameservers na Squarespace)"
  type        = bool
  default     = false
}

variable "root_domain" {
  description = "Domínio raiz da zona DNS (ex.: xperiencehubs.com)"
  type        = string
  default     = "xperiencehubs.com"
}

variable "domain_name" {
  description = "Domínio completo da aplicação (ex.: www.cabeceirastopsul.xperiencehubs.com)"
  type        = string
  default     = "www.cabeceirastopsul.xperiencehubs.com"
}

variable "worker_name" {
  description = "Nome base do Cloudflare Worker (@opennextjs/cloudflare)"
  type        = string
  default     = "xperience-cabeceiras-top-sul"
}

variable "neon_api_key" {
  description = "Chave de API do Neon Postgres"
  type        = string
  sensitive   = true
}

variable "neon_org_id" {
  description = "ID da organização no Neon Postgres (ex.: org-late-frog-57080945)"
  type        = string
  default     = ""
}

variable "neon_project_name" {
  description = "Nome do projeto no Neon Postgres"
  type        = string
  default     = "cabeceiras-top-sul"
}

variable "neon_region_id" {
  description = "Região do Neon Postgres"
  type        = string
  default     = "aws-sa-east-1"
}

variable "neon_pg_version" {
  description = "Versão do PostgreSQL no Neon"
  type        = number
  default     = 17
}

variable "enable_r2_state_bucket" {
  description = "Cria bucket Cloudflare R2 para armazenamento de assets/state (requer ativação prévia do R2 no Cloudflare Dashboard)"
  type        = bool
  default     = false
}

output "environment" {
  description = "Ambiente provisionado"
  value       = var.environment
}

output "app_url" {
  description = "URL pública configurada para o ambiente"
  value       = "https://${var.domain_name}"
}

output "neon_project_id" {
  description = "ID do projeto Neon Postgres"
  value       = neon_project.app.id
}

output "neon_branch_id" {
  description = "ID da branch Neon do ambiente"
  value       = neon_branch.env.id
}

output "neon_connection_uri" {
  description = "String de conexão DATABASE_URL do Neon Postgres"
  value       = neon_project.app.connection_uri
  sensitive   = true
}

output "cloudflare_kv_namespace_id" {
  description = "ID do KV Namespace para cache do Next.js"
  value       = cloudflare_workers_kv_namespace.next_cache.id
}

output "cloudflare_r2_bucket_name" {
  description = "Nome do bucket R2 provisionado"
  value       = var.enable_r2_state_bucket ? cloudflare_r2_bucket.assets[0].name : null
}

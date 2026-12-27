variable "alert_email" {
  description = "Optional email address for Cloud Monitoring and billing alerts."
  type        = string
  default     = ""
}

variable "billing_account" {
  description = "Google Cloud Billing account ID linked to the project. Pass via TF_VAR_billing_account, -var, or a gitignored *.tfvars file."
  type        = string
}

variable "container_image" {
  description = "Container image URI used when provisioning Cloud Run initially."
  type        = string
  default     = "europe-west4-docker.pkg.dev/redlamp-me/redlamp/app:latest"
}

variable "database_name" {
  description = "PostgreSQL database name used by the application and migrations."
  type        = string
  default     = "redlamp"
}

variable "db_deletion_protection" {
  description = "Whether Terraform and Cloud SQL protect the database instance from deletion."
  type        = bool
  default     = true
}

variable "domain" {
  description = "Apex DNS domain name for redlamp.me."
  type        = string
  default     = "redlamp.me"
}

variable "enable_domain_mapping" {
  description = "Whether to create Cloud Run Domain Mappings and DNS records after domain verification."
  type        = bool
  default     = false
}

variable "github_repository" {
  description = "GitHub repository allowed to deploy via Workload Identity Federation."
  type        = string
  default     = "rustatian/redlamp.me"
}

variable "monthly_budget_pln" {
  description = "Monthly Cloud Billing budget alert amount in PLN."
  type        = number
  default     = 150

  validation {
    condition     = var.monthly_budget_pln > 0
    error_message = "Monthly budget must be greater than zero PLN."
  }
}

variable "project_id" {
  description = "Google Cloud project ID."
  type        = string
  default     = "redlamp-me"
}

variable "region" {
  description = "Google Cloud region for Cloud Run, Cloud SQL, VPC, and Artifact Registry."
  type        = string
  default     = "europe-west4"
}

variable "runner_container_image" {
  description = "Container image URI used when provisioning the Cloud Run runner service initially."
  type        = string
  default     = "europe-west4-docker.pkg.dev/redlamp-me/redlamp/runner:latest"
}

variable "site_verification_txt" {
  description = "Optional Google Site Verification TXT value added to the apex TXT record set."
  type        = string
  default     = ""
}

variable "vertex_location" {
  description = "Vertex AI endpoint location for the tutor and speech transcription."
  type        = string
  default     = "eu"
}

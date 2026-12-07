locals {
  apis = toset([
    "aiplatform.googleapis.com",
    "artifactregistry.googleapis.com",
    "billingbudgets.googleapis.com",
    "cloudresourcemanager.googleapis.com",
    "compute.googleapis.com",
    "dns.googleapis.com",
    "iam.googleapis.com",
    "iamcredentials.googleapis.com",
    "logging.googleapis.com",
    "monitoring.googleapis.com",
    "run.googleapis.com",
    "secretmanager.googleapis.com",
    "servicenetworking.googleapis.com",
    "sqladmin.googleapis.com",
    "sts.googleapis.com",
  ])

  public_origin      = "https://${var.domain}"
  api_sa_db_user     = trimsuffix(google_service_account.api.email, ".gserviceaccount.com")
  migrate_sa_db_user = trimsuffix(google_service_account.migrate.email, ".gserviceaccount.com")

  labels = {
    app        = "redlamp"
    managed_by = "terraform"
  }
}

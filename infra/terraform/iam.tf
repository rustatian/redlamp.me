resource "google_service_account" "api" {
  account_id   = "redlamp-api"
  display_name = "redlamp.me API Runtime"

  depends_on = [google_project_service.api["iam.googleapis.com"]]
}

resource "google_service_account" "migrate" {
  account_id   = "redlamp-migrate"
  display_name = "redlamp.me Database Migrations"

  depends_on = [google_project_service.api["iam.googleapis.com"]]
}

resource "google_service_account" "runner" {
  account_id   = "redlamp-runner"
  display_name = "redlamp.me Python Runner Runtime"

  depends_on = [google_project_service.api["iam.googleapis.com"]]
}

resource "google_service_account" "deploy" {
  account_id   = "redlamp-deploy"
  display_name = "redlamp.me GitHub Actions Deployer"

  depends_on = [google_project_service.api["iam.googleapis.com"]]
}

resource "google_project_iam_member" "api_cloudsql_client" {
  project = var.project_id
  role    = "roles/cloudsql.client"
  member  = google_service_account.api.member
}

resource "google_project_iam_member" "api_cloudsql_user" {
  project = var.project_id
  role    = "roles/cloudsql.instanceUser"
  member  = google_service_account.api.member
}

resource "google_project_iam_member" "api_vertex_user" {
  project = var.project_id
  role    = "roles/aiplatform.user"
  member  = google_service_account.api.member
}

resource "google_secret_manager_secret_iam_member" "api_accounts" {
  secret_id = google_secret_manager_secret.leetcode_accounts.secret_id
  role      = "roles/secretmanager.secretAccessor"
  member    = google_service_account.api.member
}

resource "google_project_iam_member" "migrate_cloudsql_client" {
  project = var.project_id
  role    = "roles/cloudsql.client"
  member  = google_service_account.migrate.member
}

resource "google_project_iam_member" "migrate_cloudsql_user" {
  project = var.project_id
  role    = "roles/cloudsql.instanceUser"
  member  = google_service_account.migrate.member
}

resource "google_artifact_registry_repository_iam_member" "deploy_writer" {
  location   = google_artifact_registry_repository.app.location
  repository = google_artifact_registry_repository.app.name
  role       = "roles/artifactregistry.writer"
  member     = google_service_account.deploy.member
}

resource "google_project_iam_member" "deploy_run_developer" {
  project = var.project_id
  role    = "roles/run.developer"
  member  = google_service_account.deploy.member
}

resource "google_service_account_iam_member" "deploy_act_as_api" {
  service_account_id = google_service_account.api.name
  role               = "roles/iam.serviceAccountUser"
  member             = google_service_account.deploy.member
}

resource "google_service_account_iam_member" "deploy_act_as_migrate" {
  service_account_id = google_service_account.migrate.name
  role               = "roles/iam.serviceAccountUser"
  member             = google_service_account.deploy.member
}

resource "google_service_account_iam_member" "deploy_act_as_runner" {
  service_account_id = google_service_account.runner.name
  role               = "roles/iam.serviceAccountUser"
  member             = google_service_account.deploy.member
}

resource "google_cloud_run_v2_service_iam_member" "api_invoke_runner" {
  project  = google_cloud_run_v2_service.runner.project
  location = google_cloud_run_v2_service.runner.location
  name     = google_cloud_run_v2_service.runner.name
  role     = "roles/run.invoker"
  member   = google_service_account.api.member
}

resource "google_iam_workload_identity_pool" "github" {
  workload_identity_pool_id = "github-actions"
  display_name              = "GitHub Actions"

  depends_on = [
    google_project_service.api["iam.googleapis.com"],
    google_project_service.api["iamcredentials.googleapis.com"],
    google_project_service.api["sts.googleapis.com"],
  ]
}

resource "google_iam_workload_identity_pool_provider" "github" {
  workload_identity_pool_id          = google_iam_workload_identity_pool.github.workload_identity_pool_id
  workload_identity_pool_provider_id = "github"
  display_name                       = "GitHub OIDC"

  oidc {
    issuer_uri = "https://token.actions.githubusercontent.com"
  }

  attribute_mapping = {
    "google.subject"       = "assertion.sub"
    "attribute.repository" = "assertion.repository"
    "attribute.ref"        = "assertion.ref"
  }

  attribute_condition = "assertion.repository == '${var.github_repository}' && assertion.ref == 'refs/heads/main'"
}

resource "google_service_account_iam_member" "github_deploy_wif" {
  service_account_id = google_service_account.deploy.name
  role               = "roles/iam.workloadIdentityUser"
  member             = "principalSet://iam.googleapis.com/${google_iam_workload_identity_pool.github.name}/attribute.repository/${var.github_repository}"
}

resource "google_compute_network" "main" {
  name                    = "redlamp-vpc"
  auto_create_subnetworks = false

  depends_on = [google_project_service.api["compute.googleapis.com"]]
}

resource "google_compute_subnetwork" "run" {
  name                     = "redlamp-run"
  region                   = var.region
  network                  = google_compute_network.main.id
  ip_cidr_range            = "10.10.0.0/26"
  private_ip_google_access = true
}

resource "google_compute_subnetwork" "runner" {
  name                     = "redlamp-runner"
  region                   = var.region
  network                  = google_compute_network.main.id
  ip_cidr_range            = "10.10.0.64/26"
  private_ip_google_access = false
}

resource "google_compute_firewall" "runner_deny_egress" {
  name        = "redlamp-runner-deny-egress"
  network     = google_compute_network.main.id
  direction   = "EGRESS"
  priority    = 1000
  target_tags = ["redlamp-runner"]

  deny {
    protocol = "all"
  }

  destination_ranges = ["0.0.0.0/0"]
}

resource "google_compute_global_address" "sql_private" {
  name          = "redlamp-sql-private"
  purpose       = "VPC_PEERING"
  address_type  = "INTERNAL"
  prefix_length = 24
  network       = google_compute_network.main.id
}

resource "google_service_networking_connection" "sql" {
  network                 = google_compute_network.main.id
  service                 = "servicenetworking.googleapis.com"
  reserved_peering_ranges = [google_compute_global_address.sql_private.name]

  depends_on = [google_project_service.api["servicenetworking.googleapis.com"]]
}

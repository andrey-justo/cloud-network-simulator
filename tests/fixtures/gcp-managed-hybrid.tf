resource "google_compute_network" "network" {
  name                    = "static-cluster-network"
  auto_create_subnetworks = false
}

resource "google_compute_subnetwork" "nodes" {
  name                     = "static-cluster-nodes"
  region                   = "us-central1"
  network                  = google_compute_network.network.id
  ip_cidr_range            = "10.0.0.0/24"
  private_ip_google_access = true
}

resource "google_container_cluster" "cluster" {
  name               = "static-private-cluster"
  location           = "us-central1"
  initial_node_count = 1
  network            = google_compute_network.network.id
  subnetwork         = google_compute_subnetwork.nodes.id
  networking_mode    = "VPC_NATIVE"
  private_cluster_config {
    enable_private_nodes    = true
    enable_private_endpoint = true
    master_ipv4_cidr_block  = "172.16.0.0/28"
  }
  ip_allocation_policy {
    cluster_ipv4_cidr_block  = "10.4.0.0/14"
    services_ipv4_cidr_block = "10.8.0.0/20"
  }
  master_authorized_networks_config {
    cidr_blocks {
      cidr_block   = "10.0.0.0/24"
      display_name = "private-operations"
    }
  }
  network_policy {
    enabled  = true
    provider = "CALICO"
  }
}

resource "google_compute_external_vpn_gateway" "branch" {
  name            = "static-external-branch"
  redundancy_type = "TWO_IPS_REDUNDANCY"
  interface {
    id         = 0
    ip_address = "198.51.100.10"
  }
  interface {
    id         = 1
    ip_address = "198.51.100.11"
  }
}

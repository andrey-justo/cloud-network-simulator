resource "azurerm_resource_group" "network" {
  name     = "static-cluster-network"
  location = "eastus"
}

resource "azurerm_kubernetes_cluster" "cluster" {
  name                    = "static-private-cluster"
  location                = azurerm_resource_group.network.location
  resource_group_name     = azurerm_resource_group.network.name
  dns_prefix              = "static-private-cluster"
  private_cluster_enabled = true
  default_node_pool {
    name       = "system"
    node_count = 1
    vm_size    = "Standard_D2_v2"
  }
  identity {
    type = "SystemAssigned"
  }
  network_profile {
    network_plugin = "azure"
    network_policy = "azure"
    service_cidr   = "10.2.0.0/24"
    dns_service_ip = "10.2.0.10"
  }
}

resource "azurerm_local_network_gateway" "branch" {
  name                = "static-external-branch"
  location            = azurerm_resource_group.network.location
  resource_group_name = azurerm_resource_group.network.name
  gateway_address     = "198.51.100.10"
  address_space       = ["10.120.0.0/16"]
  bgp_settings {
    asn                 = 64520
    bgp_peering_address = "169.254.21.1"
  }
}

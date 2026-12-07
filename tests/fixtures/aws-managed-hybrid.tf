resource "aws_eks_cluster" "cluster" {
  name     = "static-private-cluster"
  role_arn = "arn:aws:iam::123456789012:role/static-cluster"
  vpc_config {
    subnet_ids              = ["subnet-0123456789abcdef0", "subnet-0123456789abcdef1"]
    endpoint_private_access = true
    endpoint_public_access  = false
  }
  encryption_config {
    resources = ["secrets"]
    provider {
      key_arn = "arn:aws:kms:us-east-1:123456789012:key/12345678-1234-1234-1234-123456789012"
    }
  }
}

resource "aws_vpn_gateway" "cloud" {
  vpc_id = "vpc-0123456789abcdef0"
}

resource "aws_customer_gateway" "branch" {
  bgp_asn    = 64520
  ip_address = "198.51.100.10"
  type       = "ipsec.1"
}

resource "aws_vpn_connection" "branch" {
  vpn_gateway_id      = aws_vpn_gateway.cloud.id
  customer_gateway_id = aws_customer_gateway.branch.id
  type                = "ipsec.1"
  static_routes_only  = false
}

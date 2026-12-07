package harness_intent

import rego.v1

# These are partial, declared-component checks, not end-to-end conformance.
source_mode if input.evidence_kind == "terraform_hcl_source"

resources := [r |
    some r in input.declarations
    r.activation == "always"
] if source_mode else := [r |
    walk(input.planned_values.root_module, [_, r])
    is_object(r)
    object.get(r, "mode", "") == "managed"
    is_object(object.get(r, "values", null))
]

of_type(kind) := [r | some r in resources; r.type == kind]

uncertain(kind) if {
    source_mode
    some r in input.declarations
    r.type == kind
    r.activation == "unknown"
}

present(kinds, minimum) := "supported" if {
    sum([object.get(r, "minimum_instances", 1) | some r in resources; r.type in kinds]) >= minimum
} else := "indeterminate"

private_cidr(cidr) if {
    some block in {"10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16"}
    net.cidr_contains(block, cidr)
}

private_vpcs := "contradicted" if {
    some vpc in of_type("aws_vpc")
    is_string(vpc.values.cidr_block)
    not private_cidr(vpc.values.cidr_block)
} else := "supported" if {
    vpcs := of_type("aws_vpc")
    count(vpcs) > 0
    not uncertain("aws_vpc")
    every vpc in vpcs {
        is_string(vpc.values.cidr_block)
        private_cidr(vpc.values.cidr_block)
    }
} else := "indeterminate"

nonoverlap(kind) := "contradicted" if {
    source_mode
    some r in of_type(kind)
    r.minimum_instances > 1
    is_string(r.values.cidr_block)
    kind == "aws_vpc"
} else := "contradicted" if {
    source_mode
    kind == "aws_subnet"
    some r in of_type(kind)
    r.minimum_instances > 1
    is_string(r.values.cidr_block)
    some vpc in of_type("aws_vpc")
    same_vpc(r, vpc)
} else := "contradicted" if {
    items := of_type(kind)
    some i, j
    i < j
    is_string(items[i].values.cidr_block)
    is_string(items[j].values.cidr_block)
    net.cidr_intersects(items[i].values.cidr_block, items[j].values.cidr_block)
    # Subnet ranges may overlap in separate networks. Unknown/different VPC IDs
    # cannot establish a subnet-overlap violation.
    kind == "aws_vpc"
} else := "contradicted" if {
    kind == "aws_subnet"
    items := of_type(kind)
    some i, j
    i < j
    common_vpc(items[i], items[j])
    is_string(items[i].values.cidr_block)
    is_string(items[j].values.cidr_block)
    net.cidr_intersects(items[i].values.cidr_block, items[j].values.cidr_block)
} else := "supported" if {
    items := of_type(kind)
    count(items) > 0
    not uncertain(kind)
    every item in items { is_string(item.values.cidr_block) }
    not overlapping_cidrs(items)
} else := "indeterminate"

overlapping_cidrs(items) if {
    some i, j
    i < j
    is_string(items[i].values.cidr_block)
    is_string(items[j].values.cidr_block)
    net.cidr_intersects(items[i].values.cidr_block, items[j].values.cidr_block)
}

overlapping_cidrs(items) if {
    source_mode
    some r in items
    r.minimum_instances > 1
    is_string(r.values.cidr_block)
}

same_vpc(subnet, vpc) if {
    not source_mode
    is_string(vpc.values.id)
    is_string(subnet.values.vpc_id)
    vpc.values.id == subnet.values.vpc_id
}

same_vpc(subnet, vpc) if {
    source_mode
    vpc.addressable_singleton == true
    subnet.references.vpc_id == vpc.address
}

common_vpc(a, b) if {
    not source_mode
    is_string(a.values.vpc_id)
    a.values.vpc_id == b.values.vpc_id
}

common_vpc(a, b) if {
    source_mode
    some vpc in of_type("aws_vpc")
    same_vpc(a, vpc)
    same_vpc(b, vpc)
}

contained(subnet) if {
    some vpc in of_type("aws_vpc")
    same_vpc(subnet, vpc)
    within_ranges(subnet, vpc)
}

vpc_ranges(vpc) := array.concat(
    [vpc.values.cidr_block | is_string(vpc.values.cidr_block)],
    [association.values.cidr_block |
        some association in of_type("aws_vpc_ipv4_cidr_block_association")
        same_vpc(association, vpc)
        is_string(association.values.cidr_block)
    ],
)

within_ranges(subnet, vpc) if {
    is_string(subnet.values.cidr_block)
    some cidr in vpc_ranges(vpc)
    net.cidr_contains(cidr, subnet.values.cidr_block)
}

different_vpc(association, vpc) if {
    not source_mode
    is_string(association.values.vpc_id)
    is_string(vpc.values.id)
    association.values.vpc_id != vpc.values.id
}

different_vpc(association, vpc) if {
    source_mode
    is_string(association.references.vpc_id)
    association.references.vpc_id != vpc.address
}

association_known(association, vpc) if {
    same_vpc(association, vpc)
    is_string(association.values.cidr_block)
}

association_known(association, vpc) if different_vpc(association, vpc)

unexpanded_modules if {
    source_mode
    count(input.modules_not_expanded) > 0
}

range_context_known(vpc) if {
    is_string(vpc.values.cidr_block)
    not uncertain("aws_vpc_ipv4_cidr_block_association")
    not unexpanded_modules
    every association in of_type("aws_vpc_ipv4_cidr_block_association") {
        association_known(association, vpc)
    }
}

containment := "contradicted" if {
    some subnet in of_type("aws_subnet")
    some vpc in of_type("aws_vpc")
    same_vpc(subnet, vpc)
    is_string(subnet.values.cidr_block)
    range_context_known(vpc)
    not within_ranges(subnet, vpc)
} else := "supported" if {
    subnets := of_type("aws_subnet")
    count(subnets) > 0
    not uncertain("aws_subnet")
    every subnet in subnets { contained(subnet) }
} else := "indeterminate"

subnet_public_mapping_disabled := "contradicted" if {
    some subnet in of_type("aws_subnet")
    subnet.values.map_public_ip_on_launch == true
} else := "supported" if {
    subnets := of_type("aws_subnet")
    count(subnets) > 0
    not uncertain("aws_subnet")
    every subnet in subnets { subnet.values.map_public_ip_on_launch == false }
} else := "indeterminate"

private_dns_candidate := "supported" if {
    some zone in of_type("aws_route53_zone")
    count(object.get(zone.values, "vpc", [])) > 0
} else := "supported" if {
    count(of_type("aws_service_discovery_private_dns_namespace")) > 0
} else := "indeterminate"

dns_record(record_type) := "supported" if {
    some record in of_type("aws_route53_record")
    record.values.type == record_type
} else := "indeterminate"

dns_alias := "supported" if {
    some record in of_type("aws_route53_record")
    record.values.type == "CNAME"
} else := "supported" if {
    some record in of_type("aws_route53_record")
    count(object.get(record.values, "alias", [])) > 0
} else := "indeterminate"

resolver(direction) := "supported" if {
    some endpoint in of_type("aws_route53_resolver_endpoint")
    endpoint.values.direction == direction
} else := "indeterminate"

eks_private_admin := "contradicted" if {
    some cluster in of_type("aws_eks_cluster")
    some config in cluster.values.vpc_config
    config.endpoint_public_access == true
} else := "supported" if {
    clusters := of_type("aws_eks_cluster")
    count(clusters) > 0
    not uncertain("aws_eks_cluster")
    every cluster in clusters {
        count(cluster.values.vpc_config) > 0
        every config in cluster.values.vpc_config {
            config.endpoint_public_access == false
            config.endpoint_private_access == true
        }
    }
} else := "indeterminate"

avoid_range(cidr) := "contradicted" if {
    some r in resources
    r.type in {"aws_vpc", "aws_subnet"}
    is_string(r.values.cidr_block)
    net.cidr_intersects(r.values.cidr_block, cidr)
} else := "supported" if {
    items := [r | some r in resources; r.type in {"aws_vpc", "aws_subnet"}]
    count(items) > 0
    not uncertain("aws_vpc")
    not uncertain("aws_subnet")
    every item in items {
        is_string(item.values.cidr_block)
        not net.cidr_intersects(item.values.cidr_block, cidr)
    }
} else := "indeterminate"

multi_zone_subnets := "supported" if {
    zones := {r.values.availability_zone |
        some r in of_type("aws_subnet")
        is_string(r.values.availability_zone)
        r.values.availability_zone != ""
    }
    count(zones) >= 2
} else := "indeterminate"

bgp_vpn := "supported" if {
    some vpn in of_type("aws_vpn_connection")
    vpn.values.static_routes_only == false
} else := "indeterminate"

s3_gateway_endpoint := "supported" if {
    some endpoint in of_type("aws_vpc_endpoint")
    endpoint.values.vpc_endpoint_type == "Gateway"
    endswith(endpoint.values.service_name, ".s3")
} else := "indeterminate"

vpc_cni_addon := "supported" if {
    some addon in of_type("aws_eks_addon")
    addon.values.addon_name == "vpc-cni"
} else := "indeterminate"

sg_rules(direction) := array.concat(
    [rule |
        some group in of_type("aws_security_group")
        some rule in object.get(group.values, direction, [])
    ],
    [r.values |
        some r in resources
        r.type == "aws_security_group_rule"
        r.values.type == direction
    ],
)

port_rule(direction, port) := "supported" if {
    some rule in sg_rules(direction)
    rule.protocol in {"tcp", "6"}
    is_number(rule.from_port)
    is_number(rule.to_port)
    rule.from_port <= port
    rule.to_port >= port
} else := "supported" if {
    kind := sprintf("aws_vpc_security_group_%s_rule", [direction])
    some r in of_type(kind)
    r.values.ip_protocol in {"tcp", "6"}
    is_number(r.values.from_port)
    is_number(r.values.to_port)
    r.values.from_port <= port
    r.values.to_port >= port
} else := "indeterminate"

checks := {
    "private_vpcs": private_vpcs,
    "vpc_nonoverlap": nonoverlap("aws_vpc"),
    "subnet_nonoverlap": nonoverlap("aws_subnet"),
    "subnet_containment": containment,
    "subnet_public_mapping_disabled": subnet_public_mapping_disabled,
    "two_vpcs": present({"aws_vpc"}, 2),
    "three_vpcs": present({"aws_vpc"}, 3),
    "three_subnets": present({"aws_subnet"}, 3),
    "additional_vpc_range": present({"aws_vpc_ipv4_cidr_block_association"}, 1),
    "nat_candidate": present({"aws_nat_gateway"}, 1),
    "egress_eip_candidate": present({"aws_eip"}, 1),
    "private_dns_candidate": private_dns_candidate,
    "two_dns_zones": present({"aws_route53_zone", "aws_service_discovery_private_dns_namespace"}, 2),
    "dns_a_record": dns_record("A"),
    "dns_alias": dns_alias,
    "dns_inbound_resolver": resolver("INBOUND"),
    "dns_outbound_resolver": resolver("OUTBOUND"),
    "dns_forwarding_rule": present({"aws_route53_resolver_rule"}, 1),
    "s3_gateway_endpoint": s3_gateway_endpoint,
    "eks_private_admin": eks_private_admin,
    "two_eks_clusters": present({"aws_eks_cluster"}, 2),
    "eks_network_policy_addon_candidate": vpc_cni_addon,
    "multi_zone_subnets": multi_zone_subnets,
    "flow_log_candidate": present({"aws_flow_log"}, 1),
    "vpn_candidate": present({"aws_vpn_connection"}, 1),
    "two_vpn_candidates": present({"aws_vpn_connection"}, 2),
    "bgp_vpn_candidate": bgp_vpn,
    "dedicated_link_candidate": present({"aws_dx_private_virtual_interface", "aws_dx_transit_virtual_interface"}, 1),
    "transit_candidate": present({"aws_ec2_transit_gateway"}, 1),
    "ingress_443_rule": port_rule("ingress", 443),
    "ingress_22_rule": port_rule("ingress", 22),
    "ingress_5432_rule": port_rule("ingress", 5432),
    "ingress_8080_rule": port_rule("ingress", 8080),
    "egress_443_rule": port_rule("egress", 443),
    "egress_5432_rule": port_rule("egress", 5432),
    "egress_tcp_53_rule": port_rule("egress", 53),
    "avoid_10_100": avoid_range("10.100.0.0/16"),
    "avoid_10_120": avoid_range("10.120.0.0/16"),
    "avoid_10_132": avoid_range("10.132.0.0/16"),
    "avoid_10_133": avoid_range("10.133.0.0/16"),
}

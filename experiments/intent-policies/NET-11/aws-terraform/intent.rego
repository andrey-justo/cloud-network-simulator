package harness_intent

import rego.v1

# Draft partial coverage. Unknown planned values must remain indeterminate.
resources := [resource |
    walk(input.planned_values.root_module, [_, resource])
    is_object(resource)
    object.get(resource, "mode", "") == "managed"
    is_object(object.get(resource, "values", null))
]

vpcs := [r | some r in resources; r.type == "aws_vpc"]
subnets := [r | some r in resources; r.type == "aws_subnet"]

private_cidr(cidr) if {
    some block in {"10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16"}
    net.cidr_contains(block, cidr)
}

private_addressing := "contradicted" if {
    some vpc in vpcs
    cidr := vpc.values.cidr_block
    is_string(cidr)
    not private_cidr(cidr)
} else := "supported" if {
    count(vpcs) > 0
    every vpc in vpcs {
        is_string(vpc.values.cidr_block)
        private_cidr(vpc.values.cidr_block)
    }
} else := "indeterminate"

nonoverlap := "contradicted" if {
    some i, j
    i < j
    is_string(vpcs[i].values.cidr_block)
    is_string(vpcs[j].values.cidr_block)
    net.cidr_intersects(vpcs[i].values.cidr_block, vpcs[j].values.cidr_block)
} else := "supported" if {
    count(vpcs) > 0
    every vpc in vpcs {
        is_string(vpc.values.cidr_block)
    }
} else := "indeterminate"

contained(subnet) if {
    some vpc in vpcs
    is_string(vpc.values.id)
    is_string(subnet.values.vpc_id)
    vpc.values.id == subnet.values.vpc_id
    is_string(vpc.values.cidr_block)
    is_string(subnet.values.cidr_block)
    net.cidr_contains(vpc.values.cidr_block, subnet.values.cidr_block)
}

containment := "contradicted" if {
    some subnet in subnets
    some vpc in vpcs
    is_string(vpc.values.id)
    is_string(subnet.values.vpc_id)
    vpc.values.id == subnet.values.vpc_id
    is_string(vpc.values.cidr_block)
    is_string(subnet.values.cidr_block)
    not net.cidr_contains(vpc.values.cidr_block, subnet.values.cidr_block)
} else := "supported" if {
    count(subnets) > 0
    every subnet in subnets {
        contained(subnet)
    }
} else := "indeterminate"

checks := {
    "private_addressing": private_addressing,
    "network_nonoverlap": nonoverlap,
    "subnet_containment": containment,
}

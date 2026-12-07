"""IaC implementation bindings and provider-independent scenario planning."""

from typing import Any

TARGETS = {
    "azure-bicep": {"cloud": "azure", "language": "bicep", "file": "template.bicep"},
    "azure-terraform": {
        "cloud": "azure",
        "language": "terraform",
        "file": "main.tf",
        "provider": "azurerm",
        "version": "4.0.1",
    },
    "aws-terraform": {
        "cloud": "aws",
        "language": "terraform",
        "file": "main.tf",
        "provider": "aws",
        "version": "5.70.0",
    },
    "gcp-terraform": {
        "cloud": "gcp",
        "language": "terraform",
        "file": "main.tf",
        "provider": "google",
        "version": "6.8.0",
    },
}


def scenario_matrix(
    scenario_id: str,
    specification: dict[str, Any],
    sources: dict[str, str],
    targets: list[str],
) -> tuple[dict[str, Any], list[dict[str, str]], list[dict[str, str]]]:
    scope = specification.get("scope", "portable")
    if scope not in ("portable", "provider_specific"):
        raise ValueError(f"{scenario_id}: scope must be portable or provider_specific.")
    if scope == "portable":
        if "supported_targets" in specification:
            raise ValueError(f"{scenario_id}: portable scenarios must not declare supported_targets.")
        supported = targets
    else:
        supported = specification.get("supported_targets")
        if (
            not isinstance(supported, list)
            or not supported
            or any(not isinstance(target, str) or target not in TARGETS for target in supported)
            or len(set(supported)) != len(supported)
        ):
            raise ValueError(f"{scenario_id}: provider_specific supported_targets must list unique known targets.")
    for field in ("name", "objective", "family"):
        if (
            not isinstance(specification.get(field), str)
            or not specification[field].strip()
        ):
            raise ValueError(f"{scenario_id}: {field} must be a nonempty string.")
    if not specification.get("acceptance_criteria"):
        raise ValueError(f"{scenario_id}: high-level acceptance_criteria are required.")
    if any(
        key in specification for key in ("resources", "contract", "benchmark_contract")
    ):
        raise ValueError(
            f"{scenario_id}: specifications must not prescribe a resource graph."
        )
    implementations = []
    skipped = []
    for target in targets:
        if target not in supported:
            skipped.append(
                {
                    "intent": scenario_id,
                    "target": target,
                    "reason": f"This explicitly provider-specific scenario does not support {target}; its requirements are not rewritten.",
                }
            )
            continue
        implementations.append({"scenario_id": scenario_id, "target": target})
    scenario = {
        "intent": scenario_id,
        "scope": scope,
        "family": specification["family"],
        "specification": {
            key: value
            for key, value in specification.items()
            if key not in ("supported_targets", "family", "scope")
        },
        "sources": dict(sources),
    }
    return scenario, implementations, skipped

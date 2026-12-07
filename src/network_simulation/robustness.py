"""Reproducible, offline randomization of requirement presentation."""

from __future__ import annotations

import argparse
import hashlib
import json
import random
from dataclasses import asdict
from pathlib import Path
from tempfile import NamedTemporaryFile
from typing import Any

import yaml

from network_simulation.dto import RobustnessBundleDTO, RobustnessVariantDTO
from network_simulation.scenario_context import render_requirements

PROTOCOL = "seeded-requirement-presentation-v1"
FIELDS = (
    ("acceptance_criteria", "Requirements"),
    ("connectivity_requirements", "Required connectivity"),
    ("security_requirements", "Security requirements"),
    ("architectural_requirements", "Architectural constraints"),
)


def digest(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


class _BundleDumper(yaml.SafeDumper):
    pass


def _represent_string(dumper: yaml.SafeDumper, value: str) -> yaml.ScalarNode:
    return dumper.represent_scalar(
        "tag:yaml.org,2002:str", value, style="|" if "\n" in value else None,
    )


_BundleDumper.add_representer(str, _represent_string)


def write_bundle(path: Path, bundle: RobustnessBundleDTO) -> None:
    text = yaml.dump(asdict(bundle), Dumper=_BundleDumper, sort_keys=False, allow_unicode=True)
    path.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(
        mode="w", encoding="utf-8", dir=path.parent, suffix=".tmp", delete=False,
    ) as handle:
        temporary = Path(handle.name)
        try:
            handle.write(text)
        except OSError:
            handle.close()
            temporary.unlink(missing_ok=True)
            raise
    try:
        temporary.replace(path)
    finally:
        temporary.unlink(missing_ok=True)


def make_bundle(specification: dict[str, Any], *, seed: int, count: int) -> RobustnessBundleDTO:
    if type(seed) is not int or type(count) is not int or count < 1:
        raise ValueError("Robustness requires an integer seed and positive variant count.")
    scenario_id = specification["scenario_id"]
    rng = random.Random(int(digest(f"{PROTOCOL}:{scenario_id}:{seed}"), 16))
    original = render_requirements(specification)
    variants: list[RobustnessVariantDTO] = []
    seen = {original}
    for _ in range(max(100, count * 100)):
        sections = []
        components = list(specification.get("required_components", {}).items())
        rng.shuffle(components)
        if components:
            sections.append(("Required capabilities", [
                f"{name.replace('_', ' ')}: {description}"
                for name, description in components
            ]))
        for field, heading in FIELDS:
            values = list(specification.get(field, []))
            rng.shuffle(values)
            if values:
                sections.append((heading, values))
        rng.shuffle(sections)
        bullet = rng.choice(("- ", "* "))
        separator = rng.choice(("\n", "\n\n"))
        parts = [specification["name"], specification["objective"]]
        parts.extend(
            heading + ":\n" + "\n".join(bullet + value for value in values)
            for heading, values in sections
        )
        text = separator.join(parts) + "\n"
        if text in seen:
            continue
        seen.add(text)
        variants.append(RobustnessVariantDTO(
            variant_id=f"random-{len(variants) + 1:03d}", requirements=text,
        ))
        if len(variants) == count:
            break
    if len(variants) != count:
        raise ValueError(f"{scenario_id}: not enough distinct presentation variants; reduce the count.")
    return RobustnessBundleDTO(
        schema_version=2, protocol=PROTOCOL, scenario_id=scenario_id,
        seed=seed, variants=variants,
    )


def bundle_path(workspace: Path, scenario_id: str, seed: int, count: int) -> Path:
    return workspace / "scenarios" / "robustness" / scenario_id / f"seed-{seed}-n{count}.yaml"


def load_variants(
    workspace: Path, specification: dict[str, Any], *, seed: int, count: int,
) -> dict[str, str]:
    path = bundle_path(workspace, specification["scenario_id"], seed, count)
    if not path.is_file():
        raise ValueError(
            f"Missing robustness bundle: {path}. Generate it with "
            "python -m network_simulation.robustness --config <config> --write."
        )
    saved = RobustnessBundleDTO.from_dict(yaml.safe_load(path.read_text(encoding="utf-8")))
    expected = make_bundle(specification, seed=seed, count=count)
    if saved != expected:
        raise ValueError(f"Stale or modified robustness bundle: {path}. Use a new seed/count or explicitly archive the old bundle.")
    return {
        "original": render_requirements(specification),
        **{item.variant_id: item.requirements for item in saved.variants},
    }


def summarize_robustness(trials: list[dict[str, Any]]) -> dict[str, Any]:
    result: dict[str, Any] = {
        "scope": "Presentation sensitivity, not semantic correctness. Variants are paired perturbations, not independent scenario replications.",
        "models": {},
    }
    for model in sorted({trial["model"] for trial in trials}):
        records = [trial for trial in trials if trial["model"] == model]
        originals = {
            (trial["scenario_id"], trial["repetition"]): trial
            for trial in records if trial["variant_id"] == "original"
        }
        variants = {}
        for variant in sorted({trial["variant_id"] for trial in records} - {"original"}):
            values = [trial for trial in records if trial["variant_id"] == variant]
            pairs = [
                (originals[(value["scenario_id"], value["repetition"])], value)
                for value in values
                if (value["scenario_id"], value["repetition"]) in originals
            ]
            variants[variant] = {
                "paired_units": len(pairs), "missing_original_units": len(values) - len(pairs),
                "conditions": {
                    arm: {
                        "original_pass_rate": sum(a["conditions"][arm]["visible_checks_passed"] for a, _ in pairs) / len(pairs) if pairs else None,
                        "variant_pass_rate": sum(b["conditions"][arm]["visible_checks_passed"] for _, b in pairs) / len(pairs) if pairs else None,
                        "paired_pass_rate_difference": sum(
                            int(b["conditions"][arm]["visible_checks_passed"]) - int(a["conditions"][arm]["visible_checks_passed"])
                            for a, b in pairs
                        ) / len(pairs) if pairs else None,
                        "changed_outcomes": sum(
                            a["conditions"][arm]["visible_checks_passed"] != b["conditions"][arm]["visible_checks_passed"]
                            for a, b in pairs
                        ),
                        "operational_error_pairs": sum(
                            a["conditions"][arm]["operational_error"] or b["conditions"][arm]["operational_error"]
                            for a, b in pairs
                        ),
                    } for arm in ("one_shot", "tool_feedback")
                },
            }
        result["models"][model] = {"original_units": len(originals), "variants": variants}
    return result


def main(argv: list[str] | None = None) -> int:
    from network_simulation.configuration import POCConfig
    from network_simulation.study import ControlledStudyRunner

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--workspace", type=Path, default=Path.cwd())
    parser.add_argument("--config", type=Path, required=True)
    parser.add_argument("--scenario", action="append", dest="scenarios")
    parser.add_argument("--seed", type=int)
    parser.add_argument("--variants", type=int)
    parser.add_argument("--write", action="store_true", help="Persist bundles; without this flag only preview paths and counts.")
    args = parser.parse_args(argv)
    workspace = args.workspace.resolve()
    try:
        config = POCConfig.load_yaml(str(workspace / args.config))
        count = args.variants if args.variants is not None else config.study.robustness_variants
        seed = args.seed if args.seed is not None else config.study.random_seed
        config.study.robustness_variants = 0
        scenarios = args.scenarios or (
            config.experiment.pilot_scenarios if config.experiment.experiment_phase == "pilot"
            else config.experiment.main_scenarios
        )
        plan = ControlledStudyRunner(workspace_dir=workspace, config=config).plan(scenarios)
        bundles = [
            (bundle_path(workspace, key, seed, count), make_bundle(value["specification"], seed=seed, count=count))
            for key, value in plan["scenarios"].items()
        ]
        for path, bundle in bundles:
            if path.exists() and RobustnessBundleDTO.from_dict(yaml.safe_load(path.read_text(encoding="utf-8"))) != bundle:
                raise ValueError(f"Refusing to overwrite a different bundle: {path}")
        if args.write:
            for path, bundle in bundles:
                write_bundle(path, bundle)
        print(json.dumps({
            "paid_execution": False, "written": args.write,
            "seed": seed, "random_variants_per_scenario": count,
            "paths": [str(path) for path, _ in bundles],
            "paired_units": len(plan["schedule"]) * (count + 1),
            "maximum_generation_requests": plan["maximum_generation_requests"] * (count + 1),
        }, indent=2))
        return 0
    except (OSError, ValueError, yaml.YAMLError) as error:
        parser.exit(2, f"Robustness preparation failed: {error}\n")


if __name__ == "__main__":
    raise SystemExit(main())

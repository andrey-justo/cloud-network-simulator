import json

import pytest

from network_simulation.configuration import POCConfig
from network_simulation.live_experiment import (
    RESPONSE_EXTRACTION_POLICY,
    _extract_iac_response,
)
from network_simulation.study import COMMON_PROMPT, ControlledStudyRunner


@pytest.mark.parametrize("language,source", [
    ("terraform", 'resource "example" "network" {}\n'),
    ("terraform", '// Explanation\nlocals {\n name = "network"\n}\n'),
    ("terraform", '# Explanation\nvariable "name" { type = string }\n'),
    ("terraform", '/* Explanation */\noutput "value" { value = "example" }\n'),
    ("terraform", 'data "example" "network" {}\n'),
    ("terraform", 'module "network" { source = "./network" }\n'),
    ("bicep", "// Explanation\nparam location string = 'eastus'\n"),
    ("bicep", "/* Explanation */\ntargetScope = 'resourceGroup'\n"),
    ("bicep", "@description('A name')\nparam name string\n"),
    ("bicep", "resource example 'Example/type@2020-01-01' = {}\n"),
])
def test_plain_source_and_comments_are_preserved(language, source):
    assert _extract_iac_response(source, language) == (source, "plain")


@pytest.mark.parametrize("language,label", [
    ("terraform", "terraform"), ("terraform", "hcl"), ("terraform", "tf"),
    ("terraform", ""), ("bicep", "bicep"), ("bicep", ""),
])
@pytest.mark.parametrize("fence", ["```", "~~~"])
def test_single_fenced_source_is_extracted_without_changing_code(language, label, fence):
    source = 'locals { name = "example" }\n' if language == "terraform" else "param name string\n"
    response = f"Here is the source.\n{fence}{label}\n{source}{fence}\nExplanation after the code.\n"
    assert _extract_iac_response(response, language) == (source, "fenced")


@pytest.mark.parametrize("response", [
    "",
    "I'll inspect the workspace and provider setup.",
    "Here is the source:\nresource \"example\" \"network\" {}\n",
    "// I'll inspect the workspace.\n",
    "# Commentary only\n",
    "/* Commentary only */",
    "/* Unclosed comment",
    "```hcl\n// No code\n```\n",
    "```hcl\nresource \"example\" \"network\" {}\n",
    "```hcl\nresource \"example\" \"network\" {}\n~~~\n",
    "```hcl\nresource \"example\" \"network\" {}\n```\n```hcl\nlocals {}\n```\n",
    "```python\nprint('not IaC')\n```\n",
    "```bicep\nparam name string\n```\n",
])
def test_commentary_missing_code_and_ambiguous_fences_are_rejected(response):
    with pytest.raises(ValueError):
        _extract_iac_response(response, "terraform")


@pytest.mark.parametrize("target,source", [
    ("azure-bicep", "param name string\n"),
    ("azure-terraform", 'variable "name" { type = string }\n'),
    ("aws-terraform", 'variable "name" { type = string }\n'),
    ("gcp-terraform", 'variable "name" { type = string }\n'),
])
@pytest.mark.parametrize("fenced", [False, True])
def test_study_preserves_raw_response_and_records_extraction(tmp_path, target, source, fenced):
    language = "bicep" if target == "azure-bicep" else "hcl"
    response = f"Explanation\n```{language}\n{source}```\n" if fenced else source
    runner = ControlledStudyRunner(
        workspace_dir=tmp_path, config=POCConfig(),
        llm_clients={"fixture": lambda prompt: response},
    )
    directory = tmp_path / "candidate"
    record = runner._generate("fixture", "prompt", directory, target)
    assert record["status"] == "generated"
    assert (directory / "response.txt").read_text() == response
    filename = "template.bicep" if target == "azure-bicep" else "main.tf"
    assert (directory / filename).read_text() == source
    assert record["response_extraction"] == {
        "policy": RESPONSE_EXTRACTION_POLICY, "status": "extracted",
        "mode": "fenced" if fenced else "plain",
    }


def test_study_rejection_keeps_response_and_never_invokes_validator(tmp_path):
    response = "I'll inspect the workspace."
    runner = ControlledStudyRunner(
        workspace_dir=tmp_path, config=POCConfig(),
        llm_clients={"fixture": lambda prompt: response},
    )
    directory = tmp_path / "candidate"
    record = runner._generate("fixture", "prompt", directory, "aws-terraform")
    assert record["status"] == "generation_failed"
    assert record["response_extraction"]["status"] == "rejected"
    assert record["response_sha256"]
    assert "recognizable IaC code" in record["error"]
    assert (directory / "response.txt").read_text() == response
    assert not (directory / "main.tf").exists()
    runner.terraform.validate = lambda *args: pytest.fail("No code to validate")
    assert runner._visible(record, "NET-11")["generation"]["status"] == "failed"
    assert json.loads((directory / "generation.json").read_text()) == record


def test_all_builtin_prompts_require_code_with_only_language_comments():
    prompts = POCConfig().prompts
    texts = [
        COMMON_PROMPT, prompts.system_prompt_b1, prompts.system_prompt_t1,
        prompts.system_prompt_iterative,
        *(ControlledStudyRunner._target_prompt(target) for target in [
            "azure-bicep", "azure-terraform", "aws-terraform", "gcp-terraform",
        ]),
    ]
    for text in texts:
        assert "Any explanation must be a valid" in text
        assert "Markdown fences, standalone prose, plans, or tool-use" in text

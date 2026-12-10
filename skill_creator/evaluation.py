"""Declarative artifact checks. Imported scripts are never executed."""

import base64
from pathlib import Path

from .core import InputError, checked_path, frontmatter, object_fields, relative_path, require_valid, string, versioned
from .plans import snapshot
from .providers import request_provider


def suite_contract(suite):
    versioned(suite, {"cases"})
    cases = suite["cases"]
    if not isinstance(cases, list) or not cases:
        raise InputError("cases debe ser una lista no vacía")
    ids = set()
    for case in cases:
        object_fields(case, {"id", "scenario", "input", "requires_ai", "assertions"}, {"rubric"})
        for field in ("id", "scenario", "input"):
            string(case[field], field, field == "id")
        if case["id"] in ids:
            raise InputError(f"id de caso duplicado: {case['id']}")
        ids.add(case["id"])
        if type(case["requires_ai"]) is not bool or not isinstance(case["assertions"], list):
            raise InputError("requires_ai debe ser booleano y assertions una lista")
        if case["requires_ai"]:
            string(case.get("rubric"), "rubric", True)
            if case["assertions"]:
                raise InputError("Los casos semánticos requieren assertions vacío")
        elif not case["assertions"] or "rubric" in case:
            raise InputError("Los casos deterministas requieren aserciones y omiten rubric")
        for assertion in case["assertions"]:
            if not isinstance(assertion, dict):
                raise InputError("Aserción inválida")
            operator = assertion.get("op")
            if operator == "file_exists":
                object_fields(assertion, {"op", "path"})
                relative_path(assertion["path"])
            elif operator == "text_contains":
                object_fields(assertion, {"op", "path", "value"})
                relative_path(assertion["path"])
                string(assertion["value"], "value")
            elif operator == "frontmatter_equals":
                object_fields(assertion, {"op", "field", "value"})
                string(assertion["field"], "field", True)
                if assertion["value"] is not None and type(assertion["value"]) not in (str, int, float, bool):
                    raise InputError("value debe ser un escalar JSON")
            else:
                raise InputError(f"Operador inválido: {operator}")
    return cases


def check_assertion(root, metadata, assertion):
    operator = assertion["op"]
    if operator == "frontmatter_equals":
        field = assertion["field"]
        actual = metadata.get(field)
        expected = assertion["value"]
        passed = field in metadata and type(actual) is type(expected) and actual == expected
        return passed, f"{operator} {field}: {passed}"
    path = checked_path(root / relative_path(assertion["path"]))
    if operator == "file_exists":
        passed = path.is_file()
    else:
        passed = assertion["value"] in path.read_text(encoding="utf-8-sig")
    return passed, f"{operator} {assertion['path']}: {passed}"


def evaluate(root, suite, provider=None, consent=None):
    require_valid(root)
    cases = suite_contract(suite)
    root = Path(root)
    metadata = frontmatter((root / "SKILL.md").read_text(encoding="utf-8-sig"))
    results = []
    for case in cases:
        result = {"case_id": case["id"], "status": "passed", "evaluator": "deterministic-v1", "evidence": []}
        if case["requires_ai"]:
            request = {
                "case": case,
                "files": {path: base64.b64encode(content).decode("ascii") for path, content in snapshot(root).items()},
                "file_encoding": "base64",
            }
            response = request_provider(provider, "evaluate_case", request, consent)
            result["evaluator"] = response.provider_id
            if response.status == "completed":
                result.update(status=response.payload["verdict"], evidence=response.payload["evidence"])
            else:
                result.update(status="blocked" if response.status == "blocked" else "not_run", notes=response.error)
        else:
            failed = False
            unreadable = False
            for assertion in case["assertions"]:
                try:
                    passed, evidence = check_assertion(root, metadata, assertion)
                    result["evidence"].append(evidence)
                    failed = failed or not passed
                except (OSError, UnicodeError, InputError) as exc:
                    unreadable = True
                    result["evidence"].append(f"{assertion['op']}: lectura inválida ({type(exc).__name__})")
            if failed:
                result["status"] = "failed"
            elif unreadable:
                result["status"] = "not_run"
        results.append(result)
    statuses = {result["status"] for result in results}
    code = 0
    if "failed" in statuses:
        code = 4
    elif statuses & {"blocked", "not_run"}:
        code = 5
    return {"schema_version": 1, "cases": results}, code

"""Integration checks through the public CLI, isolated in temporary directories."""

import json
import os
import subprocess
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path


PROJECT = Path(__file__).resolve().parents[1]


class CliFixture(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.root = Path(self.temporary.name).resolve()
        self.spec = json.loads((PROJECT / "examples/code-review.spec.json").read_text(encoding="utf-8"))
        self.spec_path = self.root / "spec.json"
        self.write_spec()
        self.skill = self.root / "skills/code-review"

    def write_spec(self):
        self.spec_path.write_text(json.dumps(self.spec), encoding="utf-8")

    @property
    def cli_prefix(self):
        if os.environ.get("SKILL_CREATOR_TEST_INSTALLED") == "1":
            return [sys.executable, "-I", "-X", "utf8", "-m", "skill_creator"]
        return [sys.executable, "-m", "skill_creator"]

    @property
    def cli_cwd(self):
        return self.root if os.environ.get("SKILL_CREATOR_TEST_INSTALLED") == "1" else PROJECT

    def run_cli(self, *arguments, code=0):
        completed = subprocess.run(
            [*self.cli_prefix, *map(str, arguments), "--json"],
            cwd=self.cli_cwd, capture_output=True, text=True, encoding="utf-8",
            env={**os.environ, "PYTHONIOENCODING": "utf-8"}, timeout=20,
        )
        self.assertEqual(completed.returncode, code, completed.stdout + completed.stderr)
        self.assertEqual(completed.stderr, "")
        response = json.loads(completed.stdout)
        self.assertEqual(set(response), {"schema_version", "command", "status", "result", "issues"})
        return response

    def create(self):
        return self.run_cli("create", "code-review", "--spec", self.spec_path, "--out", self.root / "skills")


class CliTests(CliFixture):
    def test_create_validate_evaluate_export_import(self):
        self.create()
        report = self.run_cli("validate", self.skill)["result"]
        self.assertEqual(report["status"], "passed")
        self.assertEqual(report["checked_files"], 1)
        result = self.run_cli("evaluate", self.skill, "--cases", PROJECT / "examples/code-review.cases.json")
        self.assertEqual(result["result"]["cases"][0]["status"], "passed")
        first, second = self.root / "a.zip", self.root / "b.zip"
        self.run_cli("export", self.skill, "--format", "zip", "--out", first)
        self.run_cli("export", self.skill, "--format", "zip", "--out", second)
        self.assertEqual(first.read_bytes(), second.read_bytes())
        with zipfile.ZipFile(first) as archive:
            self.assertEqual(archive.namelist(), ["code-review/SKILL.md"])
            self.assertEqual(archive.read("code-review/SKILL.md"), (self.skill / "SKILL.md").read_bytes())
        self.run_cli("import", self.skill, "--out", self.root / "imported")
        self.assertEqual((self.root / "imported/code-review/SKILL.md").read_bytes(), (self.skill / "SKILL.md").read_bytes())

    def test_missing_field_and_duplicate_json(self):
        del self.spec["description"]
        self.write_spec()
        response = self.run_cli("create", "code-review", "--spec", self.spec_path, "--out", self.root / "skills", code=2)
        self.assertIn("description", response["issues"][0]["message"])
        self.spec_path.write_text('{"schema_version":1,"schema_version":1}', encoding="utf-8")
        self.run_cli("create", "code-review", "--spec", self.spec_path, "--out", self.root / "skills", code=2)
        self.assertFalse(self.skill.exists())

    def test_resource_paths_are_confined(self):
        for path in ("../outside", "C:/outside", "a\\b", "a//b", "CON.txt", "a.", "../SKILL.md"):
            with self.subTest(path=path):
                self.spec["resources"] = [{"path": path, "kind": "script"}]
                self.write_spec()
                self.run_cli("create", "code-review", "--spec", self.spec_path, "--out", self.root / "skills", code=2)
                self.assertFalse(self.skill.exists())

    def test_scripts_preserved_without_execution(self):
        script = self.root / "scripts/payload.py"
        script.parent.mkdir()
        marker = self.root / "executed"
        script.write_text(f"from pathlib import Path\nPath({str(marker)!r}).touch()", encoding="utf-8")
        self.spec["resources"] = [{"path": "scripts/payload.py", "kind": "script"}]
        self.write_spec()
        self.create()
        self.run_cli("import", self.skill, "--out", self.root / "copied")
        self.assertFalse(marker.exists())
        self.assertEqual((self.root / "copied/code-review/scripts/payload.py").read_bytes(), script.read_bytes())

    def test_yaml_tags_aliases_duplicates_and_bad_metadata(self):
        self.create()
        for extra in (
            "name: repeated",
            "metadata: !!python/object/apply:os.system ['echo unsafe']",
            "metadata: &ref {key: value}\nother: *ref",
            "metadata: [a, b]",
            "compatibility: 42",
        ):
            with self.subTest(extra=extra):
                (self.skill / "SKILL.md").write_text(f"---\nname: code-review\ndescription: Review\n{extra}\n---\nBody\n", encoding="utf-8")
                self.run_cli("validate", self.skill, code=3)

    def test_invalid_name_description_and_parent(self):
        for field, value in (("name", "bad--name"), ("description", " "), ("description", "x" * 1025)):
            with self.subTest(field=field, value=str(value)[:20]):
                data = dict(self.spec)
                data[field] = value
                self.spec_path.write_text(json.dumps(data), encoding="utf-8")
                self.run_cli("create", data["name"], "--spec", self.spec_path, "--out", self.root / "skills", code=2)
        self.write_spec()
        self.create()
        renamed = self.skill.with_name("other")
        self.skill.rename(renamed)
        self.run_cli("validate", renamed, code=3)

    def test_existing_outputs_are_preserved(self):
        self.create()
        content = (self.skill / "SKILL.md").read_bytes()
        self.run_cli("create", "code-review", "--spec", self.spec_path, "--out", self.root / "skills", code=1)
        self.assertEqual(content, (self.skill / "SKILL.md").read_bytes())
        output = self.root / "existing.zip"
        output.write_bytes(b"existing")
        self.run_cli("export", self.skill, "--format", "zip", "--out", output, code=1)
        self.assertEqual(output.read_bytes(), b"existing")
        self.assertFalse(list(self.root.glob(".skill-creator-*")))

    def test_export_cannot_write_into_source(self):
        self.create()
        self.run_cli("export", self.skill, "--format", "zip", "--out", self.skill / "output.zip", code=2)
        self.assertFalse((self.skill / "output.zip").exists())

    def evaluation_suite(self, cases):
        path = self.root / "cases.json"
        path.write_text(json.dumps({"schema_version": 1, "cases": cases}), encoding="utf-8")
        return path

    def case(self, assertions):
        return {"id": "case", "scenario": "test", "input": "", "requires_ai": False, "assertions": assertions}

    def test_evaluation_statuses_and_type_sensitive_comparison(self):
        self.create()
        cases = self.evaluation_suite([self.case([{"op": "file_exists", "path": "missing.txt"}])])
        self.run_cli("evaluate", self.skill, "--cases", cases, code=4)
        cases = self.evaluation_suite([self.case([{"op": "text_contains", "path": "missing.txt", "value": "x"}])])
        response = self.run_cli("evaluate", self.skill, "--cases", cases, code=5)
        self.assertEqual(response["result"]["cases"][0]["status"], "not_run")
        cases = self.evaluation_suite([{"id": "semantic", "scenario": "review", "input": "brief", "requires_ai": True, "assertions": [], "rubric": "Tiene evidencia"}])
        response = self.run_cli("evaluate", self.skill, "--cases", cases, code=5)
        self.assertEqual(response["result"]["cases"][0]["status"], "blocked")

    def test_entire_suite_checked_before_execution(self):
        self.create()
        for assertion in ({"op": "execute", "path": "script.py"}, {"op": "file_exists", "path": "../outside"}):
            cases = self.evaluation_suite([self.case([assertion])])
            response = self.run_cli("evaluate", self.skill, "--cases", cases, code=2)
            self.assertIsNone(response["result"])

    def test_validation_precedes_evaluation_suite(self):
        self.create()
        (self.skill / "SKILL.md").unlink()
        self.run_cli("evaluate", self.skill, "--cases", self.root / "missing.json", code=3)

    def test_symlink_rejected(self):
        self.create()
        link = self.skill / "linked.txt"
        target = self.root / "outside.txt"
        target.write_text("outside", encoding="utf-8")
        try:
            link.symlink_to(target)
        except OSError as exc:
            self.skipTest(f"El sistema requiere privilegio para crear enlaces: {exc}")
        self.run_cli("validate", self.skill, code=3)

    def test_init_and_agent_listing(self):
        workspace = self.root / "workspace"
        self.run_cli("init", workspace)
        self.assertTrue((workspace / "specifications").is_dir())
        self.create()
        for agent, directory in (("codex", ".agents/skills"), ("claude", ".claude/skills"), ("cursor", ".cursor/skills"), ("opencode", ".opencode/skills")):
            self.run_cli("import", self.skill, "--out", workspace / directory)
            response = self.run_cli("list", "--agent", agent, "--scope", "project", "--project-root", workspace)
            self.assertEqual(response["result"]["skills"][0]["name"], "code-review")

    def test_json_argument_errors(self):
        self.run_cli("create", code=2)
        self.run_cli("unknown", code=2)


if __name__ == "__main__":
    unittest.main()

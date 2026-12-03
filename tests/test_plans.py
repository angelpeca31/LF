import json
import os
import random
import stat
import subprocess
import sys
from pathlib import Path
from unittest.mock import patch

from test_cli import CliFixture, PROJECT
from skill_creator.core import InputError, ValidationError, create, export_skill, import_skill, read_json, validate
from skill_creator.evaluation import evaluate
from skill_creator.plans import (
    agent_root, apply_patch_to_files, apply_refinement, deployment_plan,
    destination_lock, identified_plan, install, refinement_plan, snapshot, unified_patch,
)


class PlanTests(CliFixture):
    def plan_file(self, data):
        path = self.root / "plan.json"
        path.write_text(json.dumps(data), encoding="utf-8")
        return path

    def install_args(self, agent="codex"):
        return ["install", self.skill, "--agent", agent, "--scope", "project", "--project-root", self.root / "project"]

    def test_install_plan_apply_and_idempotent_retry_for_all_agents(self):
        self.create()
        for agent in ("codex", "claude", "cursor", "opencode"):
            plan = self.root / f"{agent}.json"
            response = self.run_cli(*self.install_args(agent), "--out", plan)
            destination = Path(response["result"]["destination"])
            self.assertFalse(destination.exists())
            self.assertEqual(json.loads(plan.read_text(encoding="utf-8")), response["result"])
            result = self.run_cli(*self.install_args(agent), "--apply-plan", plan)
            self.assertTrue(result["result"]["changed"])
            self.assertEqual(snapshot(destination), snapshot(self.skill))
            result = self.run_cli(*self.install_args(agent), "--apply-plan", plan)
            self.assertFalse(result["result"]["changed"])
            same_location = deployment_plan(destination, agent, "project", self.root / "project")
            self.assertFalse(install(destination, agent, "project", same_location, self.root / "project")["changed"])

    def test_install_conflicts_preserve_destination(self):
        self.create()
        destination = agent_root("codex", "project", self.root / "project") / self.skill.name
        destination.parent.mkdir(parents=True)
        destination.write_bytes(b"existing file")
        plan = self.run_cli(*self.install_args())["result"]
        self.assertEqual(plan["conflicts"], [str(destination)])
        self.run_cli(*self.install_args(), "--apply-plan", self.plan_file(plan), code=1)
        self.assertEqual(destination.read_bytes(), b"existing file")
        destination.unlink()
        destination.mkdir()
        (destination / "private.txt").write_bytes(b"keep")
        plan = self.run_cli(*self.install_args())["result"]
        self.run_cli(*self.install_args(), "--apply-plan", self.plan_file(plan), code=1)
        self.assertEqual((destination / "private.txt").read_bytes(), b"keep")

    def test_install_rejects_stale_or_altered_plans(self):
        self.create()
        plan = self.run_cli(*self.install_args())["result"]
        original = (self.skill / "SKILL.md").read_bytes()
        (self.skill / "SKILL.md").write_bytes(original + b"\nChanged\n")
        self.run_cli(*self.install_args(), "--apply-plan", self.plan_file(plan), code=1)
        (self.skill / "SKILL.md").write_bytes(original)
        plan["destination"] = str(self.root / "unapproved")
        self.run_cli(*self.install_args(), "--apply-plan", self.plan_file(plan), code=2)
        self.assertFalse((self.root / "unapproved").exists())

    def test_install_plan_is_bound_to_agent_and_scope(self):
        self.create()
        plan = self.run_cli(*self.install_args())["result"]
        self.run_cli(*self.install_args("cursor"), "--apply-plan", self.plan_file(plan), code=1)

    def test_user_roots_are_resolved_without_writing_to_real_home(self):
        user = self.root / "fake-home"
        expected = {"codex": ".agents/skills", "claude": ".claude/skills", "cursor": ".cursor/skills", "opencode": ".config/opencode/skills"}
        for agent, suffix in expected.items():
            self.assertEqual(agent_root(agent, "user", user_root=user), user / suffix)

    def test_install_rejects_link_added_after_planning(self):
        self.create()
        plan = deployment_plan(self.skill, "codex", "project", self.root / "project")
        destination = Path(plan["destination"])
        destination.parent.mkdir(parents=True)
        outside = self.root / "outside"
        outside.mkdir()
        try:
            destination.symlink_to(outside, target_is_directory=True)
        except OSError as exc:
            self.skipTest(str(exc))
        with self.assertRaises(OSError):
            install(self.skill, "codex", "project", plan, self.root / "project")
        self.assertEqual(list(outside.iterdir()), [])

    def test_competing_installs_never_mix_content(self):
        self.create()
        plan = self.plan_file(deployment_plan(self.skill, "codex", "project", self.root / "project"))
        command = [sys.executable, "-m", "skill_creator", *map(str, self.install_args()), "--apply-plan", str(plan), "--json"]
        environment = {**os.environ, "PYTHONIOENCODING": "utf-8"}
        processes = [subprocess.Popen(command, cwd=PROJECT, stdout=subprocess.PIPE, stderr=subprocess.PIPE, env=environment) for _ in range(2)]
        for process in processes:
            self.addCleanup(lambda p=process: p.kill() if p.poll() is None else None)
        codes = []
        for process in processes:
            stdout, stderr = process.communicate(timeout=20)
            self.assertEqual(stderr, b"")
            json.loads(stdout)
            codes.append(process.returncode)
        self.assertIn(0, codes)
        self.assertTrue(set(codes) <= {0, 1})
        destination = agent_root("codex", "project", self.root / "project") / self.skill.name
        self.assertEqual(snapshot(destination), snapshot(self.skill))
        self.assertFalse(list(destination.parent.glob("*.lock")))

    def test_refinement_plan_review_apply_and_staleness(self):
        self.create()
        document = self.skill / "SKILL.md"
        document.write_bytes(document.read_bytes().replace(b"\n", b"\r\n").rstrip(b"\r\n"))
        references = self.skill / "references"
        references.mkdir()
        (references / "guide.md").write_bytes(b"Guide without newline")
        before = snapshot(self.skill)
        plan = self.root / "refine.json"
        result = self.run_cli("refine", self.skill, "--out", plan)
        self.assertIn("--- a/SKILL.md", result["result"]["patch"])
        self.assertEqual(snapshot(self.skill), before)
        self.run_cli("refine", self.skill, "--apply-plan", plan)
        self.assertNotIn(b"\r\n", document.read_bytes())
        self.assertTrue(document.read_bytes().endswith(b"\n"))
        self.assertEqual((references / "guide.md").read_bytes(), b"Guide without newline\n")
        self.run_cli("refine", self.skill, "--apply-plan", plan, code=1)
        self.assertEqual(self.run_cli("refine", self.skill)["result"]["patch"], "")

    def test_noop_refinement_does_not_rewrite(self):
        self.create()
        before = (self.skill / "SKILL.md").stat().st_mtime_ns
        plan = refinement_plan(self.skill)
        result = apply_refinement(self.skill, plan)
        self.assertFalse(result["changed"])
        self.assertEqual((self.skill / "SKILL.md").stat().st_mtime_ns, before)

    def test_patch_parser_rejects_traversal_missing_hunks_and_mismatch(self):
        files = {"a.md": b"old\n"}
        for patch_text in (
            "--- a/../escape\n+++ b/../escape\n@@ -1 +1 @@\n-old\n+new\n",
            "--- a/a.md\n+++ b/a.md\n",
            "--- a/a.md\n+++ b/a.md\n@@ -1 +1 @@\n-incorrect\n+new\n",
            "--- a/a.md\n+++ b/a.md\n@@ -1 +5 @@\n-old\n+new\n",
        ):
            with self.subTest(patch=patch_text), self.assertRaises(InputError):
                apply_patch_to_files(files, patch_text)

    def test_invalid_refinement_keeps_original_tree(self):
        self.create()
        before = snapshot(self.skill)
        plan = refinement_plan(self.skill)
        plan.pop("id")
        old = before["SKILL.md"].decode("utf-8")
        plan["patch"] = unified_patch("SKILL.md", old, "No frontmatter\n")
        with self.assertRaises(ValidationError):
            apply_refinement(self.skill, identified_plan(plan))
        self.assertEqual(snapshot(self.skill), before)

    def test_refinement_restores_original_on_publication_error(self):
        self.create()
        document = self.skill / "SKILL.md"
        document.write_bytes(document.read_bytes().rstrip(b"\n"))
        before = snapshot(self.skill)
        plan = refinement_plan(self.skill)
        original_rename = Path.rename

        def fail_publish(path, target):
            if path.name == self.skill.name and path.parent != self.skill.parent:
                raise OSError("Injected publication failure")
            return original_rename(path, target)

        with patch.object(Path, "rename", fail_publish), self.assertRaisesRegex(OSError, "Injected"):
            apply_refinement(self.skill, plan)
        self.assertEqual(snapshot(self.skill), before)
        self.assertFalse(list(self.skill.parent.glob(".skill-creator-*")))

    def test_refinement_preserves_backup_if_restoration_fails(self):
        self.create()
        document = self.skill / "SKILL.md"
        document.write_bytes(document.read_bytes().rstrip(b"\n"))
        before = snapshot(self.skill)
        plan = refinement_plan(self.skill)
        original_rename = Path.rename

        def fail_publish_and_restore(path, target):
            if path.parent != self.skill.parent:
                raise OSError("Injected failure")
            return original_rename(path, target)

        with patch.object(Path, "rename", fail_publish_and_restore), self.assertRaisesRegex(OSError, "conservada"):
            apply_refinement(self.skill, plan)
        backups = list(self.skill.parent.glob(".skill-creator-*/.original-backup"))
        self.assertEqual(len(backups), 1)
        self.assertEqual(snapshot(backups[0]), before)

    def test_refinement_lock_and_plan_inside_skill(self):
        self.create()
        with destination_lock(self.skill), self.assertRaises(FileExistsError):
            apply_refinement(self.skill, refinement_plan(self.skill))
        self.run_cli("refine", self.skill, "--out", self.skill / "plan.json", code=2)
        self.assertFalse((self.skill / "plan.json").exists())

    def test_refinement_preserves_readonly_resource_permissions(self):
        self.create()
        resource = self.skill / "readonly.md"
        resource.write_bytes(b"read-only resource")
        resource.chmod(stat.S_IREAD)
        original_mode = stat.S_IMODE(resource.stat().st_mode)
        self.assertTrue(apply_refinement(self.skill, refinement_plan(self.skill))["changed"])
        self.assertEqual(resource.read_bytes(), b"read-only resource\n")
        self.assertEqual(stat.S_IMODE(resource.stat().st_mode), original_mode)
        self.assertFalse(list(self.skill.parent.glob(".skill-creator-*")))

    def test_exact_diff_roundtrip_for_unicode_and_multiple_hunks(self):
        generator = random.Random(721)
        fragments = ["a", "ñ", "漢", "\u2028", "\u2029", "\x0b", "\r", "\n", "\r\n"]
        pairs = [("", "\n"), ("a\u2028b", "a\u2028b\n"), ("a\x0bb", "a\x0bb\n")]
        for _ in range(100):
            old = "".join(generator.choices(fragments, k=30))
            new = old.replace("\r\n", "\n") + "\n"
            pairs.append((old, new))
        original = "".join(f"line {index}\n" for index in range(40))
        pairs.append((original, original.replace("line 2\n", "edited\n").replace("line 35\n", "new\nextra\n")))
        for old, new in pairs:
            with self.subTest(old=repr(old)):
                files = {"text.md": old.encode("utf-8")}
                self.assertEqual(apply_patch_to_files(files, unified_patch("text.md", old, new))["text.md"], new.encode("utf-8"))

    def test_install_user_scope_for_every_agent(self):
        self.create()
        home = self.root / "isolated-home"
        for agent in ("codex", "claude", "cursor", "opencode"):
            plan = deployment_plan(self.skill, agent, "user", user_root=home)
            result = install(self.skill, agent, "user", plan, user_root=home)
            self.assertEqual(snapshot(Path(result["path"])), snapshot(self.skill))

    def test_install_rejects_removed_destination_from_old_plan(self):
        self.create()
        project = self.root / "project"
        destination = agent_root("codex", "project", project) / self.skill.name
        destination.mkdir(parents=True)
        plan = deployment_plan(self.skill, "codex", "project", project)
        destination.rmdir()
        with self.assertRaisesRegex(OSError, "obsoleto"):
            install(self.skill, "codex", "project", plan, project)
        self.assertFalse(destination.exists())

    def test_local_workflow_without_network_or_api_keys(self):
        with patch("socket.socket", side_effect=AssertionError("Network is forbidden")), patch("socket.create_connection", side_effect=AssertionError("Network is forbidden")), patch.dict(os.environ, {"OPENAI_API_KEY": "", "ANTHROPIC_API_KEY": ""}):
            create("code-review", self.spec_path, self.root / "skills")
            self.assertEqual(validate(self.skill)["status"], "passed")
            cases = read_json(PROJECT / "examples/code-review.cases.json")
            self.assertEqual(evaluate(self.skill, cases)[1], 0)
            import_skill(self.skill, self.root / "copy")
            export_skill(self.skill, self.root / "offline.zip")
            plan = deployment_plan(self.skill, "codex", "project", self.root / "project")
            install(self.skill, "codex", "project", plan, self.root / "project")
            apply_refinement(self.skill, refinement_plan(self.skill))

    def test_unreadable_subtree_aborts_validation_and_copy_operations(self):
        self.create()
        references = self.skill / "references"
        references.mkdir()
        resource = references / "required.md"
        resource.write_bytes(b"required reference")
        plan = deployment_plan(self.skill, "codex", "project", self.root / "project")
        original_scandir = os.scandir

        def denied_scandir(path):
            if Path(path) == references:
                raise PermissionError("Injected unreadable references")
            return original_scandir(path)

        with patch("os.scandir", denied_scandir):
            operations = [
                lambda: validate(self.skill),
                lambda: import_skill(self.skill, self.root / "copied"),
                lambda: export_skill(self.skill, self.root / "incomplete.zip"),
                lambda: install(self.skill, "codex", "project", plan, self.root / "project"),
                lambda: refinement_plan(self.skill),
            ]
            for operation in operations:
                with self.assertRaisesRegex(PermissionError, "Injected"):
                    operation()
        self.assertFalse((self.root / "copied/code-review").exists())
        self.assertFalse((self.root / "incomplete.zip").exists())
        self.assertFalse(Path(plan["destination"]).exists())
        self.assertEqual(resource.read_bytes(), b"required reference")

    def test_read_failure_during_staging_preserves_original_tree(self):
        self.create()
        document = self.skill / "SKILL.md"
        document.write_bytes(document.read_bytes().rstrip(b"\n"))
        plan = refinement_plan(self.skill)
        before = snapshot(self.skill)
        with patch("skill_creator.plans.tree_entries", side_effect=PermissionError("Injected staging read failure")):
            with self.assertRaisesRegex(PermissionError, "Injected"):
                apply_refinement(self.skill, plan)
        self.assertEqual(snapshot(self.skill), before)
        self.assertFalse(list(self.skill.parent.glob(".skill-creator-*")))

    def test_refinement_preserves_nested_empty_directories(self):
        self.create()
        empty = self.skill / "references/cache/nested"
        empty.mkdir(parents=True)
        document = self.skill / "SKILL.md"
        document.write_bytes(document.read_bytes().rstrip(b"\n"))
        directories = {path.relative_to(self.skill) for path in self.skill.rglob("*") if path.is_dir()}
        apply_refinement(self.skill, refinement_plan(self.skill))
        self.assertTrue(empty.is_dir())
        self.assertEqual(list(empty.iterdir()), [])
        self.assertEqual({path.relative_to(self.skill) for path in self.skill.rglob("*") if path.is_dir()}, directories)
        self.assertTrue(document.read_bytes().endswith(b"\n"))

    def test_deployment_plan_rejects_final_symlink_before_reading(self):
        self.create()
        destination = agent_root("codex", "project", self.root / "project") / self.skill.name
        destination.parent.mkdir(parents=True)
        outside = self.root / "outside.txt"
        outside.write_bytes(b"outside content")
        try:
            destination.symlink_to(outside)
        except OSError as exc:
            self.skipTest(str(exc))
        with patch.object(Path, "read_bytes", side_effect=AssertionError("No file should be read")):
            with self.assertRaisesRegex(InputError, "Enlace"):
                deployment_plan(self.skill, "codex", "project", self.root / "project")
        self.assertEqual(outside.read_bytes(), b"outside content")

    def test_install_preserves_empty_directories_and_detects_directory_conflicts(self):
        self.create()
        (self.skill / "assets/cache/nested").mkdir(parents=True)
        project = self.root / "project"
        plan = deployment_plan(self.skill, "codex", "project", project)
        result = install(self.skill, "codex", "project", plan, project)
        destination = Path(result["path"])
        self.assertTrue((destination / "assets/cache/nested").is_dir())
        self.assertFalse(install(self.skill, "codex", "project", plan, project)["changed"])
        (destination / "assets/cache/nested").rmdir()
        new_plan = deployment_plan(self.skill, "codex", "project", project)
        self.assertEqual(new_plan["conflicts"], [str(destination)])
        with self.assertRaises(FileExistsError):
            install(self.skill, "codex", "project", new_plan, project)
        self.assertFalse((destination / "assets/cache/nested").exists())

    def test_install_rejects_directory_changes_after_planning(self):
        self.create()
        project = self.root / "project"
        plan = deployment_plan(self.skill, "codex", "project", project)
        (self.skill / "new-empty-directory").mkdir()
        with self.assertRaisesRegex(OSError, "directorios"):
            install(self.skill, "codex", "project", plan, project)
        self.assertFalse(Path(plan["destination"]).exists())

    def test_install_accepts_legacy_plan_without_directory_manifest(self):
        self.create()
        (self.skill / "empty").mkdir()
        project = self.root / "project"
        legacy = deployment_plan(self.skill, "codex", "project", project)
        del legacy["id"]
        del legacy["source_directories"]
        legacy = identified_plan(legacy)
        result = install(self.skill, "codex", "project", legacy, project)
        self.assertTrue((Path(result["path"]) / "empty").is_dir())

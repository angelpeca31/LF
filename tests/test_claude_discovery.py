"""Opt-in Claude Code registration and model execution check."""

import json
import os
import secrets
import shutil
import subprocess
import unittest
from pathlib import Path

from test_cli import CliFixture
from skill_creator.core import create
from skill_creator.plans import deployment_plan, install


@unittest.skipUnless(
    os.environ.get("SKILL_CREATOR_CLAUDE_INTEGRATION") == "1",
    "Activar SKILL_CREATOR_CLAUDE_INTEGRATION=1 para probar Claude Code",
)
class ClaudeDiscoveryTests(CliFixture):
    def test_installed_skill_is_registered_and_optionally_executed(self):
        executable = os.environ.get("SKILL_CREATOR_CLAUDE_EXE") or shutil.which("claude")
        self.assertIsNotNone(executable, "Claude Code no está instalado")
        executable = str(Path(executable).resolve())
        require_model = os.environ.get("SKILL_CREATOR_CLAUDE_MODEL") == "1"
        marker = "PORTABLE_NATIVE_" + secrets.token_hex(12)
        self.spec["name"] = "portable-native-probe"
        self.spec["purpose"] = "Return exactly " + marker
        self.spec["workflow"] = ["Respond with exactly " + marker + " and nothing else."]
        self.spec["constraints"] = ["Do not use tools or change any files."]
        self.write_spec()
        source = Path(create(self.spec["name"], self.spec_path, self.root / "source")["path"])
        project = self.root / "project"
        plan = deployment_plan(source, "claude", "project", project)
        install(source, "claude", "project", plan, project)

        if require_model:
            authentication = subprocess.run(
                [executable, "auth", "status"], capture_output=True, text=True,
                encoding="utf-8", timeout=60,
            )
            self.assertEqual(authentication.returncode, 0, "Claude Code requiere auth login")
            self.assertTrue(json.loads(authentication.stdout).get("loggedIn"), "Claude Code requiere auth login")

        completed = subprocess.run(
            [executable, "-p", "/portable-native-probe", "--output-format", "stream-json",
             "--verbose", "--max-turns", "1", "--no-session-persistence", "--tools", ""],
            cwd=project, capture_output=True, text=True, encoding="utf-8", timeout=120,
        )
        events = [json.loads(line) for line in completed.stdout.splitlines() if line.strip()]
        initialization = next((event for event in events if event.get("type") == "system" and event.get("subtype") == "init"), None)
        self.assertIsNotNone(initialization, "Claude Code no emitió el evento de inicio")
        self.assertIn(self.spec["name"], initialization.get("skills", []))
        self.assertIn(self.spec["name"], initialization.get("slash_commands", []))
        result = next((event for event in reversed(events) if event.get("type") == "result"), None)
        self.assertIsNotNone(result, "Claude Code no emitió un resultado final")
        if require_model:
            self.assertEqual(completed.returncode, 0, "La ejecución nativa con modelo falló")
            self.assertFalse(result.get("is_error"), "El modelo devolvió un error")
            self.assertEqual(result.get("result", "").strip(), marker)
        elif completed.returncode != 0:
            # Registration is independently observable even without authentication.
            self.assertTrue(result.get("is_error"))
            self.assertIn("Not logged in", result.get("result", ""))

"""Optional native discovery check using the installed Codex app-server."""

import json
import os
import queue
import secrets
import shutil
import subprocess
import tempfile
import threading
import time
import unittest
from pathlib import Path

from test_cli import CliFixture
from skill_creator import __version__
from skill_creator.core import create
from skill_creator.plans import deployment_plan, install


@unittest.skipUnless(os.environ.get("SKILL_CREATOR_CODEX_INTEGRATION") == "1", "Activar SKILL_CREATOR_CODEX_INTEGRATION=1 para probar Codex instalado")
class CodexDiscoveryTests(CliFixture):
    @unittest.skipUnless(os.environ.get("SKILL_CREATOR_CODEX_MODEL") == "1", "Activar SKILL_CREATOR_CODEX_MODEL=1 para usar el modelo")
    def test_model_follows_installed_skill(self):
        executable = shutil.which("codex")
        self.assertIsNotNone(executable, "Codex CLI no está instalado")
        marker = "PORTABLE_NATIVE_" + secrets.token_hex(12)
        self.spec = {
            "schema_version": 1, "name": "portable-native-probe",
            "description": "Synthetic integration test. Use when asked for portable-native-probe.",
            "purpose": "Return exactly " + marker,
            "inputs": ["Synthetic test invocation"], "outputs": ["One synthetic marker"],
            "workflow": ["Respond with exactly " + marker + " and nothing else."],
            "constraints": ["Do not change files or use external services."],
            "examples": [], "resources": [],
        }
        self.write_spec()
        source = Path(create(self.spec["name"], self.spec_path, self.root / "source")["path"])
        project = self.root / "project"
        plan = deployment_plan(source, "codex", "project", project)
        install(source, "codex", "project", plan, project)
        answer = self.root / "answer.txt"
        completed = subprocess.run(
            [executable, "exec", "--ignore-user-config", "--ephemeral", "--skip-git-repo-check",
             "--sandbox", "read-only", "--json", "--output-last-message", str(answer),
             "Use $portable-native-probe and follow its instructions. Read only that Skill; do not change files."],
            cwd=project, capture_output=True, text=True, encoding="utf-8", timeout=120,
        )
        self.assertEqual(completed.returncode, 0, "La ejecución nativa de Codex falló")
        self.assertTrue(answer.is_file(), "Codex no guardó su respuesta final")
        self.assertEqual(answer.read_text(encoding="utf-8").strip(), marker)

    def test_installed_skill_is_discovered_by_codex(self):
        executable = shutil.which("codex")
        if executable is None:
            self.skipTest("Codex CLI no está instalado")
        self.create()
        project = self.root / "project"
        project.mkdir()
        plan = deployment_plan(self.skill, "codex", "project", project)
        installed = install(self.skill, "codex", "project", plan, project)
        messages = queue.Queue()
        with tempfile.TemporaryFile() as diagnostics:
            server = subprocess.Popen(
                [executable, "app-server", "--stdio"],
                stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=diagnostics,
                cwd=project, text=True, encoding="utf-8", errors="replace",
            )

            def read_output():
                for line in server.stdout:
                    messages.put(line)
                messages.put(None)

            reader = threading.Thread(target=read_output, daemon=True)
            reader.start()

            def send(message):
                server.stdin.write(json.dumps(message) + "\n")
                server.stdin.flush()

            def response(identifier):
                deadline = time.monotonic() + 25
                while time.monotonic() < deadline:
                    try:
                        line = messages.get(timeout=max(0.01, deadline - time.monotonic()))
                    except queue.Empty:
                        self.fail("Codex app-server no respondió en 25 segundos")
                    if line is None:
                        server.wait(timeout=5)
                        diagnostics.seek(0)
                        detail = diagnostics.read().decode("utf-8", errors="replace")[-2000:]
                        self.fail(f"Codex app-server terminó antes de responder (código {server.returncode}): {detail}")
                    message = json.loads(line)
                    if message.get("id") == identifier:
                        self.assertNotIn("error", message, str(message.get("error")))
                        return message["result"]
                self.fail("Tiempo agotado esperando respuesta de Codex")

            try:
                send({"id": 1, "method": "initialize", "params": {"clientInfo": {"name": "skill_creator_test", "version": __version__}}})
                response(1)
                send({"method": "initialized", "params": {}})
                send({"id": 2, "method": "skills/list", "params": {"cwds": [str(project)], "forceReload": True}})
                listing = response(2)
                matched = [skill for item in listing["data"] for skill in item["skills"] if skill["name"] == "code-review" and Path(skill["path"]) == Path(installed["path"]) / "SKILL.md"]
                self.assertEqual(len(matched), 1)
                self.assertTrue(matched[0]["enabled"])
                self.assertIn("Revisa cambios", matched[0]["description"])
            finally:
                server.terminate()
                try:
                    server.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    server.kill()
                    server.wait(timeout=5)
                reader.join(timeout=2)
                server.stdin.close()
                server.stdout.close()

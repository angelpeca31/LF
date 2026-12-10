"""Optional native discovery and body-loading test against OpenCode 2."""

import base64
import json
import os
import secrets
import shutil
import socket
import subprocess
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
import unittest
from pathlib import Path

from test_cli import CliFixture
from skill_creator.core import create
from skill_creator.plans import deployment_plan, install


@unittest.skipUnless(os.environ.get("SKILL_CREATOR_OPENCODE_INTEGRATION") == "1", "Activar SKILL_CREATOR_OPENCODE_INTEGRATION=1 para probar OpenCode instalado")
class OpenCodeDiscoveryTests(CliFixture):
    @unittest.skipUnless(os.environ.get("SKILL_CREATOR_OPENCODE_MODEL") == "1", "Activar SKILL_CREATOR_OPENCODE_MODEL=1 para usar un modelo remoto")
    def test_model_loads_skill_and_returns_body_marker(self):
        executable = os.environ.get("SKILL_CREATOR_OPENCODE_EXE") or shutil.which("opencode")
        self.assertIsNotNone(executable, "OpenCode no está instalado")
        model = os.environ.get("SKILL_CREATOR_OPENCODE_MODEL_ID")
        self.assertTrue(model, "Seleccionar un modelo disponible con SKILL_CREATOR_OPENCODE_MODEL_ID")
        marker = "PORTABLE_NATIVE_" + secrets.token_hex(12)
        # Only synthetic data is sent to the remote model.
        self.spec = {
            "schema_version": 1, "name": "portable-native-probe",
            "description": "Synthetic integration test. Use when asked for portable-native-probe.",
            "purpose": "Return exactly " + marker,
            "inputs": ["Synthetic test invocation"], "outputs": ["One synthetic marker"],
            "workflow": ["Respond with exactly " + marker + " and nothing else."],
            "constraints": ["Do not change files or run commands."],
            "examples": [], "resources": [],
        }
        self.write_spec()
        source = Path(create(self.spec["name"], self.spec_path, self.root / "source")["path"])
        project = self.root / "project"
        plan = deployment_plan(source, "opencode", "project", project)
        install(source, "opencode", "project", plan, project)
        completed = subprocess.run(
            [str(Path(executable).resolve()), "run", "--standalone", "--archived",
             "--model", model, "--format", "json",
             "Load the portable-native-probe skill and follow its instructions."],
            cwd=project, capture_output=True, text=True, encoding="utf-8", timeout=90,
        )
        self.assertEqual(completed.returncode, 0, "La ejecución de OpenCode falló")
        events = [json.loads(line) for line in completed.stdout.splitlines() if line.strip()]
        calls = [event.get("part", {}) for event in events if event.get("type") == "tool_use"]
        self.assertTrue(any(
            part.get("tool") == "skill"
            and part.get("state", {}).get("status") == "completed"
            and part.get("state", {}).get("input", {}).get("id") == self.spec["name"]
            and marker in part.get("state", {}).get("output", "")
            for part in calls
        ), "No se confirmó la carga nativa de la Skill")
        # Introductory text before loading the Skill is not its final response.
        loaded_at = max(index for index, event in enumerate(events)
                        if event.get("type") == "tool_use"
                        and event.get("part", {}).get("tool") == "skill"
                        and event.get("part", {}).get("state", {}).get("status") == "completed")
        response = "".join(event.get("part", {}).get("text", "") for event in events[loaded_at + 1:] if event.get("type") == "text")
        self.assertEqual(response.strip(), marker)

    def test_installed_skill_is_discovered_and_body_can_be_loaded(self):
        executable = os.environ.get("SKILL_CREATOR_OPENCODE_EXE") or shutil.which("opencode")
        if not executable:
            self.skipTest("OpenCode no está instalado")
        executable = str(Path(executable).resolve())
        self.spec["name"] = "portable-native-probe"
        self.spec["purpose"] = "Answer PORTABLE_NATIVE_OK when this Skill is invoked."
        self.write_spec()
        source = Path(create(self.spec["name"], self.spec_path, self.root / "source")["path"])
        project = self.root / "project"
        plan = deployment_plan(source, "opencode", "project", project)
        installed = Path(install(source, "opencode", "project", plan, project)["path"])
        with socket.socket() as reserved:
            reserved.bind(("127.0.0.1", 0))
            port = reserved.getsockname()[1]
        password = secrets.token_urlsafe(24)
        environment = {**os.environ, "OPENCODE_PASSWORD": password}
        authorization = "Basic " + base64.b64encode(("opencode:" + password).encode()).decode()
        with tempfile.TemporaryFile() as diagnostics:
            server = subprocess.Popen(
                [executable, "serve", "--hostname", "127.0.0.1", "--port", str(port)],
                cwd=project, env=environment, stdout=diagnostics, stderr=diagnostics,
            )

            def request(path):
                query = urllib.request.Request(f"http://127.0.0.1:{port}{path}")
                query.add_header("Authorization", authorization)
                with urllib.request.urlopen(query, timeout=3) as response:
                    return response.read().decode("utf-8")

            try:
                deadline = time.monotonic() + 40
                matched = None
                while time.monotonic() < deadline:
                    self.assertIsNone(server.poll(), "OpenCode terminó antes de completar el descubrimiento")
                    try:
                        listing = json.loads(request("/api/skill"))
                        matched = next((skill for skill in listing["data"] if skill.get("id") == self.spec["name"]), None)
                        if matched is not None:
                            break
                    except (urllib.error.URLError, TimeoutError):
                        pass
                    time.sleep(0.25)
                self.assertIsNotNone(matched, "OpenCode no descubrió la Skill en 40 segundos")
                self.assertEqual(Path(matched["path"]).resolve(), installed / "SKILL.md")
                self.assertEqual(matched["name"], self.spec["name"])
                identifier = urllib.parse.quote(matched["id"], safe="")
                content = request(f"/api/experimental/skill/{identifier}/file/SKILL.md")
                self.assertIn("PORTABLE_NATIVE_OK", content)
            finally:
                server.terminate()
                try:
                    server.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    server.kill()
                    server.wait(timeout=5)

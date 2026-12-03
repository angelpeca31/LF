"""Verify package metadata and entry points in an isolated interpreter."""

import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


PROJECT = Path(__file__).resolve().parents[1]


@unittest.skipUnless(os.environ.get("SKILL_CREATOR_TEST_INSTALLED") == "1", "Activar SKILL_CREATOR_TEST_INSTALLED=1 tras instalar el paquete")
class InstalledPackageTests(unittest.TestCase):
    def run_isolated(self, script):
        with tempfile.TemporaryDirectory() as temporary:
            result = subprocess.run(
                [sys.executable, "-I", "-X", "utf8", "-c", script],
                cwd=temporary, capture_output=True, text=True, encoding="utf-8", timeout=20,
            )
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertEqual(result.stderr, "")
        return result.stdout

    def test_imports_and_metadata_come_from_installed_distribution(self):
        result = self.run_isolated("""
import json
from importlib.metadata import distribution
import skill_creator
import skill_creator.archives
import skill_creator.providers
package = distribution('skill-creator-portable')
print(json.dumps({'path': skill_creator.__file__, 'module_version': skill_creator.__version__, 'distribution_version': package.version}))
""")
        data = json.loads(result)
        self.assertFalse(Path(data["path"]).resolve().is_relative_to(PROJECT / "skill_creator"))
        self.assertEqual(data["module_version"], data["distribution_version"])
        import tomllib
        metadata = tomllib.loads((PROJECT / "pyproject.toml").read_text(encoding="utf-8"))
        self.assertEqual(data["distribution_version"], metadata["project"]["version"])

    def test_registered_console_entry_point_loads_and_runs(self):
        output = self.run_isolated("""
from importlib.metadata import distribution
entry = next(item for item in distribution('skill-creator-portable').entry_points if item.group == 'console_scripts' and item.name == 'skill-creator')
assert entry.value == 'skill_creator.cli:main'
raise SystemExit(entry.load()(['list', '--agent', 'codex', '--scope', 'project', '--json']))
""")
        result = json.loads(output)
        self.assertEqual(result["command"], "list")
        self.assertEqual(result["status"], "completed")
        self.assertEqual(result["result"]["skills"], [])

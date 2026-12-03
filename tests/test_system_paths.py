import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from skill_creator.core import InputError, checked_path


class SystemPathTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.root = Path(self.temporary.name).resolve()
        self.target = self.root / "private-var"
        self.target.mkdir()
        self.alias = self.root / "var"
        try:
            self.alias.symlink_to(self.target, target_is_directory=True)
        except OSError as exc:
            self.skipTest(str(exc))
        self.aliases = {str(self.alias): str(self.target)}

    def test_trusted_system_alias_is_canonicalized(self):
        with patch("skill_creator.core.sys.platform", "darwin"), patch("skill_creator.core.MACOS_SYSTEM_ALIASES", self.aliases):
            self.assertEqual(checked_path(self.alias / "new/skill"), self.target / "new/skill")

    def test_links_inside_system_alias_still_rejected(self):
        outside = self.root / "outside"
        outside.mkdir()
        (self.target / "linked").symlink_to(outside, target_is_directory=True)
        with patch("skill_creator.core.sys.platform", "darwin"), patch("skill_creator.core.MACOS_SYSTEM_ALIASES", self.aliases):
            with self.assertRaisesRegex(InputError, "Enlace"):
                checked_path(self.alias / "linked/skill")

    def test_alias_with_unexpected_target_is_rejected(self):
        aliases = {str(self.alias): str(self.root / "unexpected")}
        with patch("skill_creator.core.sys.platform", "darwin"), patch("skill_creator.core.MACOS_SYSTEM_ALIASES", aliases):
            with self.assertRaisesRegex(InputError, "Enlace"):
                checked_path(self.alias / "skill")

    def test_system_alias_exception_is_limited_to_macos(self):
        with patch("skill_creator.core.sys.platform", "linux"), patch("skill_creator.core.MACOS_SYSTEM_ALIASES", self.aliases):
            with self.assertRaisesRegex(InputError, "Enlace"):
                checked_path(self.alias / "skill")

import stat
import struct
import warnings
import zipfile
from unittest.mock import patch

from test_cli import CliFixture
from skill_creator.core import InputError, import_skill


class ArchiveTests(CliFixture):
    def document(self):
        return b"---\nname: code-review\ndescription: Review code\n---\n\nReview the supplied code.\n"

    def package(self, entries, suffix=".skill", compression=zipfile.ZIP_DEFLATED):
        path = self.root / ("package" + suffix)
        with warnings.catch_warnings():
            warnings.simplefilter("ignore", UserWarning)
            with zipfile.ZipFile(path, "w", compression=compression) as archive:
                for name, content in entries:
                    if isinstance(name, str):
                        entry = zipfile.ZipInfo(name)
                        # Keep deliberately unsafe names verbatim on Windows.
                        entry.filename = name
                        entry.orig_filename = name
                        entry.compress_type = compression
                    else:
                        entry = name
                    archive.writestr(entry, content)
        return path

    def test_import_skill_and_zip_with_root_directory(self):
        for suffix in (".skill", ".zip"):
            archive = self.package([
                ("code-review/", b""), ("code-review/SKILL.md", self.document()),
                ("code-review/references/empty/", b""), ("code-review/assets/data.bin", b"\x00\xff\x01"),
            ], suffix=suffix)
            destination = self.root / suffix.removeprefix(".")
            self.run_cli("import", archive, "--out", destination)
            skill = destination / "code-review"
            self.assertEqual((skill / "SKILL.md").read_bytes(), self.document())
            self.assertTrue((skill / "references/empty").is_dir())
            self.assertEqual((skill / "assets/data.bin").read_bytes(), b"\x00\xff\x01")

    def test_rootless_package_uses_frontmatter_name(self):
        archive = self.package([("SKILL.md", self.document()), ("references/guide.md", b"guide")])
        self.run_cli("import", archive, "--out", self.root / "imported")
        self.assertEqual((self.root / "imported/code-review/references/guide.md").read_bytes(), b"guide")

    def test_exported_package_can_be_imported(self):
        self.create()
        archive = self.root / "export.zip"
        self.run_cli("export", self.skill, "--format", "zip", "--out", archive)
        self.run_cli("import", archive, "--out", self.root / "copied")
        self.assertEqual((self.root / "copied/code-review/SKILL.md").read_bytes(), (self.skill / "SKILL.md").read_bytes())

    def test_unsafe_names_and_ambiguous_packages_are_rejected(self):
        bad_entries = [
            [("../escape", b"outside")],
            [("/absolute", b"outside")],
            [("code-review/../../escape", b"outside")],
            [("code-review\\SKILL.md", self.document())],
            [("code-review/CON.txt", b"reserved")],
            [("other/SKILL.md", self.document()), ("code-review/SKILL.md", self.document())],
            [("code-review/SKILL.md", self.document()), ("code-review/SKILL.md", b"duplicate")],
            [("code-review/SKILL.md", self.document()), ("code-review/skill.md", b"collision")],
            [("code-review/SKILL.md", self.document()), ("code-review/refs/a", b"a"), ("code-review/REFS/b", b"b")],
            [("code-review/SKILL.md", self.document()), ("code-review/refs", b"file"), ("code-review/refs/guide.md", b"guide")],
        ]
        for entries in bad_entries:
            with self.subTest(entries=[str(name) for name, _ in entries]):
                archive = self.package(entries)
                self.run_cli("import", archive, "--out", self.root / "rejected", code=2)
                self.assertFalse((self.root / "rejected").exists())
        self.assertFalse((self.root / "escape").exists())

    def test_symlinks_and_special_entries_are_rejected(self):
        for mode in (stat.S_IFLNK, stat.S_IFIFO):
            entry = zipfile.ZipInfo("code-review/linked")
            entry.create_system = 3
            entry.external_attr = (mode | 0o777) << 16
            archive = self.package([("code-review/SKILL.md", self.document()), (entry, b"../../outside")])
            self.run_cli("import", archive, "--out", self.root / "rejected", code=2)
            self.assertFalse((self.root / "rejected").exists())

    def test_corrupted_archive_and_crc_fail_without_destination(self):
        archive = self.root / "corrupt.skill"
        archive.write_bytes(b"invalid zip")
        self.run_cli("import", archive, "--out", self.root / "rejected", code=2)
        archive = self.package([("code-review/SKILL.md", self.document())], compression=zipfile.ZIP_STORED)
        content = archive.read_bytes()
        offset = content.index(self.document())
        archive.write_bytes(content[:offset] + b"X" + content[offset + 1:])
        self.run_cli("import", archive, "--out", self.root / "rejected", code=2)
        self.assertFalse((self.root / "rejected").exists())

    def test_encrypted_entry_is_rejected(self):
        archive = self.package([("code-review/SKILL.md", self.document())])
        content = bytearray(archive.read_bytes())
        central = content.index(b"PK\x01\x02")
        struct.pack_into("<H", content, 6, struct.unpack_from("<H", content, 6)[0] | 1)
        struct.pack_into("<H", content, central + 8, struct.unpack_from("<H", content, central + 8)[0] | 1)
        archive.write_bytes(content)
        self.run_cli("import", archive, "--out", self.root / "rejected", code=2)

    def test_size_and_entry_limits_are_checked_before_extraction(self):
        archive = self.package([("code-review/SKILL.md", self.document())])
        with patch("skill_creator.archives.MAX_UNPACKED_BYTES", 1), self.assertRaises(InputError):
            import_skill(archive, self.root / "rejected")
        with patch("skill_creator.archives.MAX_ARCHIVE_ENTRIES", 0), self.assertRaises(InputError):
            import_skill(archive, self.root / "rejected")
        self.assertFalse((self.root / "rejected").exists())

    def test_archive_conflict_preserves_existing_skill(self):
        self.create()
        before = (self.skill / "SKILL.md").read_bytes()
        archive = self.package([("code-review/SKILL.md", self.document())])
        self.run_cli("import", archive, "--out", self.skill.parent, code=1)
        self.assertEqual((self.skill / "SKILL.md").read_bytes(), before)

    def test_imported_scripts_are_not_executed(self):
        marker = self.root / "executed"
        script = f"from pathlib import Path\nPath({str(marker)!r}).touch()".encode()
        archive = self.package([("code-review/SKILL.md", self.document()), ("code-review/scripts/probe.py", script)])
        self.run_cli("import", archive, "--out", self.root / "imported")
        self.assertFalse(marker.exists())
        self.assertEqual((self.root / "imported/code-review/scripts/probe.py").read_bytes(), script)

    def test_roundtrip_preserves_empty_directories_and_zip_bytes(self):
        original = self.package([
            ("code-review/SKILL.md", self.document()),
            ("code-review/assets/cache/nested/", b""),
            ("code-review/references/guide.md", b"guide"),
            ("code-review/assets/data.bin", b"\x00\xff"),
        ])
        self.run_cli("import", original, "--out", self.root / "first")
        source = self.root / "first/code-review"
        first, second = self.root / "first.zip", self.root / "second.zip"
        self.run_cli("export", source, "--format", "zip", "--out", first)
        self.run_cli("export", source, "--format", "zip", "--out", second)
        self.assertEqual(first.read_bytes(), second.read_bytes())
        with zipfile.ZipFile(first) as archive:
            directory = archive.getinfo("code-review/assets/cache/nested/")
            self.assertTrue(directory.is_dir())
            self.assertEqual(stat.S_IFMT(directory.external_attr >> 16), stat.S_IFDIR)
        self.run_cli("import", first, "--out", self.root / "second")
        restored = self.root / "second/code-review"
        self.assertTrue((restored / "assets/cache/nested").is_dir())
        for relative in ("SKILL.md", "references/guide.md", "assets/data.bin"):
            self.assertEqual((source / relative).read_bytes(), (restored / relative).read_bytes())

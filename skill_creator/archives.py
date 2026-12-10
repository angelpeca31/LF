"""Import ZIP-based Skill packages through a validated temporary directory."""

import shutil
import stat
import tempfile
import unicodedata
import zipfile
import zlib
from pathlib import Path

from .core import InputError, frontmatter, import_skill, relative_path, skill_name


MAX_ARCHIVE_ENTRIES = 10_000
MAX_UNPACKED_BYTES = 256 * 1024 * 1024


def archive_members(archive):
    entries = archive.infolist()
    if not entries or len(entries) > MAX_ARCHIVE_ENTRIES:
        raise InputError("El paquete debe contener de 1 a 10000 entradas")
    if sum(entry.file_size for entry in entries) > MAX_UNPACKED_BYTES:
        raise InputError("El paquete supera 256 MiB de contenido descomprimido")
    members = {}
    normalized = set()
    paths = {}
    for entry in entries:
        if entry.orig_filename != entry.filename:
            raise InputError("Nombre de archivo ZIP truncado o inválido")
        name = entry.filename.removesuffix("/") if entry.is_dir() else entry.filename
        relative_path(name)
        key = unicodedata.normalize("NFC", name).casefold()
        if key in normalized:
            raise InputError(f"Entrada duplicada o colisión de rutas: {name}")
        normalized.add(key)
        parts = name.split("/")
        for length in range(1, len(parts) + 1):
            part_name = "/".join(parts[:length])
            part_key = unicodedata.normalize("NFC", part_name).casefold()
            kind = "directory" if length < len(parts) or entry.is_dir() else "file"
            identity = (part_name, kind)
            if part_key in paths and paths[part_key] != identity:
                raise InputError(f"Colisión de rutas: {part_name}")
            paths[part_key] = identity
        mode = stat.S_IFMT(entry.external_attr >> 16)
        expected_mode = stat.S_IFDIR if entry.is_dir() else stat.S_IFREG
        if mode not in (0, expected_mode):
            raise InputError(f"Entrada especial o enlace no permitido: {name}")
        if entry.flag_bits & 1:
            raise InputError("Los paquetes cifrados no son compatibles")
        if entry.compress_type not in (zipfile.ZIP_STORED, zipfile.ZIP_DEFLATED):
            raise InputError("El paquete requiere compresión ZIP almacenada o Deflate")
        members[name] = entry
    return members


def import_archive(source, out):
    try:
        with zipfile.ZipFile(source) as archive:
            members = archive_members(archive)
            if "SKILL.md" in members and not members["SKILL.md"].is_dir():
                # A rootless package takes its directory name from its frontmatter.
                metadata = frontmatter(archive.read(members["SKILL.md"]).decode("utf-8-sig"))
                name = metadata["name"]
                prefix = ""
            else:
                roots = {name.split("/")[0] for name in members}
                if len(roots) != 1:
                    raise InputError("El paquete debe contener una única Skill")
                name = roots.pop()
                skill_name(name)
                prefix = name + "/"
                document = members.get(prefix + "SKILL.md")
                if document is None or document.is_dir():
                    raise InputError("El paquete debe contener SKILL.md en la raíz de la Skill")
            with tempfile.TemporaryDirectory(prefix="skill-creator-import-") as temporary:
                root = Path(temporary) / name
                root.mkdir()
                for member, entry in members.items():
                    if prefix and member == name:
                        if not entry.is_dir():
                            raise InputError("La raíz de la Skill debe ser un directorio")
                        continue
                    relative = member[len(prefix):]
                    target = root / relative_path(relative)
                    if entry.is_dir():
                        target.mkdir(parents=True, exist_ok=True)
                    else:
                        target.parent.mkdir(parents=True, exist_ok=True)
                        with archive.open(entry) as content, target.open("xb") as output:
                            shutil.copyfileobj(content, output, length=1024 * 1024)
                return import_skill(root, out)
    except (zipfile.BadZipFile, NotImplementedError, RuntimeError, EOFError, UnicodeError, zlib.error) as exc:
        raise InputError(f"Paquete ZIP inválido o no compatible: {type(exc).__name__}") from exc

"""Validated data, safe local file operations and deterministic Skill generation."""

from __future__ import annotations

import hashlib
import json
import os
import re
import sys
import tempfile
import unicodedata
import zipfile
from contextlib import contextmanager
from pathlib import Path

import yaml


MACOS_SYSTEM_ALIASES = {
    "/var": "/private/var",
    "/tmp": "/private/tmp",
    "/etc": "/private/etc",
}


class InputError(ValueError):
    """A document does not satisfy its contract."""


class ValidationError(ValueError):
    def __init__(self, report):
        super().__init__("La Skill tiene errores de validación")
        self.report = report


def unique_pairs(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise InputError(f"Clave duplicada: {key}")
        result[key] = value
    return result


def read_json(path):
    try:
        return json.loads(
            Path(path).read_text(encoding="utf-8-sig"),
            object_pairs_hook=unique_pairs,
            parse_constant=lambda value: reject_constant(value),
        )
    except (UnicodeError, json.JSONDecodeError) as exc:
        raise InputError(f"JSON inválido en {path}: {exc}") from exc


def reject_constant(value):
    raise InputError(f"Constante JSON inválida: {value}")


def object_fields(value, required, optional=()):
    if not isinstance(value, dict):
        raise InputError("Se esperaba un objeto")
    missing = set(required) - value.keys()
    unknown = value.keys() - set(required) - set(optional)
    if missing or unknown:
        raise InputError(f"Campos faltantes {sorted(missing)}; desconocidos {sorted(unknown)}")


def versioned(value, required, optional=()):
    object_fields(value, {"schema_version", *required}, optional)
    if type(value["schema_version"]) is not int or value["schema_version"] != 1:
        raise InputError("schema_version debe ser 1")


def string(value, field, nonempty=False):
    if not isinstance(value, str) or (nonempty and not value.strip()):
        raise InputError(f"{field} debe ser una cadena" + (" no vacía" if nonempty else ""))


def skill_name(value):
    if not isinstance(value, str) or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", value) or len(value) > 64:
        raise InputError("name debe tener 1–64 caracteres, minúsculas, dígitos y guiones interiores simples")


def relative_path(value):
    string(value, "path", True)
    if "\\" in value or ":" in value or value.startswith("/"):
        raise InputError(f"Ruta relativa inválida: {value}")
    for part in value.split("/"):
        stem = part.split(".")[0].upper()
        if (part in ("", ".", "..") or part.endswith((" ", "."))
                or any(ord(char) < 32 or char in '<>"|?*' for char in part)
                or stem in {"CON", "PRN", "AUX", "NUL", "CONIN$", "CONOUT$"}
                or re.fullmatch(r"(?:COM|LPT)[1-9¹²³]", stem)):
            raise InputError(f"Segmento de ruta inválido: {value}")
    return Path(*value.split("/"))


def checked_path(path):
    """Reject symlinks and Windows junctions on every existing component."""
    path = Path(os.path.abspath(path))
    if sys.platform == "darwin":
        for alias_name, target_name in MACOS_SYSTEM_ALIASES.items():
            alias, target = Path(alias_name), Path(target_name)
            if path.is_relative_to(alias) and alias.is_symlink() and alias.resolve() == target:
                path = target / path.relative_to(alias)
                break
    for component in [*reversed(path.parents), path]:
        if component.is_symlink() or component.is_junction():
            raise InputError(f"Enlace no permitido: {component}")
    return path


def tree_entries(root):
    root = checked_path(root)
    if not root.is_dir():
        raise InputError(f"Directorio inexistente: {root}")
    result = []
    seen = set()
    def raise_walk_error(error):
        raise error

    for directory, dirs, files in os.walk(root, followlinks=False, onerror=raise_walk_error):
        for name in sorted(dirs + files):
            path = checked_path(Path(directory) / name)
            relative = path.relative_to(root).as_posix()
            relative_path(relative)
            key = unicodedata.normalize("NFC", relative).casefold()
            if key in seen:
                raise InputError(f"Colisión de rutas: {relative}")
            seen.add(key)
            if not path.is_dir() and not path.is_file():
                raise InputError(f"Archivo irregular: {relative}")
            result.append((relative, path))
    return sorted(result)


def tree_files(root):
    return [(relative, path) for relative, path in tree_entries(root) if path.is_file()]


class FrontmatterLoader(yaml.SafeLoader):
    def compose_node(self, parent, index):
        if self.check_event(yaml.AliasEvent):
            raise InputError("Alias YAML no permitido")
        return super().compose_node(parent, index)

    def construct_mapping(self, node, deep=False):
        pairs = []
        for key, value in node.value:
            if key.tag != "tag:yaml.org,2002:str":
                raise InputError("Las claves YAML deben ser cadenas")
            pairs.append((self.construct_object(key, deep=deep), self.construct_object(value, deep=deep)))
        return unique_pairs(pairs)


def frontmatter(text):
    lines = text.splitlines()
    if not lines or lines[0] != "---":
        raise InputError("Falta el delimitador inicial del frontmatter")
    try:
        end = lines.index("---", 1)
    except ValueError as exc:
        raise InputError("Falta el delimitador final del frontmatter") from exc
    try:
        metadata = yaml.load("\n".join(lines[1:end]), Loader=FrontmatterLoader)
    except (yaml.YAMLError, RecursionError) as exc:
        raise InputError("Frontmatter YAML inválido") from exc
    if not isinstance(metadata, dict):
        raise InputError("El frontmatter debe ser un objeto")
    skill_name(metadata.get("name"))
    description = metadata.get("description")
    string(description, "description", True)
    if len(description) > 1024:
        raise InputError("description supera 1024 caracteres")
    for field in ("license", "compatibility", "allowed-tools"):
        if field in metadata:
            string(metadata[field], field, True)
    if len(metadata.get("compatibility", "")) > 500:
        raise InputError("compatibility supera 500 caracteres")
    if "metadata" in metadata:
        data = metadata["metadata"]
        if not isinstance(data, dict) or any(not isinstance(k, str) or not isinstance(v, str) for k, v in data.items()):
            raise InputError("metadata debe contener claves y valores de texto")
    return metadata


def validate(root):
    issues = []
    files = []
    try:
        root = checked_path(root)
        files = tree_files(root)
        document = root / "SKILL.md"
        if not document.is_file():
            raise InputError("Falta SKILL.md")
        metadata = frontmatter(document.read_text(encoding="utf-8-sig"))
        if metadata["name"] != root.name:
            raise InputError("name debe coincidir con el directorio de la Skill")
        known = {"name", "description", "license", "compatibility", "metadata", "allowed-tools"}
        for field in sorted(metadata.keys() - known):
            issues.append({"code": "metadata.extension", "severity": "warning", "message": f"Extensión: {field}", "path": "SKILL.md"})
    except (InputError, UnicodeError) as exc:
        issues.append({"code": "skill.invalid", "severity": "error", "message": str(exc), "path": "SKILL.md"})
    status = "passed"
    if issues:
        status = "failed" if any(item["severity"] == "error" for item in issues) else "warning"
    return {"schema_version": 1, "status": status, "issues": issues, "checked_files": len(files), "rule_set_version": 1}


def require_valid(root):
    report = validate(root)
    if report["status"] == "failed":
        raise ValidationError(report)
    return report


def specification(data):
    versioned(data, {"name", "description", "purpose", "inputs", "outputs", "workflow", "constraints", "examples", "resources"})
    skill_name(data["name"])
    for field in ("description", "purpose"):
        string(data[field], field, True)
    if len(data["description"]) > 1024:
        raise InputError("description supera 1024 caracteres")
    for field in ("inputs", "outputs", "workflow", "constraints"):
        if not isinstance(data[field], list):
            raise InputError(f"{field} debe ser una lista")
        for item in data[field]:
            string(item, field)
    for field in ("examples", "resources"):
        if not isinstance(data[field], list):
            raise InputError(f"{field} debe ser una lista")
    for example in data["examples"]:
        object_fields(example, {"title", "input", "expected_behavior"})
        for key, value in example.items():
            string(value, key)
    paths = set()
    for resource in data["resources"]:
        object_fields(resource, {"path", "kind"})
        relative_path(resource["path"])
        key = unicodedata.normalize("NFC", resource["path"]).casefold()
        if key == "skill.md" or key in paths:
            raise InputError("Recurso duplicado o reservado")
        paths.add(key)
        if resource["kind"] not in ("script", "reference", "asset"):
            raise InputError("kind de recurso inválido")
    return data


def render_spec(data):
    metadata = yaml.safe_dump({key: data[key] for key in ("name", "description")}, allow_unicode=True, sort_keys=False).strip()
    sections = [f"---\n{metadata}\n---", f"# {data['name']}", data["purpose"]]
    for field, heading in (("inputs", "Entradas"), ("outputs", "Salidas"), ("workflow", "Procedimiento"), ("constraints", "Restricciones")):
        if data[field]:
            sections.append(f"## {heading}\n\n" + "\n".join(f"- {item}" for item in data[field]))
    for example in data["examples"]:
        sections.append(f"## {example['title']}\n\n{example['input']}\n\n{example['expected_behavior']}")
    if data["resources"]:
        sections.append("## Recursos\n\n" + "\n".join(f"- {item['path']}" for item in data["resources"]))
    return "\n\n".join(sections) + "\n"


@contextmanager
def destination_lock(destination):
    destination = checked_path(destination)
    destination.parent.mkdir(parents=True, exist_ok=True)
    lock = destination.parent / f".{destination.name}.skill-creator.lock"
    descriptor = os.open(lock, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
    try:
        yield
    finally:
        os.close(descriptor)
        lock.unlink()


def publish_directory(destination, populate):
    destination = checked_path(destination)
    with destination_lock(destination):
        if destination.exists():
            raise FileExistsError(f"Destino existente: {destination}")
        with tempfile.TemporaryDirectory(prefix=".skill-creator-", dir=destination.parent) as temporary:
            staging = Path(temporary) / destination.name
            staging.mkdir()
            populate(staging)
            checked_path(destination)
            if destination.exists():
                raise FileExistsError(f"Destino existente: {destination}")
            staging.rename(destination)
    return {"path": str(destination)}


def create(name, spec_file, out):
    spec_file = checked_path(spec_file)
    data = specification(read_json(spec_file))
    if name != data["name"]:
        raise InputError("NAME no coincide con name en la especificación")
    resources = []
    for resource in data["resources"]:
        relative = relative_path(resource["path"])
        source = checked_path(spec_file.parent / relative)
        if not source.is_file():
            raise InputError(f"Recurso inexistente: {relative}")
        resources.append((relative, source.read_bytes()))

    def populate(staging):
        (staging / "SKILL.md").write_text(render_spec(data), encoding="utf-8", newline="\n")
        for relative, content in resources:
            target = staging / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(content)
        require_valid(staging)

    return publish_directory(Path(out) / name, populate)


def import_skill(source, out):
    source = checked_path(source)
    if source.is_file():
        from .archives import import_archive
        return import_archive(source, out)
    require_valid(source)
    entries = [(relative, None if path.is_dir() else path.read_bytes()) for relative, path in tree_entries(source)]

    def populate(staging):
        for relative, content in entries:
            target = staging / relative
            if content is None:
                target.mkdir(parents=True, exist_ok=True)
            else:
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(content)
        require_valid(staging)

    return publish_directory(Path(out) / source.name, populate)


def export_skill(source, output):
    source = checked_path(source)
    require_valid(source)
    output = checked_path(output)
    if output.is_relative_to(source):
        raise InputError("El ZIP debe guardarse fuera de la Skill")
    entries = [(relative, None if path.is_dir() else path.read_bytes()) for relative, path in tree_entries(source)]
    output.parent.mkdir(parents=True, exist_ok=True)
    handle, temporary = tempfile.mkstemp(prefix=".skill-creator-", dir=output.parent)
    os.close(handle)
    try:
        with zipfile.ZipFile(temporary, "w", compression=zipfile.ZIP_STORED) as archive:
            for relative, content in entries:
                is_directory = content is None
                name = f"{source.name}/{relative}" + ("/" if is_directory else "")
                info = zipfile.ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
                info.create_system = 3
                info.external_attr = (0o40755 << 16) | 0x10 if is_directory else 0o100644 << 16
                archive.writestr(info, b"" if is_directory else content)
        checked_path(output)
        # Windows rename rejects existing targets. POSIX link provides that
        # same no-replacement guarantee while publishing only complete bytes.
        if os.name == "nt":
            os.rename(temporary, output)
        else:
            os.link(temporary, output)
    finally:
        Path(temporary).unlink(missing_ok=True)
    return {"path": str(output), "sha256": hashlib.sha256(output.read_bytes()).hexdigest()}

"""Reviewable installation and text refinement plans."""

from __future__ import annotations

import difflib
import hashlib
import json
import os
import re
import shutil
import stat
import tempfile
from pathlib import Path

from .core import InputError, checked_path, destination_lock, relative_path, require_valid, string, tree_entries, tree_files, versioned


def canonical_bytes(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"), allow_nan=False).encode("utf-8")


def snapshot(root):
    return {relative: path.read_bytes() for relative, path in tree_files(root)}


def directory_paths(root):
    return [relative for relative, path in tree_entries(root) if path.is_dir()]


def fingerprint(files):
    manifest = [{"path": path, "sha256": hashlib.sha256(content).hexdigest()} for path, content in sorted(files.items())]
    return hashlib.sha256(canonical_bytes(manifest)).hexdigest()


def identified_plan(data):
    return {**data, "id": hashlib.sha256(canonical_bytes(data)).hexdigest()}


def save_plan(plan, output):
    output = checked_path(output)
    output.parent.mkdir(parents=True, exist_ok=True)
    descriptor, temporary = tempfile.mkstemp(prefix=".skill-creator-plan-", dir=output.parent)
    try:
        with os.fdopen(descriptor, "wb") as stream:
            stream.write(canonical_bytes(plan) + b"\n")
        checked_path(output)
        if os.name == "nt":
            os.rename(temporary, output)
        else:
            os.link(temporary, output)
    finally:
        Path(temporary).unlink(missing_ok=True)



def check_identity(plan):
    identifier = plan.get("id")
    string(identifier, "id", True)
    expected = identified_plan({key: value for key, value in plan.items() if key != "id"})["id"]
    if identifier != expected:
        raise InputError("El id del plan no coincide con su contenido")


def agent_root(agent, scope, project_root=".", user_root=None):
    directories = {"codex": ".agents/skills", "claude": ".claude/skills", "cursor": ".cursor/skills", "opencode": ".opencode/skills"}
    if agent not in directories or scope not in ("project", "user"):
        raise InputError("Agente o alcance inválido")
    base = Path(project_root) if scope == "project" else Path(user_root or Path.home())
    directory = directories[agent]
    if agent == "opencode" and scope == "user":
        directory = ".config/opencode/skills"
    return checked_path(base / directory)


def deployment_plan(source, agent, scope, project_root=".", user_root=None):
    source = checked_path(source)
    require_valid(source)
    destination = checked_path(agent_root(agent, scope, project_root, user_root) / source.name)
    source_files = snapshot(source)
    source_directories = directory_paths(source)
    destination_hash = None
    conflicts = []
    if destination.exists():
        if destination.is_dir():
            destination_hash = fingerprint(snapshot(destination))
        else:
            destination_hash = hashlib.sha256(destination.read_bytes()).hexdigest()
        if not destination.is_dir() or destination_hash != fingerprint(source_files) or directory_paths(destination) != source_directories:
            conflicts = [str(destination)]
    return identified_plan({
        "schema_version": 1, "agent": agent, "scope": scope,
        "destination": str(destination), "conflicts": conflicts,
        "source_sha256": fingerprint(source_files), "destination_sha256": destination_hash,
        "source_directories": source_directories,
    })


def deployment_contract(plan):
    versioned(plan, {"id", "agent", "scope", "destination", "conflicts", "source_sha256", "destination_sha256"}, {"source_directories"})
    for field in ("agent", "scope", "destination", "source_sha256"):
        string(plan[field], field, True)
    if not isinstance(plan["conflicts"], list) or any(not isinstance(item, str) for item in plan["conflicts"]):
        raise InputError("conflicts debe ser una lista de rutas")
    if plan["destination_sha256"] is not None:
        string(plan["destination_sha256"], "destination_sha256", True)
    if "source_directories" in plan:
        if not isinstance(plan["source_directories"], list):
            raise InputError("source_directories debe ser una lista de rutas")
        for directory in plan["source_directories"]:
            relative_path(directory)
    check_identity(plan)


def write_snapshot(root, files, directories=()):
    for relative in directories:
        (root / relative_path(relative)).mkdir(parents=True, exist_ok=True)
    for relative, content in files.items():
        path = root / relative_path(relative)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(content)


def install(source, agent, scope, plan, project_root=".", user_root=None):
    deployment_contract(plan)
    source = checked_path(source)
    require_valid(source)
    try:
        destination = agent_root(agent, scope, project_root, user_root) / source.name
        destination = checked_path(destination)
    except InputError as exc:
        raise OSError(f"Destino de instalación inválido: {exc}") from exc
    if str(destination) != plan["destination"] or agent != plan["agent"] or scope != plan["scope"]:
        raise OSError("El plan no corresponde al agente, alcance o destino solicitado")
    if destination != source and (destination.is_relative_to(source) or source.is_relative_to(destination)):
        raise OSError("El origen y el destino de instalación se superponen")
    with destination_lock(destination):
        files = snapshot(source)
        directories = directory_paths(source)
        source_hash = fingerprint(files)
        if source_hash != plan["source_sha256"]:
            raise OSError("El plan está obsoleto: cambió el origen")
        if "source_directories" in plan and directories != plan["source_directories"]:
            raise OSError("El plan está obsoleto: cambiaron los directorios del origen")
        checked_path(destination)
        if destination.exists():
            if destination.is_dir() and fingerprint(snapshot(destination)) == source_hash and directory_paths(destination) == directories:
                return {"path": str(destination), "changed": False}
            raise FileExistsError(f"Conflicto de instalación: {destination}")
        if plan["destination_sha256"] is not None or plan["conflicts"]:
            raise OSError("El plan está obsoleto: cambió el destino")
        with tempfile.TemporaryDirectory(prefix=".skill-creator-", dir=destination.parent) as temporary:
            staging = Path(temporary) / source.name
            staging.mkdir()
            write_snapshot(staging, files, directories)
            require_valid(staging)
            if fingerprint(snapshot(source)) != source_hash or directory_paths(source) != directories:
                raise OSError("El origen cambió durante la instalación")
            checked_path(destination)
            if destination.exists():
                raise FileExistsError(f"El destino cambió durante la instalación: {destination}")
            staging.rename(destination)
    return {"path": str(destination), "changed": True}


def lf_lines(text):
    """Split on LF alone so Unicode separators remain literal file content."""
    parts = text.split("\n")
    lines = [part + "\n" for part in parts[:-1]]
    if parts[-1]:
        lines.append(parts[-1])
    return lines


def unified_patch(path, old, new):
    lines = difflib.unified_diff(lf_lines(old), lf_lines(new), fromfile=f"a/{path}", tofile=f"b/{path}")
    result = []
    for line in lines:
        if line.endswith("\n"):
            result.append(line)
        else:
            result.extend([line + "\n", "\\ No newline at end of file\n"])
    return "".join(result)


def refinement_plan(source):
    source = checked_path(source)
    require_valid(source)
    files = snapshot(source)
    patches = []
    for path, content in sorted(files.items()):
        if not path.lower().endswith(".md"):
            continue
        try:
            old = content.decode("utf-8")
        except UnicodeError:
            continue
        new = old.replace("\r\n", "\n")
        if new and not new.endswith("\n"):
            new += "\n"
        if old != new:
            patches.append(unified_patch(path, old, new))
    return identified_plan({
        "schema_version": 1, "issue_refs": ["markdown.line-endings"] if patches else [],
        "rationale": "Normalizar finales de línea Markdown a LF y añadir el salto final cuando falta.",
        "patch": "".join(patches), "source_sha256": fingerprint(files),
    })


def apply_patch_to_files(files, patch):
    """Apply exact unified hunks to existing UTF-8 files, with no fuzzy matching."""
    lines = lf_lines(patch)
    result = dict(files)
    seen = set()
    index = 0
    while index < len(lines):
        if not lines[index].startswith("--- a/") or index + 1 >= len(lines) or not lines[index + 1].startswith("+++ b/"):
            raise InputError("Cabeceras de diff inválidas")
        path = lines[index][6:].removesuffix("\n")
        target_path = lines[index + 1][6:].removesuffix("\n")
        relative_path(path)
        if path != target_path or path not in files or path in seen:
            raise InputError("El diff debe modificar cada archivo existente una sola vez")
        seen.add(path)
        try:
            original = lf_lines(files[path].decode("utf-8"))
        except UnicodeError as exc:
            raise InputError(f"Archivo UTF-8 inválido: {path}") from exc
        output = []
        cursor = 0
        index += 2
        hunk_count = 0
        while index < len(lines) and lines[index].startswith("@@"):
            match = re.fullmatch(r"@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@[^\n]*\n", lines[index])
            if match is None:
                raise InputError("Cabecera de hunk inválida")
            old_start, old_count, new_start, new_count = [int(value) if value is not None else 1 for value in match.groups()]
            start = old_start - 1 if old_count else old_start
            new_position = new_start - 1 if new_count else new_start
            if start < cursor or start > len(original):
                raise InputError("Posición de hunk inválida")
            output.extend(original[cursor:start])
            if new_position != len(output):
                raise InputError("Posición de destino del hunk inválida")
            cursor = start
            index += 1
            old_used = new_used = 0
            while index < len(lines) and (old_used < old_count or new_used < new_count):
                line = lines[index]
                if not line or line[0] not in " +-":
                    raise InputError("Línea de hunk inválida")
                operation, content = line[0], line[1:]
                index += 1
                if index < len(lines) and lines[index] == "\\ No newline at end of file\n":
                    content = content.removesuffix("\n")
                    index += 1
                if operation in " -":
                    if cursor >= len(original) or original[cursor] != content:
                        raise InputError(f"El hunk no coincide con {path}")
                    cursor += 1
                    old_used += 1
                if operation in " +":
                    output.append(content)
                    new_used += 1
            if (old_used, new_used) != (old_count, new_count):
                raise InputError("Conteo de hunk inválido")
            hunk_count += 1
        if not hunk_count:
            raise InputError("El diff requiere al menos un hunk por archivo")
        output.extend(original[cursor:])
        result[path] = "".join(output).encode("utf-8")
    return result


def refinement_contract(plan):
    versioned(plan, {"id", "issue_refs", "rationale", "patch", "source_sha256"})
    for field in ("rationale", "patch", "source_sha256"):
        string(plan[field], field)
    if not isinstance(plan["issue_refs"], list) or any(not isinstance(item, str) for item in plan["issue_refs"]):
        raise InputError("issue_refs debe ser una lista de cadenas")
    check_identity(plan)


def apply_refinement(source, plan):
    refinement_contract(plan)
    source = checked_path(source)
    require_valid(source)
    with destination_lock(source):
        original = snapshot(source)
        if fingerprint(original) != plan["source_sha256"]:
            raise OSError("El plan de refinamiento está obsoleto")
        updated = apply_patch_to_files(original, plan["patch"])
        if updated == original:
            return {"path": str(source), "changed": False}
        temporary = Path(tempfile.mkdtemp(prefix=".skill-creator-", dir=source.parent))
        preserve_backup = False
        try:
            staging = temporary / source.name
            staging.mkdir()
            write_snapshot(staging, updated)
            entries = tree_entries(source)
            for relative, path in entries:
                if path.is_dir():
                    (staging / relative).mkdir(parents=True, exist_ok=True)
            require_valid(staging)
            backup = temporary / ".original-backup"
            # Preserve metadata and unchanged resource permissions in the copy.
            for relative, path in reversed(entries):
                shutil.copystat(path, staging / relative)
            if fingerprint(snapshot(source)) != plan["source_sha256"]:
                raise OSError("El origen cambió durante el refinamiento")
            source.rename(backup)
            try:
                staging.rename(source)
            except BaseException:
                try:
                    backup.rename(source)
                except OSError as exc:
                    preserve_backup = True
                    raise OSError(f"Error al restaurar. Copia original conservada en {backup}") from exc
                raise
        finally:
            if not preserve_backup:
                def remove_readonly(function, path, error):
                    mode = os.stat(path).st_mode
                    if not isinstance(error, PermissionError) or mode & stat.S_IWUSR:
                        raise error
                    os.chmod(path, mode | stat.S_IWUSR)
                    function(path)

                shutil.rmtree(temporary, onexc=remove_readonly)
    return {"path": str(source), "changed": True}

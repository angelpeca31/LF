"""Command-line entry point with stable machine-readable results."""

import argparse
import json
import sys

from . import __version__
from .core import InputError, ValidationError, checked_path, create, export_skill, import_skill, publish_directory, read_json, require_valid, validate
from .evaluation import evaluate
from .plans import agent_root, apply_refinement, deployment_plan, install, refinement_plan, save_plan


class Parser(argparse.ArgumentParser):
    def error(self, message):
        raise InputError(message)


def parser():
    root = Parser(prog="skill-creator", description="Herramientas locales para Agent Skills")
    root.add_argument("--version", action="version", version=__version__)
    root.add_argument("--json", action="store_true", help="Resultado JSON para automatización")
    commands = root.add_subparsers(dest="command", required=True, parser_class=Parser)
    init = commands.add_parser("init", help="Crear espacio de trabajo")
    init.add_argument("path")
    generation = commands.add_parser("create", help="Generar desde una especificación JSON")
    generation.add_argument("name")
    generation.add_argument("--spec", required=True)
    generation.add_argument("--out", required=True)
    importing = commands.add_parser("import", help="Importar un directorio, .skill o .zip")
    importing.add_argument("path")
    importing.add_argument("--out", required=True)
    validation = commands.add_parser("validate", help="Validar una Skill")
    validation.add_argument("path")
    evaluation = commands.add_parser("evaluate", help="Evaluar una suite declarativa JSON")
    evaluation.add_argument("path")
    evaluation.add_argument("--cases", required=True)
    export = commands.add_parser("export", help="Exportar un ZIP reproducible")
    export.add_argument("path")
    export.add_argument("--format", choices=["zip"], required=True)
    export.add_argument("--out", required=True)
    listing = commands.add_parser("list", help="Enumerar Skills válidas en una raíz de agente")
    listing.add_argument("--agent", choices=["codex", "claude", "cursor", "opencode"], required=True)
    listing.add_argument("--scope", choices=["project", "user"], required=True)
    listing.add_argument("--project-root", default=".")
    installation = commands.add_parser("install", help="Planificar o aplicar una instalación local")
    installation.add_argument("path")
    installation.add_argument("--agent", choices=["codex", "claude", "cursor", "opencode"], required=True)
    installation.add_argument("--scope", choices=["project", "user"], required=True)
    installation.add_argument("--project-root", default=".")
    installation.add_argument("--apply-plan")
    installation.add_argument("--out", help="Guardar el plan para revisarlo y aplicarlo")
    refinement = commands.add_parser("refine", help="Proponer o aplicar un refinamiento determinista")
    refinement.add_argument("path")
    refinement.add_argument("--apply-plan")
    refinement.add_argument("--out", help="Guardar la propuesta para revisión")
    return root


def list_skills(args):
    root = agent_root(args.agent, args.scope, args.project_root)
    skills = []
    if root.exists():
        if not root.is_dir():
            raise InputError(f"La raíz de Skills debe ser un directorio: {root}")
        for child in sorted(root.iterdir()):
            checked_path(child)
            if child.is_dir() and (child / "SKILL.md").is_file():
                report = validate(child)
                if report["status"] != "failed":
                    skills.append({"name": child.name, "path": str(child), "status": report["status"]})
    return {"root": str(root), "skills": skills}


def dispatch(args):
    if args.command == "init":
        def populate(staging):
            (staging / "skills").mkdir()
            (staging / "specifications").mkdir()
            (staging / "evaluations").mkdir()
            (staging / "skill-creator.json").write_text('{"schema_version": 1}\n', encoding="utf-8")
        return publish_directory(args.path, populate), 0
    if args.command == "create":
        return create(args.name, args.spec, args.out), 0
    if args.command == "import":
        return import_skill(args.path, args.out), 0
    if args.command == "validate":
        report = validate(args.path)
        return report, 3 if report["status"] == "failed" else 0
    if args.command == "evaluate":
        # Artifact validation takes precedence over loading the evaluation suite.
        require_valid(args.path)
        return evaluate(args.path, read_json(args.cases))
    if args.command == "export":
        return export_skill(args.path, args.out), 0
    if args.command in ("install", "refine"):
        if args.apply_plan and args.out:
            raise InputError("--out y --apply-plan son opciones excluyentes")
        if args.apply_plan:
            plan = read_json(args.apply_plan)
            if args.command == "install":
                return install(args.path, args.agent, args.scope, plan, args.project_root), 0
            return apply_refinement(args.path, plan), 0
        source = checked_path(args.path)
        if args.out and checked_path(args.out).is_relative_to(source):
            raise InputError("El plan debe guardarse fuera de la Skill")
        if args.command == "install":
            plan = deployment_plan(args.path, args.agent, args.scope, args.project_root)
        else:
            plan = refinement_plan(args.path)
        if args.out:
            save_plan(plan, args.out)
        return plan, 0
    return list_skills(args), 0


def main(argv=None):
    arguments = list(sys.argv[1:] if argv is None else argv)
    as_json = "--json" in arguments
    # Accept the global output switch on either side of a subcommand.
    arguments = [argument for argument in arguments if argument != "--json"]
    response = {"schema_version": 1, "command": None, "status": "completed", "result": None, "issues": []}
    code = 0
    try:
        args = parser().parse_args(arguments)
        response["command"] = args.command
        response["result"], code = dispatch(args)
        if code:
            response["status"] = "incomplete" if code == 5 else "failed"
        if args.command == "validate":
            response["issues"] = response["result"]["issues"]
    except ValidationError as exc:
        code = 3
        response.update(status="failed", result=exc.report, issues=exc.report["issues"])
    except (InputError, RecursionError) as exc:
        code = 2
        response.update(status="failed", issues=[{"code": "input.invalid", "severity": "error", "message": str(exc)}])
    except OSError as exc:
        code = 1
        response.update(status="failed", issues=[{"code": "operation.failed", "severity": "error", "message": str(exc)}])
    if as_json:
        print(json.dumps(response, ensure_ascii=False, allow_nan=False))
    elif response["issues"] and code:
        for issue in response["issues"]:
            print(issue["message"], file=sys.stderr)
    else:
        print(json.dumps(response["result"], ensure_ascii=False, indent=2))
    return code

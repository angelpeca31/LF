"""In-process provider boundary with explicit per-request consent."""

from __future__ import annotations

import json
from dataclasses import dataclass, field
from typing import Any, Callable, Protocol

from .core import InputError, object_fields, specification, string
from .plans import canonical_bytes, refinement_contract


@dataclass
class ProviderResult:
    status: str
    provider_id: str
    payload: Any = None
    model_id: str | None = None
    warnings: list[str] = field(default_factory=list)
    error: str | None = None


class Provider(Protocol):
    provider_id: str

    def draft_specification(self, request: dict) -> ProviderResult: ...
    def review_skill(self, request: dict) -> ProviderResult: ...
    def propose_refinements(self, request: dict) -> ProviderResult: ...
    def evaluate_case(self, request: dict) -> ProviderResult: ...


def validate_payload(operation, payload):
    if operation == "draft_specification":
        specification(payload)
    elif operation == "evaluate_case":
        object_fields(payload, {"verdict", "evidence"})
        if payload["verdict"] not in ("passed", "failed"):
            raise InputError("Veredicto inválido")
        if not isinstance(payload["evidence"], list) or not payload["evidence"]:
            raise InputError("La evaluación requiere evidencia")
        for evidence in payload["evidence"]:
            string(evidence, "evidence", True)
    elif operation == "review_skill":
        if not isinstance(payload, list):
            raise InputError("Se esperaba una lista de hallazgos")
        for finding in payload:
            object_fields(finding, {"code", "severity", "message", "evidence"})
            for name in ("code", "message", "evidence"):
                string(finding[name], name, True)
            if finding["severity"] not in ("error", "warning", "info"):
                raise InputError("Severidad inválida")
    else:
        if not isinstance(payload, list):
            raise InputError("Se esperaba una lista de propuestas")
        for proposal in payload:
            refinement_contract(proposal)


def request_provider(provider: Provider | None, operation: str, request: dict,
                     consent: Callable[[dict], bool] | None = None) -> ProviderResult:
    if operation not in ("draft_specification", "review_skill", "propose_refinements", "evaluate_case"):
        raise InputError("Operación de proveedor desconocida")
    if provider is None:
        return ProviderResult("blocked", "none", error="provider.absent")
    identifier = provider.provider_id
    string(identifier, "provider_id", True)
    method = getattr(provider, operation, None)
    if not callable(method):
        return ProviderResult("blocked", identifier, error="provider.unsupported")
    # Serialize before consent so a callback cannot modify the approved request.
    serialized = canonical_bytes(request)
    disclosure = {"provider_id": identifier, "operation": operation, "request": json.loads(serialized)}
    if consent is None or consent(disclosure) is not True:
        return ProviderResult("blocked", identifier, error="provider.consent_required")
    try:
        result = method(json.loads(serialized))
        if not isinstance(result, ProviderResult) or result.provider_id != identifier:
            raise InputError("Resultado de proveedor inválido")
        if result.status in ("blocked", "failed"):
            # Transport-specific errors can contain secrets. Keep a stable code.
            return ProviderResult(result.status, identifier, error="provider." + result.status)
        if result.status != "completed":
            raise InputError("Estado de proveedor inválido")
        if result.model_id is not None:
            string(result.model_id, "model_id", True)
        if not isinstance(result.warnings, list) or any(not isinstance(item, str) for item in result.warnings):
            raise InputError("Avisos de proveedor inválidos")
        payload = json.loads(canonical_bytes(result.payload))
        validate_payload(operation, payload)
        return ProviderResult("completed", identifier, payload, result.model_id, list(result.warnings))
    except TimeoutError:
        return ProviderResult("failed", identifier, error="provider.timeout")
    except (InputError, TypeError, ValueError, RecursionError):
        return ProviderResult("failed", identifier, error="provider.invalid_response")
    except Exception:
        return ProviderResult("failed", identifier, error="provider.execution_failed")


class SimulatedProvider:
    """Caller-supplied fixtures for tests. Makes no network requests."""

    provider_id = "simulated"

    def __init__(self, responses=None):
        self.responses = dict(responses or {})
        self.calls = []

    def _result(self, operation, request):
        self.calls.append({"operation": operation, "request": request})
        if operation not in self.responses:
            return ProviderResult("blocked", self.provider_id, error="provider.unsupported")
        return ProviderResult("completed", self.provider_id, self.responses[operation], "fixture")

    def draft_specification(self, request):
        return self._result("draft_specification", request)

    def review_skill(self, request):
        return self._result("review_skill", request)

    def propose_refinements(self, request):
        return self._result("propose_refinements", request)

    def evaluate_case(self, request):
        return self._result("evaluate_case", request)

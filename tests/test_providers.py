import json
import unittest

from test_cli import CliFixture, PROJECT
from skill_creator.evaluation import evaluate
from skill_creator.plans import fingerprint, refinement_plan, snapshot
from skill_creator.providers import SimulatedProvider, request_provider


class ProviderTests(unittest.TestCase):
    def test_consent_is_required_before_any_call(self):
        provider = SimulatedProvider({"evaluate_case": {"verdict": "passed", "evidence": ["fixture"]}})
        for consent in (None, lambda _: False, lambda _: 1):
            response = request_provider(provider, "evaluate_case", {"input": "private"}, consent)
            self.assertEqual(response.status, "blocked")
            self.assertEqual(provider.calls, [])

    def test_consent_receives_exact_request_and_cannot_modify_it(self):
        provider = SimulatedProvider({"evaluate_case": {"verdict": "passed", "evidence": ["fixture"]}})
        disclosures = []

        def consent(disclosure):
            disclosures.append(json.loads(json.dumps(disclosure)))
            disclosure["request"]["input"] = "altered"
            return True

        response = request_provider(provider, "evaluate_case", {"input": "authorized"}, consent)
        self.assertEqual(response.status, "completed")
        self.assertEqual(disclosures[0], {"provider_id": "simulated", "operation": "evaluate_case", "request": {"input": "authorized"}})
        self.assertEqual(provider.calls[0]["request"], {"input": "authorized"})

    def test_invalid_result_is_rejected(self):
        for payload in ({"verdict": "maybe", "evidence": ["x"]}, {"verdict": "passed", "evidence": []}, {"verdict": "passed", "evidence": [42]}):
            provider = SimulatedProvider({"evaluate_case": payload})
            response = request_provider(provider, "evaluate_case", {}, lambda _: True)
            self.assertEqual(response.status, "failed")
            self.assertEqual(response.error, "provider.invalid_response")
            self.assertIsNone(response.payload)

    def test_exceptions_do_not_disclose_provider_secrets(self):
        class BrokenProvider:
            provider_id = "broken"

            def evaluate_case(self, request):
                raise RuntimeError("secret-api-key")

        response = request_provider(BrokenProvider(), "evaluate_case", {}, lambda _: True)
        self.assertEqual(response.error, "provider.execution_failed")
        self.assertNotIn("secret-api-key", str(response))

    def test_absent_and_unsupported_provider(self):
        self.assertEqual(request_provider(None, "review_skill", {}).error, "provider.absent")
        provider = SimulatedProvider()
        response = request_provider(provider, "review_skill", {}, lambda _: True)
        self.assertEqual(response.status, "blocked")

    def test_draft_and_review_contracts(self):
        data = json.loads((PROJECT / "examples/code-review.spec.json").read_text(encoding="utf-8"))
        provider = SimulatedProvider({"draft_specification": data, "review_skill": [{"code": "style", "severity": "warning", "message": "Review this", "evidence": "SKILL.md"}]})
        self.assertEqual(request_provider(provider, "draft_specification", {}, lambda _: True).status, "completed")
        self.assertEqual(request_provider(provider, "review_skill", {}, lambda _: True).status, "completed")
        provider.responses["draft_specification"] = {"name": "incomplete"}
        self.assertEqual(request_provider(provider, "draft_specification", {}, lambda _: True).status, "failed")


class ProviderIntegrationTests(CliFixture):
    def suite(self):
        return {"schema_version": 1, "cases": [{"id": "semantic", "scenario": "Review", "input": "brief", "requires_ai": True, "assertions": [], "rubric": "Evidence of review"}]}

    def test_semantic_provider_integration_and_local_failure_isolation(self):
        self.create()
        provider = SimulatedProvider({"evaluate_case": {"verdict": "passed", "evidence": ["Configured fixture verdict"]}})
        disclosures = []

        def consent(disclosure):
            disclosures.append(disclosure)
            return True

        result, code = evaluate(self.skill, self.suite(), provider=provider, consent=consent)
        self.assertEqual(code, 0)
        self.assertEqual(result["cases"][0]["status"], "passed")
        self.assertIn("SKILL.md", disclosures[0]["request"]["files"])
        provider.responses["evaluate_case"] = {"verdict": "invalid", "evidence": []}
        result, code = evaluate(self.skill, self.suite(), provider=provider, consent=consent)
        self.assertEqual(code, 5)
        self.assertEqual(result["cases"][0]["status"], "not_run")
        self.run_cli("validate", self.skill)
        self.run_cli("export", self.skill, "--format", "zip", "--out", self.root / "still-works.zip")

    def test_provider_proposals_never_apply_automatically(self):
        self.create()
        document = self.skill / "SKILL.md"
        document.write_bytes(document.read_bytes().rstrip(b"\n"))
        before = fingerprint(snapshot(self.skill))
        provider = SimulatedProvider({"propose_refinements": [refinement_plan(self.skill)]})
        response = request_provider(provider, "propose_refinements", {}, lambda _: True)
        self.assertEqual(response.status, "completed")
        self.assertEqual(fingerprint(snapshot(self.skill)), before)

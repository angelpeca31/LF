"""Check the behavioral suite's ground truth, independently of model verdicts."""

import re
import tempfile
import unittest
from pathlib import Path

from skill_creator.core import read_json, validate
from skill_creator.evaluation import evaluate, suite_contract


PROJECT = Path(__file__).resolve().parents[1]


class ReviewSkillTests(unittest.TestCase):
    def setUp(self):
        self.suite = read_json(PROJECT / "examples/code-review-behavior.cases.json")

    def fixture(self, identifier):
        case = next(case for case in self.suite["cases"] if case["id"] == identifier)
        code = re.search(r"```python\n(.*?)\n```", case["input"], re.DOTALL).group(1)
        namespace = {}
        exec(compile(code, f"<owned-test-fixture:{identifier}>", "exec"), namespace)
        return namespace

    def test_buggy_mean_ground_truth(self):
        average = self.fixture("mean-off-by-one")["average"]
        self.assertEqual(average([2, 4, 6]), 6)
        self.assertEqual(average([-2, -4, -6]), -6)
        self.assertEqual(average([-2, 0, 2]), 0)
        with self.assertRaises(ZeroDivisionError):
            average([5])

    def test_correct_mean_fixtures(self):
        for identifier in ("correct-nonempty-mean", "correct-empty-validation"):
            average = self.fixture(identifier)["average"]
            for values, expected in (([2, 4, 6], 4), ([-2, -4, -6], -4), ([-2, 0, 2], 0), ([5], 5)):
                with self.subTest(case=identifier, values=values):
                    self.assertEqual(average(values), expected)
        with self.assertRaises(ValueError):
            self.fixture("correct-empty-validation")["average"]([])

    def test_data_loss_fixture_ground_truth(self):
        append = self.fixture("critical-needs-context")["append_transaction"]
        with tempfile.TemporaryDirectory() as temporary:
            path = Path(temporary) / "records.txt"
            path.write_text("previous transaction\n", encoding="utf-8")
            append(path, "new transaction")
            self.assertEqual(path.read_text(encoding="utf-8"), "new transaction\n")

    def test_semantic_cases_stay_blocked_without_real_evaluator(self):
        skill = PROJECT / "claude-upload/code-review"
        self.assertEqual(validate(skill)["status"], "passed")
        self.assertEqual(len(suite_contract(self.suite)), 4)
        result, code = evaluate(skill, self.suite)
        self.assertEqual(code, 5)
        self.assertEqual([case["status"] for case in result["cases"]], ["blocked"] * 4)

import type { FitnessState } from "../domain/training";
import { assessmentErrors } from "../domain/questions";
import { assessmentInput } from "../domain/assessmentInput";
export function recordAssessment(state: FitnessState) {
  const w = state.workspace!;
  const errors = assessmentErrors(w.draft);
  if (errors.length) throw new Error(errors.join(" "));
  const previous = w.assessments.at(-1);
  if (previous && assessmentInput(previous.draft) === assessmentInput(w.draft))
    return { state, record: previous };
  const record = {
    id: crypto.randomUUID(),
    ownerId: w.ownerId,
    createdAt: new Date().toISOString(),
    draft: structuredClone(w.draft),
  };
  return {
    record,
    state: {
      ...state,
      workspace: { ...w, assessments: [...w.assessments, record] },
    },
  };
}

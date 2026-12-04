import type { AssessmentDraft } from "./workspace";
function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, item]) => [key, canonical(item)]),
    );
  return value;
}
// Se excluyen navegación, modo de visualización y sello de actualización.
export function assessmentInput(draft: AssessmentDraft) {
  return JSON.stringify(
    canonical({
      answers: draft.answers,
      levels: draft.levels,
      metrics: draft.metrics,
      availability: draft.availability,
      areas: draft.areas,
      muscles: draft.muscles,
      healthContext: draft.healthContext ?? null,
      injuryContext: draft.injuryContext ?? null,
    }),
  );
}

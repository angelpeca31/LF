import type { AssessmentDraft } from "../domain/workspace";
export const ruleVersion = "lifeos-local-2.0";
export function trainingRules(draft: AssessmentDraft) {
  const goal = String(draft.answers.P07);
  const experience =
    draft.levels.Gimnasio ?? draft.levels.Calistenia ?? "Inicial";
  const trained = experience !== "Inicial";
  const goalStrength = goal === "Aumentar fuerza" && trained;
  return {
    frequency: draft.availability.filter((day) => day.enabled).length,
    sets: trained ? 2 : 1,
    reps: goalStrength ? 6 : goal === "Mejorar resistencia muscular" ? 15 : 10,
    rest: goalStrength ? 150 : 90,
    rir: 3,
    rpe: 6,
    warmup: 5,
    cooldown: 3,
    methodology:
      trained && draft.availability.filter((day) => day.enabled).length >= 4
        ? "Torso / pierna"
        : "Full body",
    progression: "Revisión previa, sin incrementos automáticos",
    goal,
  };
}

import { compatibleMasterExercises as compatibleExercises } from "../data/masterExercises";
import type { AssessmentDraft, Availability } from "../domain/workspace";
import { trainingRules } from "./TrainingRulesEngine";
export function selectExercises(
  draft: AssessmentDraft,
  day: Availability,
  index: number,
) {
  const avoid = String(draft.answers.P46 ?? "").toLowerCase();
  const candidates = compatibleExercises(day.equipment).filter(
    (item) =>
      !avoid.includes(item.id) &&
      !avoid.includes(item.name.toLowerCase()) &&
      ((draft.levels.Gimnasio ?? draft.levels.Calistenia ?? "Inicial") !==
        "Inicial" ||
        item.level === "Inicial"),
  );
  const split = trainingRules(draft).methodology;
  const groups =
    split === "Torso / pierna"
      ? index % 2
        ? [
            "Sentadilla",
            "Bisagra de cadera",
            "Movimiento unilateral",
            "Equilibrio",
          ]
        : [
            "Empuje horizontal",
            "Tracción horizontal",
            "Empuje vertical",
            "Tracción vertical",
          ]
      : day.extraMinutes > 0
        ? [
            "Empuje horizontal",
            "Tracción horizontal",
            "Estabilización del tronco",
          ]
        : index % 2
          ? [
              "Bisagra de cadera",
              "Tracción horizontal",
              "Empuje horizontal",
              "Equilibrio",
            ]
          : [
              "Sentadilla",
              "Empuje horizontal",
              "Tracción horizontal",
              "Bisagra de cadera",
            ];
  return groups
    .flatMap((pattern) => {
      const item = candidates
        .filter((candidate) => candidate.pattern === pattern)
        .sort(
          (a, b) =>
            Number(b.primary.some((group) => draft.muscles.includes(group))) -
            Number(a.primary.some((group) => draft.muscles.includes(group))),
        )[0];
      return item ? [item] : [];
    })
    .filter(
      (item, index, all) =>
        all.findIndex((value) => value.id === item.id) === index,
    );
}


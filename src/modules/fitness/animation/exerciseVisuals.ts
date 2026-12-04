import { masterExercise } from "../data/masterExercises";
export function exerciseVisual(id: string) {
  const definition = masterExercise(id);
  return {
    exerciseId: id,
    definition,
    illustration: definition?.illustration ?? null,
    animation: definition?.animation ?? null,
    status: definition?.availability ?? "pending",
  };
}

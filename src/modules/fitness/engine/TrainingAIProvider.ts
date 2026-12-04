import type { TrainingPlan } from "../domain/workspace";
export interface SanitizedTrainingRequest {
  allowedExerciseIds: string[];
  excludedExerciseIds: string[];
  maxMinutes: number;
  goals: string[];
  maxRpe: number;
  minRir: number;
}
export interface TrainingAIProvider {
  suggest(request: SanitizedTrainingRequest): Promise<unknown>;
}
export function validateAIEnvelope(
  value: unknown,
): value is Pick<TrainingPlan, "sessions"> {
  return (
    typeof value === "object" &&
    value !== null &&
    "sessions" in value &&
    Array.isArray(value.sessions)
  );
}
export const integrationStatus = {
  ai: "not-configured",
  garmin: "not-configured",
  appleHealth: "not-configured",
  healthConnect: "not-configured",
} as const;

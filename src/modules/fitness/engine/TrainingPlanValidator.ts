import type { AssessmentDraft, TrainingPlan } from "../domain/workspace";
import { ExerciseLibrary } from "../data/exerciseLibrary";
import { weekday } from "../domain/training";
import { overlaps } from "./TrainingScheduleEngine";
export function validatePlan(plan: TrainingPlan, draft: AssessmentDraft) {
  const ids = new Set<string>();
  for (const session of plan.sessions) {
    const day = draft.availability.find(
      (item) => item.day === weekday(session.date) && item.enabled,
    );
    if (
      ids.has(session.id) ||
      !day ||
      session.minutes + session.extraMinutes > day.minutes ||
      session.minutes < 10 ||
      !Number.isFinite(session.minutes) ||
      !Number.isFinite(session.extraMinutes) ||
      session.extraMinutes < 0 ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(session.time)
    )
      throw new Error(
        "El plan excede disponibilidad o contiene sesiones inválidas.",
      );
    ids.add(session.id);
    if (
      overlaps(
        session.date,
        session.time,
        session.minutes,
        plan.sessions,
        session.id,
      )
    )
      throw new Error("Hay sesiones con horario duplicado.");
    for (const item of session.exercises) {
      const exercise = ExerciseLibrary.find(
        (value) => value.id === item.exerciseId,
      );
      if (
        !exercise ||
        !exercise.equipment.every(
          (value) => value === "Peso corporal" || day.equipment.includes(value),
        ) ||
        !Number.isInteger(item.sets) ||
        item.sets < 1 ||
        item.sets > 4 ||
        item.reps < 1 ||
        item.reps > 30 ||
        !Number.isInteger(item.reps) ||
        !Number.isFinite(item.rir) ||
        !Number.isFinite(item.rpe) ||
        !Number.isFinite(item.rest) ||
        item.rest < 0 ||
        item.rest > 300 ||
        item.rir < 2 ||
        item.rpe > 8 ||
        item.rpe < 0 ||
        item.rir > 10 ||
        (item.load !== null && (item.load < 0 || !Number.isFinite(item.load)))
      )
        throw new Error(
          "Ejercicio o parámetros fuera de los límites del motor.",
        );
    }
  }
  if (!plan.sessions.length)
    throw new Error(
      "No hay sesiones compatibles con la disponibilidad indicada.",
    );
}

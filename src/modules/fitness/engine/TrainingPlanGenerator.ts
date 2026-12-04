import { assessmentErrors } from "../domain/questions";
import type { AssessmentDraft, TrainingPlan } from "../domain/workspace";
import { plusDays } from "../domain/workspace";
import { localDate } from "../domain/training";
import { evaluateSafety } from "./TrainingSafetyEngine";
import { trainingRules, ruleVersion } from "./TrainingRulesEngine";
import { selectExercises } from "./ExerciseSelectionEngine";
import { scheduleDays } from "./TrainingScheduleEngine";
import { validatePlan } from "./TrainingPlanValidator";
import { ExerciseLibrary } from "../data/exerciseLibrary";
export function generatePlan(
  draft: AssessmentDraft,
  ownerId: string,
  assessmentId: string,
  version: number,
  start = localDate(),
): TrainingPlan {
  const safety = evaluateSafety(draft);
  if (!safety.allowed) throw new Error(safety.reasons.join(" "));
  const errors = assessmentErrors(draft);
  if (errors.length) throw new Error(errors.join(" "));
  if (
    [
      "Preparar una competencia",
      "Aumentar potencia",
      "Mejorar rendimiento deportivo",
    ].includes(String(draft.answers.P07))
  )
    throw new Error(
      "La preparación competitiva, potencia y deportes específicos requieren protocolos adicionales revisados. Puedes guardar la evaluación; no se generará un plan genérico como sustituto.",
    );
  const modes = Array.isArray(draft.answers.P15)
    ? draft.answers.P15.filter((item) => item !== "Ninguna actividad")
    : [];
  if (modes.some((mode) => !draft.levels[mode]))
    throw new Error("Indica tu experiencia por cada disciplina seleccionada.");
  if (
    modes.some((mode) =>
      ["Básquetbol", "Fútbol", "Natación", "Otros deportes"].includes(mode),
    )
  )
    throw new Error(
      "Esta combinación requiere planificación específica revisada. Registra esas actividades como compromisos y conserva tu plan profesional.",
    );
  const rules = trainingRules(draft);
  const cardioModes = modes.filter((mode) =>
    ["Running", "Ciclismo", "Caminata"].includes(mode),
  );
  const hybrid =
    cardioModes.length > 0 &&
    modes.some((mode) =>
      ["Gimnasio", "Calistenia", "Entrenamiento funcional"].includes(mode),
    );
  const sessions = scheduleDays(draft, start).flatMap(
    ({ date, day }, index) => {
      const available = day.minutes - day.extraMinutes;
      if (available < 15) return [];
      const cardio = cardioModes.length > 0 && (!hybrid || index % 2 === 1);
      const modality = cardio
        ? cardioModes[index % cardioModes.length]
        : String(draft.answers.P07) === "Mejorar movilidad y flexibilidad"
          ? "Movilidad"
          : "Fuerza";
      const comfortable =
        typeof draft.answers.P20 === "number" ? draft.answers.P20 : 10;
      const duration = Math.min(
        available,
        modality === "Fuerza"
          ? 45
          : Math.max(
              15,
              Math.min(30, comfortable + rules.warmup + rules.cooldown),
            ),
      );
      const chosen =
        modality === "Fuerza" ? selectExercises(draft, day, index) : [];
      const perExercise = (rules.sets * (rules.reps * 4 + rules.rest)) / 60;
      const count = Math.min(
        chosen.length,
        Math.floor((duration - rules.warmup - rules.cooldown) / perExercise),
      );
      if (modality === "Fuerza" && count < 2) return [];
      if (
        modality === "Ciclismo" &&
        !day.equipment.includes("Bicicleta estática")
      )
        return [];
      return [
        {
          id: crypto.randomUUID(),
          date,
          time: day.time,
          minutes: duration,
          modality,
          title:
            modality === "Fuerza"
              ? `${rules.methodology} · sesión ${index + 1}`
              : `${modality} suave`,
          goal: rules.goal,
          exercises: chosen.slice(0, count).map((exercise) => ({
            exerciseId: exercise.id,
            sets: rules.sets,
            reps: rules.reps,
            load: exercise.equipment.every((item) => item === "Peso corporal")
              ? 0
              : null,
            rest: rules.rest,
            rir: rules.rir,
            rpe: rules.rpe,
            alternatives: exercise.alternatives,
          })),
          warmup: rules.warmup,
          cooldown: rules.cooldown,
          status: "pending" as const,
          extraMinutes: day.extraMinutes,
        },
      ];
    },
  );
  // Un mismo grupo principal de fuerza conserva al menos un día entre sesiones.
  const lastGroups = new Map<string, string>();
  const recoveredSessions = sessions.filter((session) => {
    if (session.modality !== "Fuerza") return true;
    const groups = session.exercises.flatMap(
      (row) =>
        ExerciseLibrary.find((item) => item.id === row.exerciseId)?.primary ??
        [],
    );
    if (
      groups.some(
        (group) =>
          lastGroups.has(group) &&
          (Date.parse(session.date) - Date.parse(lastGroups.get(group)!)) /
            86400000 <
            2,
      )
    )
      return false;
    groups.forEach((group) => lastGroups.set(group, session.date));
    return true;
  });
  const plan: TrainingPlan = {
    id: crypto.randomUUID(),
    ownerId,
    version,
    createdAt: new Date().toISOString(),
    assessmentId,
    reason:
      version === 1 ? "Evaluación inicial" : "Reevaluación / cambio solicitado",
    methodology: hybrid ? "Híbrido alternado" : rules.methodology,
    reevaluateOn: plusDays(start, 28),
    sessions: recoveredSessions,
    approved: false,
    source: "local-rules",
    ruleVersion,
    notes: [
      "FITT-VP: frecuencia según disponibilidad; esfuerzo moderado y reserva técnica; carga desconocida sin kg sugeridos.",
      "Las sesiones no requieren fallo muscular. La progresión se revisa con datos y aprobación.",
      "Los días no programados son descanso; no se infiere recuperación adecuada por falta de registros.",
    ],
  };
  validatePlan(plan, draft);
  return plan;
}

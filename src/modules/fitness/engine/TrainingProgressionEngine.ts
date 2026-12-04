import type { Feedback } from "../domain/workspace";
import type { FitnessState } from "../domain/training";
import { localDate } from "../domain/training";
import { evaluateSafety } from "./TrainingSafetyEngine";
export function progressionAdvice(logs: Feedback[]) {
  const recent = logs.slice(-3);
  if (recent.some((item) => item.pain))
    return {
      rule: "pain-stop",
      text: "Hay dolor reportado. Suspende el ejercicio afectado y solicita valoración; no se propone aumentar carga.",
      increase: false,
    };
  if (recent.some((item) => item.fatigue >= 7 || item.recovered === "No"))
    return {
      rule: "review-recovery",
      text: "Revisa descanso y volumen antes de progresar. No hay incremento automático.",
      increase: false,
    };
  if (recent.length < 2)
    return {
      rule: "insufficient-data",
      text: "Faltan al menos dos registros completos de esfuerzo y recuperación para revisar progresión.",
      increase: false,
    };
  if (
    recent.every(
      (item) =>
        item.rpe <= 7 &&
        item.technique === "Controlada" &&
        item.recovered === "Sí",
    )
  )
    return {
      rule: "review-progress",
      text: "Puedes revisar una progresión con aprobación. El motor no impone kilogramos ni modifica el historial.",
      increase: false,
    };
  return {
    rule: "maintain-review",
    text: "Mantén el plan hasta revisar técnica, esfuerzo y recuperación.",
    increase: false,
  };
}
export function conservativeAdjustment(state: FitnessState) {
  const w = state.workspace!;
  const plan = w.plans.find((item) => item.id === w.activePlanId);
  const advice = progressionAdvice(w.feedback);
  if (
    !plan ||
    advice.rule !== "review-recovery" ||
    !evaluateSafety(w.draft).allowed
  )
    throw new Error(
      "No hay una reducción compatible para proponer. Si hay dolor, se requiere valoración; no se ajusta automáticamente.",
    );
  return {
    ...plan,
    id: crypto.randomUUID(),
    version: w.plans.length + 1,
    createdAt: new Date().toISOString(),
    reason:
      "Revisión conservadora de volumen por fatiga / recuperación reportada",
    approved: false,
    ruleVersion: "lifeos-local-2.0.review-recovery",
    sessions: plan.sessions.map((session) =>
      session.status !== "pending" || session.date < localDate()
        ? session
        : {
            ...session,
            exercises: session.exercises.map((item) => ({
              ...item,
              sets: Math.max(1, item.sets - 1),
              rpe: Math.min(item.rpe, 5),
            })),
          },
    ),
    notes: [
      ...plan.notes,
      "Propuesta local: una serie menos donde existan dos o más; objetivo de esfuerzo reducido. Sin aumentos de kg. Requiere aprobación.",
    ],
  };
}

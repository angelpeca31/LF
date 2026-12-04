import type { FitnessState } from "./training";
import { startSession, localDate } from "./training";
import { ExerciseLibrary } from "../data/exerciseLibrary";
import type { TrainingPlan } from "./workspace";
import { validatePlan } from "../engine/TrainingPlanValidator";
import { overlaps } from "../engine/TrainingScheduleEngine";
import { evaluateSafety } from "../engine/TrainingSafetyEngine";
import { weekday } from "./training";
import { assessmentInput } from "./assessmentInput";
export function approvePlan(
  state: FitnessState,
  plan: TrainingPlan,
): FitnessState {
  const w = state.workspace!;
  if (plan.ownerId !== w.ownerId || w.plans.some((item) => item.id === plan.id))
    throw new Error("Plan duplicado o de otro perfil.");
  const assessment = w.assessments.find(
    (item) => item.id === plan.assessmentId,
  );
  if (!assessment) throw new Error("Evaluación no encontrada.");
  if (assessmentInput(assessment.draft) !== assessmentInput(w.draft))
    throw new Error(
      "La evaluación cambió después de preparar el plan. Genera una nueva propuesta.",
    );
  if (!evaluateSafety(w.draft).allowed)
    throw new Error(
      "La información actual de seguridad no permite aprobar la propuesta. Revisa la evaluación.",
    );
  validatePlan(plan, assessment.draft);
  return {
    ...state,
    workspace: {
      ...w,
      plans: [...w.plans, { ...plan, approved: true }],
      activePlanId: plan.id,
      adjustments: [
        ...w.adjustments,
        {
          id: crypto.randomUUID(),
          createdAt: new Date().toISOString(),
          rule: plan.ruleVersion,
          reason: plan.reason,
          before: JSON.stringify(
            w.plans
              .find((item) => item.id === w.activePlanId)
              ?.sessions.map((item) => ({
                id: item.id,
                date: item.date,
                time: item.time,
                minutes: item.minutes,
                exercises: item.exercises,
              })) ?? "Sin plan",
          ),
          after: JSON.stringify(
            plan.sessions.map((item) => ({
              id: item.id,
              date: item.date,
              time: item.time,
              minutes: item.minutes,
              exercises: item.exercises,
            })),
          ),
          approved: true,
          dataIds: [
            plan.assessmentId,
            ...(plan.ruleVersion.includes("review-recovery")
              ? w.feedback.slice(-3).map((item) => item.id)
              : []),
          ],
        },
      ],
    },
  };
}
export function rescheduleSession(
  state: FitnessState,
  id: string,
  date: string,
  time: string,
  events: { date: string; time: string; minutes: number }[] = [],
): FitnessState {
  const w = state.workspace!;
  const plan = w.plans.find((item) => item.id === w.activePlanId);
  const session = plan?.sessions.find((item) => item.id === id);
  if (!plan || !session || session.status !== "pending")
    throw new Error("Solo se reprograman sesiones pendientes.");
  if (state.sessions.some((item) => item.planSessionId === id))
    throw new Error("Una sesión iniciada no se reprograma.");
  if (
    date < localDate() ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)
  )
    throw new Error("Fecha u hora inválida.");
  if (
    Number.isNaN(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date
  )
    throw new Error("Fecha inválida.");
  if (
    overlaps(date, time, session.minutes, [
      ...plan.sessions.filter(
        (item) => item.id !== id && item.status !== "skipped",
      ),
      ...events,
    ])
  )
    throw new Error("Existe un conflicto de horario con otra actividad.");
  const availability = w.draft.availability.find(
    (day) => day.day === weekday(date) && day.enabled,
  );
  if (
    !availability ||
    session.minutes + session.extraMinutes > availability.minutes
  )
    throw new Error(
      "El nuevo día no tiene disponibilidad suficiente. Ajusta primero tu evaluación.",
    );
  if (
    Number(time.slice(0, 2)) * 60 + Number(time.slice(3)) + session.minutes >
    1440
  )
    throw new Error("La sesión no puede cruzar medianoche.");
  const updated = {
    ...plan,
    id: crypto.randomUUID(),
    version: w.plans.length + 1,
    createdAt: new Date().toISOString(),
    reason: "Reprogramación aprobada",
    sessions: plan.sessions.map((item) =>
      item.id === id ? { ...item, date, time } : item,
    ),
  };
  return {
    ...state,
    workspace: {
      ...w,
      plans: [...w.plans, updated],
      activePlanId: updated.id,
      adjustments: [
        ...w.adjustments,
        {
          id: crypto.randomUUID(),
          createdAt: new Date().toISOString(),
          rule: "manual-reschedule",
          reason: "Cambio de fecha aprobado",
          before: `${session.date} ${session.time}`,
          after: `${date} ${time}`,
          approved: true,
          dataIds: [id],
        },
      ],
    },
  };
}
export function startPlanned(state: FitnessState, id: string): FitnessState {
  const w = state.workspace!;
  const safety = evaluateSafety(w.draft);
  if (!safety.allowed) throw new Error(safety.reasons.join(" "));
  const plan = w.plans.find((item) => item.id === w.activePlanId);
  const planned = plan?.sessions.find((item) => item.id === id);
  const assessment = w.assessments.find(
    (item) => item.id === plan?.assessmentId,
  );
  if (
    !plan?.approved ||
    !assessment ||
    assessmentInput(assessment.draft) !== assessmentInput(w.draft)
  )
    throw new Error(
      "La información del plan cambió o falta su evaluación aprobada. Prepara y revisa una nueva propuesta antes de iniciar.",
    );
  if (!planned || planned.status !== "pending" || planned.date !== localDate())
    throw new Error("Solo se inicia una sesión pendiente programada para hoy.");
  if (planned.modality !== "Fuerza")
    throw new Error(
      "Usa Registrar actividad para sesiones cardiovasculares o de movilidad.",
    );
  if (state.sessions.some((item) => item.planSessionId === id))
    throw new Error("La sesión ya tiene un registro.");
  const routine = {
    id: `generated-${id}`,
    name: planned.title,
    exercises: planned.exercises.map((item, index) => ({
      id: `${id}-${index}`,
      exerciseId: item.exerciseId,
      sets: item.sets,
      reps: item.reps,
      weight: item.load ?? 0,
      rest: item.rest,
    })),
  };
  const next = startSession(
    {
      ...state,
      routines: [
        ...state.routines.filter((item) => item.id !== routine.id),
        routine,
      ],
    },
    routine.id,
  );
  return {
    ...next,
    sessions: next.sessions.map((item, index) =>
      index !== next.sessions.length - 1
        ? item
        : {
            ...item,
            ownerId: w.ownerId,
            planSessionId: id,
            createdAt: new Date().toISOString(),
            timerStartedAt: Date.now(),
            elapsedMs: 0,
            paused: false,
            exercises: item.exercises.map((exercise, i) => ({
              ...exercise,
              sets: exercise.sets.map((set) => ({
                ...set,
                loadKnown: planned.exercises[i].load !== null,
                targetRir: planned.exercises[i].rir,
                targetRpe: planned.exercises[i].rpe,
              })),
            })),
          },
    ),
  };
}
export function replaceSessionExercise(
  state: FitnessState,
  sessionId: string,
  exerciseId: string,
  replacementId: string,
): FitnessState {
  const session = state.sessions.find(
    (item) => item.id === sessionId && item.status === "active",
  );
  const row = session?.exercises.find((item) => item.id === exerciseId);
  const source =
    row && ExerciseLibrary.find((item) => item.id === row.exerciseId);
  if (
    !row ||
    !source ||
    !source.alternatives.includes(replacementId) ||
    row.sets.some((set) => set.done)
  )
    throw new Error(
      "Solo se sustituye antes de registrar series y por una alternativa de la biblioteca.",
    );
  const alternative = ExerciseLibrary.find((item) => item.id === replacementId);
  const availability = state.workspace?.draft.availability.find(
    (day) =>
      day.day ===
      ((new Date(`${session!.date}T12:00:00Z`).getUTCDay() + 6) % 7) + 1,
  );
  if (
    !alternative ||
    !availability ||
    !alternative.equipment.every(
      (item) =>
        item === "Peso corporal" || availability.equipment.includes(item),
    )
  )
    throw new Error("La alternativa no es compatible con el equipo del día.");
  return {
    ...state,
    sessions: state.sessions.map((item) =>
      item.id === sessionId
        ? {
            ...item,
            exercises: item.exercises.map((exercise) =>
              exercise.id === exerciseId
                ? {
                    ...exercise,
                    exerciseId: replacementId,
                    sets: exercise.sets.map((set) => ({
                      ...set,
                      weight: 0,
                      loadKnown: alternative.equipment.every(
                        (item) => item === "Peso corporal",
                      ),
                    })),
                  }
                : exercise,
            ),
          }
        : item,
    ),
  };
}

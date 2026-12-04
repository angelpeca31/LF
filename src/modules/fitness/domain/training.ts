import type { Workspace } from "./workspace";
import { ExerciseLibrary } from "../data/exerciseLibrary";
export const exerciseCatalog = ExerciseLibrary.map((item) => ({
  id: item.id,
  name: item.name,
  group: item.primary[0],
}));
export interface Exercise {
  id: string;
  exerciseId: string;
  sets: number;
  reps: number;
  weight: number;
  rest: number;
}
export interface Routine {
  id: string;
  name: string;
  exercises: Exercise[];
}
export interface Preferences {
  goal: "Fuerza" | "Constancia" | "Condición física";
  level: "Principiante" | "Intermedio" | "Avanzado";
  equipment: "Peso corporal" | "Mancuernas" | "Gimnasio";
  days: number[];
  minutes: number;
  time: string;
  routineId: string;
}
export interface LoggedSet {
  reps: number;
  weight: number;
  done: boolean;
  rpe?: number;
  rir?: number;
  pain?: boolean;
  note?: string;
  loadKnown?: boolean;
  targetRpe?: number;
  targetRir?: number;
}
export interface SessionExercise {
  id: string;
  exerciseId: string;
  rest: number;
  sets: LoggedSet[];
  skipped?: boolean;
  skipReason?: string;
  notes?: string;
  setDrafts?: Record<number, SetDraft>;
  targets?: { reps: number; weight: number }[];
}
export interface SetDraft {
  reps: string;
  weight: string;
  rpe: string;
  rir: string;
  note: string;
}
export interface Session {
  id: string;
  routineId: string;
  routineName: string;
  date: string;
  status: "active" | "completed";
  exercises: SessionExercise[];
  minutes: number;
  ownerId?: string;
  planSessionId?: string;
  createdAt?: string;
  updatedAt?: string;
  timerStartedAt?: number;
  elapsedMs?: number;
  paused?: boolean;
  restUntil?: number;
  restTimer?: {
    duration: number;
    autoStart: boolean;
    remainingMs?: number;
    endedAt?: number;
  };
  notes?: string;
}
export interface FitnessState {
  workspace?: Workspace;
  preferences: Preferences;
  routines: Routine[];
  sessions: Session[];
}
export function localDate() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Mexico_City",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
export function weekday(date: string) {
  return ((new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7) + 1;
}
export function exerciseName(id: string) {
  return exerciseCatalog.find((item) => item.id === id)?.name ?? "Ejercicio";
}
const integer = (value: number, min: number, max: number) =>
  Number.isInteger(value) && value >= min && value <= max;
function checkLoad(reps: number, weight: number) {
  if (
    !integer(reps, 1, 100) ||
    !Number.isFinite(weight) ||
    weight < 0 ||
    weight > 500 ||
    !Number.isInteger(weight * 2)
  )
    throw new Error(
      "Usa 1–100 repeticiones y una carga de 0–500 kg en pasos de 0.5 kg.",
    );
}
export function validateRoutine(routine: Routine) {
  if (
    !routine.name.trim() ||
    routine.name.length > 40 ||
    routine.exercises.length < 1 ||
    routine.exercises.length > 12
  )
    throw new Error(
      "La rutina necesita un nombre de hasta 40 caracteres y entre 1 y 12 ejercicios.",
    );
  const ids = new Set<string>();
  const exercises = new Set<string>();
  for (const item of routine.exercises) {
    if (!item.id || ids.has(item.id) || exercises.has(item.exerciseId))
      throw new Error("No repitas ejercicios en una rutina.");
    ids.add(item.id);
    exercises.add(item.exerciseId);
    if (
      !exerciseCatalog.some((exercise) => exercise.id === item.exerciseId) ||
      !integer(item.sets, 1, 10) ||
      !integer(item.rest, 0, 300)
    )
      throw new Error(
        "Selecciona un ejercicio válido, 1–10 series y descanso de 0–300 segundos.",
      );
    checkLoad(item.reps, item.weight);
  }
}
export function validatePreferences(
  preferences: Preferences,
  routines: Routine[],
) {
  if (
    !["Fuerza", "Constancia", "Condición física"].includes(preferences.goal) ||
    !["Principiante", "Intermedio", "Avanzado"].includes(preferences.level) ||
    !["Peso corporal", "Mancuernas", "Gimnasio"].includes(
      preferences.equipment,
    ) ||
    !integer(preferences.minutes, 10, 180) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(preferences.time) ||
    !routines.some((item) => item.id === preferences.routineId)
  )
    throw new Error(
      "Revisa objetivo, nivel, equipo, duración, horario y rutina del plan.",
    );
  if (
    !preferences.days.length ||
    preferences.days.some((day) => !integer(day, 1, 7)) ||
    new Set(preferences.days).size !== preferences.days.length
  )
    throw new Error(
      "Selecciona al menos un día de entrenamiento, sin duplicados.",
    );
}
export function startSession(
  state: FitnessState,
  routineId: string,
  date = localDate(),
  id: string = crypto.randomUUID(),
): FitnessState {
  if (state.sessions.some((item) => item.status === "active"))
    throw new Error(
      "Termina o descarta la sesión en curso antes de iniciar otra.",
    );
  const routine = state.routines.find((item) => item.id === routineId);
  if (!routine) throw new Error("La rutina ya no existe.");
  validateRoutine(routine);
  return {
    ...state,
    sessions: [
      ...state.sessions,
      {
        id,
        routineId,
        routineName: routine.name,
        date,
        status: "active",
        minutes: 0,
        exercises: routine.exercises.map((item) => ({
          id: item.id,
          exerciseId: item.exerciseId,
          rest: item.rest,
          sets: Array.from({ length: item.sets }, () => ({
            reps: item.reps,
            weight: item.weight,
            done: false,
          })),
        })),
      },
    ],
  };
}
export function updateSet(
  state: FitnessState,
  sessionId: string,
  exerciseId: string,
  index: number,
  patch: Partial<LoggedSet>,
): FitnessState {
  const session = state.sessions.find((item) => item.id === sessionId);
  if (!session || session.status !== "active")
    throw new Error("Solo se puede editar una sesión en curso.");
  const exercise = session.exercises.find((item) => item.id === exerciseId);
  if (!exercise || !exercise.sets[index])
    throw new Error("No se encontró la serie.");
  const updated = { ...exercise.sets[index], ...patch };
  if (session.paused)
    throw new Error("Reanuda la sesión antes de registrar series.");
  if (exercise.skipped) throw new Error("Este ejercicio fue omitido.");
  if (updated.pain && updated.done)
    throw new Error(
      "Interrumpe el ejercicio si hay dolor; utiliza Omitir y registra la molestia.",
    );
  if (
    updated.rpe !== undefined &&
    (!Number.isFinite(updated.rpe) || updated.rpe < 0 || updated.rpe > 10)
  )
    throw new Error("RPE debe estar entre 0 y 10.");
  if (
    updated.rir !== undefined &&
    (!Number.isInteger(updated.rir) || updated.rir < 0 || updated.rir > 10)
  )
    throw new Error("RIR debe estar entre 0 y 10.");
  checkLoad(updated.reps, updated.weight);
  if (typeof updated.done !== "boolean")
    throw new Error("Estado de serie inválido.");
  return {
    ...state,
    sessions: state.sessions.map((item) =>
      item.id !== sessionId
        ? item
        : {
            ...item,
            exercises: item.exercises.map((row) =>
              row.id !== exerciseId
                ? row
                : {
                    ...row,
                    sets: row.sets.map((set, i) =>
                      i === index ? updated : set,
                    ),
                  },
            ),
          },
    ),
  };
}
export function sessionProgress(session: Session) {
  const sets = session.exercises
    .filter((item) => !item.skipped)
    .flatMap((item) => item.sets);
  return { done: sets.filter((item) => item.done).length, total: sets.length };
}
export function finishSession(
  state: FitnessState,
  id: string,
  minutes: number,
): FitnessState {
  const session = state.sessions.find((item) => item.id === id);
  if (!session || session.status !== "active")
    throw new Error("No hay una sesión activa para finalizar.");
  if (session.paused)
    throw new Error("Reanuda o descarta la sesión antes de finalizar.");
  const progress = sessionProgress(session);
  if (!progress.total || progress.done !== progress.total)
    throw new Error("Completa todas las series antes de finalizar la sesión.");
  if (!integer(minutes, 1, 600))
    throw new Error("Registra una duración de 1 a 600 minutos.");
  return {
    ...state,
    sessions: state.sessions.map((item) =>
      item.id === id ? { ...item, status: "completed", minutes } : item,
    ),
  };
}
export function saveRoutine(
  state: FitnessState,
  routine: Routine,
): FitnessState {
  validateRoutine(routine);
  return {
    ...state,
    routines: state.routines.some((item) => item.id === routine.id)
      ? state.routines.map((item) => (item.id === routine.id ? routine : item))
      : [...state.routines, routine],
  };
}
export function deleteRoutine(state: FitnessState, id: string): FitnessState {
  if (state.preferences.routineId === id)
    throw new Error("Cambia la rutina del plan semanal antes de eliminarla.");
  if (
    state.sessions.some(
      (item) => item.status === "active" && item.routineId === id,
    )
  )
    throw new Error("No se puede eliminar la rutina de una sesión activa.");
  return {
    ...state,
    routines: state.routines.filter((item) => item.id !== id),
  };
}
export function sessionVolume(session: Session) {
  return session.exercises.reduce(
    (sum, item) =>
      sum +
      item.sets
        .filter((set) => set.done)
        .reduce((value, set) => value + set.reps * set.weight, 0),
    0,
  );
}
export function dailyTraining(state: FitnessState, date = localDate()) {
  const completed = state.sessions.filter(
    (item) => item.date === date && item.status === "completed",
  );
  const active = state.sessions.find(
    (item) => item.date === date && item.status === "active",
  );
  const scheduled = state.preferences.days.includes(weekday(date));
  const plan = state.workspace?.plans.find(
    (item) => item.id === state.workspace?.activePlanId,
  );
  const planned =
    plan?.sessions.filter(
      (item) => item.date === date && item.status !== "skipped",
    ) ?? [];
  const cardio =
    state.workspace?.cardio.filter((item) => item.date === date) ?? [];
  const scheduledToday = plan ? planned.length > 0 : scheduled;
  return {
    scheduled: scheduledToday,
    completed: completed.length + cardio.length,
    active,
    recordedRoutineName:
      active?.routineName ??
      completed.at(-1)?.routineName ??
      cardio.at(-1)?.modality ??
      planned[0]?.title,
    time: planned[0]?.time ?? state.preferences.time,
    routine: state.routines.find(
      (item) => item.id === state.preferences.routineId,
    ),
    target:
      scheduledToday || active || completed.length || cardio.length ? 1 : 0,
  };
}
export function trainingStats(state: FitnessState) {
  const completed = state.sessions.filter(
    (item) => item.status === "completed",
  );
  return {
    count: completed.length,
    minutes: completed.reduce((sum, item) => sum + item.minutes, 0),
    volume: completed.reduce((sum, item) => sum + sessionVolume(item), 0),
  };
}
export function exerciseProgress(state: FitnessState, exerciseId: string) {
  return state.sessions
    .filter((item) => item.status === "completed")
    .map((session, index) => ({ session, index }))
    .sort(
      (a, b) =>
        a.session.date.localeCompare(b.session.date) || a.index - b.index,
    )
    .flatMap(({ session }) => {
      const sets = session.exercises
        .filter((item) => item.exerciseId === exerciseId)
        .flatMap((item) => item.sets)
        .filter((set) => set.done);
      return sets.length
        ? [
            {
              id: session.id,
              date: session.date,
              maxWeight: Math.max(...sets.map((set) => set.weight)),
              reps: sets.reduce((sum, set) => sum + set.reps, 0),
            },
          ]
        : [];
    });
}

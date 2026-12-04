import {
  updateSet,
  type FitnessState,
  type LoggedSet,
  type Session,
  type SessionExercise,
  type SetDraft,
} from "./training";
import { replaceSessionExercise } from "./planActions";
export function setDraft(exercise: SessionExercise, index: number): SetDraft {
  const s = exercise.sets[index];
  return (
    exercise.setDrafts?.[index] ?? {
      reps: String(s.reps),
      weight: s.loadKnown === false ? "" : String(s.weight),
      rpe: s.rpe === undefined ? "" : String(s.rpe),
      rir: s.rir === undefined ? "" : String(s.rir),
      note: s.note ?? "",
    }
  );
}
export function patchActive(
  state: FitnessState,
  id: string,
  change: (s: Session) => Session,
): FitnessState {
  const s = state.sessions.find((s) => s.id === id);
  if (!s || s.status !== "active") throw new Error("No hay una sesión activa.");
  return {
    ...state,
    sessions: state.sessions.map((s) => (s.id === id ? change(s) : s)),
  };
}
export function saveSetDraft(
  state: FitnessState,
  id: string,
  exerciseId: string,
  index: number,
  patch: Partial<SetDraft>,
) {
  return patchActive(state, id, (s) => {
    if (s.paused) throw new Error("Reanuda la sesión antes de editar.");
    return {
      ...s,
      exercises: s.exercises.map((e) => {
        if (e.id !== exerciseId) return e;
        if (e.skipped || !e.sets[index])
          throw new Error("La serie no se puede editar.");
        const draft = { ...setDraft(e, index), ...patch };
        return {
          ...e,
          targets:
            e.targets ??
            e.sets.map((s) => ({ reps: s.reps, weight: s.weight })),
          setDrafts: { ...e.setDrafts, [index]: draft },
          sets: e.sets.map((set, i) =>
            i === index && set.done && patch.note !== undefined
              ? { ...set, note: patch.note }
              : set,
          ),
        };
      }),
    };
  });
}
export function startRest(
  session: Session,
  seconds: number,
  now = Date.now(),
): Session {
  if (!Number.isInteger(seconds) || seconds < 0 || seconds > 1800)
    throw new Error("Usa un descanso de 0–1800 segundos.");
  return {
    ...session,
    restUntil: seconds > 0 ? now + seconds * 1000 : undefined,
    restTimer: {
      duration: seconds,
      autoStart: session.restTimer?.autoStart ?? false,
    },
  };
}
export function pauseRest(session: Session, now = Date.now()): Session {
  return {
    ...session,
    restUntil: undefined,
    restTimer: {
      duration: session.restTimer?.duration ?? 60,
      autoStart: session.restTimer?.autoStart ?? false,
      remainingMs: Math.max(0, (session.restUntil ?? now) - now),
    },
  };
}
export function resumeRest(session: Session, now = Date.now()): Session {
  const remaining = session.restTimer?.remainingMs ?? 0;
  return {
    ...session,
    restUntil: remaining > 0 ? now + remaining : undefined,
    restTimer: { ...session.restTimer!, remainingMs: undefined },
  };
}
export function expireRest(
  state: FitnessState,
  id: string,
  deadline: number,
  now = Date.now(),
) {
  const s = state.sessions.find((s) => s.id === id);
  if (!s || s.status !== "active" || s.restUntil !== deadline || now < deadline)
    return state;
  return patchActive(state, id, (s) => ({
    ...s,
    restUntil: undefined,
    restTimer: {
      duration: s.restTimer?.duration ?? 60,
      autoStart: s.restTimer?.autoStart ?? false,
      endedAt: deadline,
    },
  }));
}
export function completeActiveSet(
  state: FitnessState,
  id: string,
  exerciseId: string,
  index: number,
  now = Date.now(),
) {
  const session = state.sessions.find((s) => s.id === id),
    exercise = session?.exercises.find((e) => e.id === exerciseId),
    set = exercise?.sets[index];
  if (!session || !exercise || !set)
    throw new Error("No se encontró la serie.");
  if (set.done) return state; // idempotente: no duplica registros ni reinicia descanso.
  const draft = setDraft(exercise, index);
  if (!draft.reps.trim() || !draft.weight.trim())
    throw new Error(
      "Completa repeticiones y carga externa; usa 0 para peso corporal.",
    );
  const snapshot = patchActive(state, id, (s) => ({
    ...s,
    exercises: s.exercises.map((e) =>
      e.id === exerciseId
        ? {
            ...e,
            targets:
              e.targets ??
              e.sets.map((set) => ({ reps: set.reps, weight: set.weight })),
          }
        : e,
    ),
  }));
  const next = updateSet(snapshot, id, exerciseId, index, {
    reps: Number(draft.reps),
    weight: Number(draft.weight),
    rpe: draft.rpe.trim() === "" ? undefined : Number(draft.rpe),
    rir: draft.rir.trim() === "" ? undefined : Number(draft.rir),
    note: draft.note,
    loadKnown: true,
    done: true,
  });
  return session.restTimer?.autoStart
    ? patchActive(next, id, (s) => startRest(s, exercise.rest, now))
    : next;
}
export function previousExercise(
  sessions: Session[],
  current: Session,
  id: string,
) {
  return sessions
    .filter(
      (s) =>
        s.id !== current.id &&
        s.status === "completed" &&
        s.date <= current.date,
    )
    .map((s, index) => ({ s, index }))
    .sort(
      (a, b) =>
        b.s.date.localeCompare(a.s.date) ||
        (b.s.createdAt ?? "").localeCompare(a.s.createdAt ?? "") ||
        b.index - a.index,
    )
    .map(({ s }) => ({
      date: s.date,
      exercise: s.exercises.find(
        (e) =>
          e.exerciseId === id && !e.skipped && e.sets.some((set) => set.done),
      ),
    }))
    .find((item) => item.exercise);
}
export function previousSetLabel(set: LoggedSet | undefined) {
  if (!set?.done) return "Sin registro";
  return `${set.reps} reps · ${set.loadKnown === false ? "carga sin registrar" : `${set.weight} kg`}${set.rpe === undefined ? "" : ` · RPE ${set.rpe}`}${set.rir === undefined ? "" : ` · RIR ${set.rir}`}`;
}
export function replaceActiveExercise(
  state: FitnessState,
  id: string,
  exerciseId: string,
  replacement: string,
) {
  const session = state.sessions.find((s) => s.id === id),
    row = session?.exercises.find((e) => e.id === exerciseId);
  if (!row || session?.paused || row.skipped)
    throw new Error("Reanuda un ejercicio disponible antes de sustituir.");
  const next = replaceSessionExercise(state, id, exerciseId, replacement);
  return patchActive(next, id, (s) => ({
    ...s,
    exercises: s.exercises.map((e) =>
      e.id === exerciseId
        ? {
            ...e,
            sets: row.sets,
            targets:
              row.targets ??
              row.sets.map((set) => ({ reps: set.reps, weight: set.weight })),
            setDrafts: undefined,
          }
        : e,
    ),
  }));
}

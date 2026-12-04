import { useState, useEffect } from "react";
import { ExerciseLibrary } from "../data/exerciseLibrary";

import { ExerciseVisual, ExerciseTechnique } from "../animation/ExerciseVisual";
import { Panel, Progress, Dialog } from "../../../shared/components/Dashboard";
import { useFitness } from "../data/FitnessProvider";
import {
  exerciseName,
  updateSet,
  finishSession,
  sessionProgress,
} from "../domain/training";
import type { Session, SessionExercise, SetDraft } from "../domain/training";
import {
  completeActiveSet,
  replaceActiveExercise,
  patchActive,
  previousExercise,
  previousSetLabel,
  saveSetDraft,
  startRest,
} from "../domain/activeTraining";
import { CompactSetTable } from "./CompactSetTable";
import { SessionRestTimer } from "./SessionRestTimer";
import "./active-session.css";
export function ActiveSession({
  session,
  onEnd,
}: {
  session: Session;
  onEnd: (completed: boolean) => void;
}) {
  const { state, update, vault } = useFitness();
  const storageNote = vault.active
    ? "Cambios guardados automáticamente en tu perfil cifrado local."
    : "Guardado temporal al navegar. Habilita recuperación cifrada para conservarlo al cerrar el navegador.";
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const elapsed = Math.max(
    0,
    Math.floor(
      ((session.elapsedMs ?? 0) +
        (session.paused ? 0 : now - (session.timerStartedAt ?? now))) /
        1000,
    ),
  );
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState<"finish" | "discard" | null>(null);
  const [technique, setTechnique] = useState<string | null>(null);
  const [action, setAction] = useState<{
    kind: "pain" | "skip" | "replace" | "history";
    id: string;
  } | null>(null);
  const progress = sessionProgress(session);
  function change(fn: Parameters<typeof update>[0]) {
    try {
      update(fn);
      setError("");
    } catch (reason) {
      setError((reason as Error).message);
    }
  }
  function patchSession(patch: Partial<Session>) {
    change((p) => patchActive(p, session.id, (s) => ({ ...s, ...patch })));
  }
  function patchExercise(id: string, patch: Partial<SessionExercise>) {
    change((p) =>
      patchActive(p, session.id, (s) => ({
        ...s,
        exercises: s.exercises.map((e) =>
          e.id === id ? { ...e, ...patch } : e,
        ),
      })),
    );
  }
  const target = session.exercises.find((e) => e.id === action?.id);
  return (
    <Panel
      title="Entrenamiento activo"
      icon="fitness"
      className="fitness-active active-compact"
    >
      <header className="active-session-title">
        <div>
          <h3>{session.routineName}</h3>
          <p>
            {session.date} · {progress.done}/{progress.total} series
          </p>
        </div>
        <span className="status">
          {session.paused ? "En pausa" : "En curso"}
        </span>
      </header>
      <Progress
        value={progress.done}
        max={progress.total}
        label="Series completadas de la sesión"
      />
      <div className="active-session-toolbar">
        <strong aria-label="Tiempo transcurrido">
          {String(Math.floor(elapsed / 60)).padStart(2, "0")}:
          {String(elapsed % 60).padStart(2, "0")}
        </strong>
        <button
          type="button"
          onClick={() =>
            patchSession(
              session.paused
                ? { paused: false, timerStartedAt: Date.now() }
                : {
                    paused: true,
                    elapsedMs: elapsed * 1000,
                    timerStartedAt: Date.now(),
                  },
            )
          }
        >
          {session.paused ? "Reanudar sesión" : "Pausar sesión"}
        </button>
        <button
          type="button"
          className="pain-action"
          onClick={() =>
            setAction({
              kind: "pain",
              id:
                session.exercises.find((e) => !e.skipped)?.id ??
                session.exercises[0]?.id,
            })
          }
        >
          Registrar molestia
        </button>
        <small>
          {vault.active ? vault.status : "Guardado temporal automático"}
        </small>
      </div>
      <SessionRestTimer
        session={session}
        now={now}
        onPain={() =>
          setAction({
            kind: "pain",
            id:
              session.exercises.find((e) => !e.skipped)?.id ??
              session.exercises[0]?.id,
          })
        }
      />
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      {session.exercises.map((exercise) => {
        const definition = ExerciseLibrary.find(
            (e) => e.id === exercise.exerciseId,
          ),
          done = exercise.sets.filter((s) => s.done).length,
          previous = previousExercise(
            state.sessions,
            session,
            exercise.exerciseId,
          );
        const prescribed =
          state.workspace?.plans
            .flatMap((p) => p.sessions)
            .find((s) => s.id === session.planSessionId)
            ?.exercises.find((e) => e.exerciseId === exercise.exerciseId) ??
          state.routines
            .find((r) => r.id === session.routineId)
            ?.exercises.find((e) => e.exerciseId === exercise.exerciseId);
        const reps =
          exercise.targets?.[0]?.reps ??
          prescribed?.reps ??
          exercise.sets[0]?.reps;
        return (
          <section
            key={exercise.id}
            className={`active-exercise-card ${exercise.skipped ? "exercise-skipped" : ""}`}
            aria-label={exerciseName(exercise.exerciseId)}
          >
            <div className="active-exercise-overview">
              <button
                type="button"
                className="active-exercise-art"
                aria-label={`Ver técnica de ${exerciseName(exercise.exerciseId)}`}
                onClick={() => setTechnique(exercise.exerciseId)}
              >
                <ExerciseVisual id={exercise.exerciseId} />
                <span className="technique-open">▷ Ver técnica</span>
              </button>
              <div className="active-exercise-summary">
                <h3>{exerciseName(exercise.exerciseId)}</h3>
                <p>{definition?.primary.join(" · ") ?? "Grupo por revisar"}</p>
                <div className="active-dose">
                  <span>
                    <strong>
                      {exercise.sets.length} × {reps}
                    </strong>{" "}
                    series × reps objetivo
                  </span>
                  <span>
                    <strong>{exercise.rest} s</strong> descanso
                  </span>
                </div>
                <Progress
                  value={done}
                  max={exercise.sets.length}
                  label={`Cumplimiento de ${exerciseName(exercise.exerciseId)}`}
                />
                <small>
                  {done}/{exercise.sets.length} series completadas
                </small>
                {previous ? (
                  <p className="last-training">
                    Anterior · {previous.date}:{" "}
                    {previousSetLabel(
                      previous.exercise?.sets.find((s) => s.done),
                    )}
                  </p>
                ) : (
                  <p className="last-training">
                    Sin entrenamiento anterior registrado
                  </p>
                )}
              </div>
            </div>
            <div className="active-exercise-actions">
              <button
                type="button"
                onClick={() => setTechnique(exercise.exerciseId)}
              >
                Técnica
              </button>
              <button
                type="button"
                disabled={
                  session.paused ||
                  exercise.skipped ||
                  exercise.sets.some((s) => s.done)
                }
                onClick={() => setAction({ kind: "replace", id: exercise.id })}
              >
                Sustituir
              </button>
              <button
                type="button"
                className="pain-action"
                onClick={() => setAction({ kind: "pain", id: exercise.id })}
              >
                Molestia
              </button>
              <button
                type="button"
                disabled={exercise.skipped}
                onClick={() => setAction({ kind: "skip", id: exercise.id })}
              >
                Omitir
              </button>
              <button
                type="button"
                onClick={() => setAction({ kind: "history", id: exercise.id })}
              >
                Historial
              </button>
              <button
                type="button"
                onClick={() =>
                  change((p) =>
                    patchActive(p, session.id, (s) =>
                      startRest(s, exercise.rest),
                    ),
                  )
                }
              >
                Descansar {exercise.rest} s
              </button>
            </div>
            {exercise.skipped ? (
              <p className="notice">Omitido: {exercise.skipReason}</p>
            ) : (
              <CompactSetTable
                exercise={exercise}
                paused={!!session.paused}
                previous={previous?.exercise?.sets}
                onDraft={(index: number, patch: Partial<SetDraft>) =>
                  change((p) =>
                    saveSetDraft(p, session.id, exercise.id, index, patch),
                  )
                }
                onComplete={(index) =>
                  change((p) =>
                    completeActiveSet(p, session.id, exercise.id, index),
                  )
                }
                onUndo={(index) =>
                  change((p) =>
                    updateSet(p, session.id, exercise.id, index, {
                      done: false,
                    }),
                  )
                }
              />
            )}
            <details className="exercise-notes">
              <summary>
                Observaciones del ejercicio
                {exercise.notes ? " · guardadas" : ""}
              </summary>
              <label>
                Observaciones de {exerciseName(exercise.exerciseId)}
                <textarea
                  maxLength={500}
                  value={exercise.notes ?? ""}
                  onChange={(e) =>
                    patchExercise(exercise.id, { notes: e.target.value })
                  }
                />
              </label>
            </details>
          </section>
        );
      })}
      <div className="fitness-actions">
        <button
          type="button"
          className="primary-button"
          disabled={
            !progress.total ||
            progress.done !== progress.total ||
            session.paused
          }
          onClick={() => setDialog("finish")}
        >
          Finalizar sesión
        </button>
        <button
          type="button"
          className="text-link destructive"
          onClick={() => setDialog("discard")}
        >
          Descartar sesión
        </button>
      </div>
      {technique && (
        <Dialog
          title={`Técnica · ${exerciseName(technique)}`}
          note="Tu sesión y el temporizador continúan. Puedes cerrar esta vista para seguir registrando."
          className="active-technique-dialog"
          onClose={() => setTechnique(null)}
        >
          {session.restTimer?.endedAt && (
            <p role="status" className="notice">
              Descanso terminado. Tu sesión sigue en curso.
            </p>
          )}
          <ExerciseTechnique id={technique} />
        </Dialog>
      )}
      {action && target && (
        <Dialog
          title={`${{ pain: "Registrar molestia", skip: "Omitir ejercicio", replace: "Sustituir ejercicio", history: "Historial" }[action.kind]} · ${exerciseName(target.exerciseId)}`}
          note={storageNote}
          onClose={() => setAction(null)}
        >
          {action.kind === "history" ? (
            <>
              {state.sessions
                .filter((s) => s.status === "completed" && s.id !== session.id)
                .sort((a, b) => b.date.localeCompare(a.date))
                .flatMap((s) =>
                  s.exercises
                    .filter(
                      (e) =>
                        e.exerciseId === target.exerciseId &&
                        e.sets.some((set) => set.done),
                    )
                    .map((e) => (
                      <article key={`${s.id}-${e.id}`}>
                        <h3>{s.date}</h3>
                        {e.sets.map((set, i) =>
                          set.done ? (
                            <p key={i}>
                              Serie {i + 1}: {previousSetLabel(set)}
                              {set.note ? ` · ${set.note}` : ""}
                            </p>
                          ) : null,
                        )}
                        {e.notes && <p>{e.notes}</p>}
                      </article>
                    )),
                )}
              {!previousExercise(
                state.sessions,
                session,
                target.exerciseId,
              ) && <p>Sin registros anteriores completados.</p>}
            </>
          ) : action.kind === "replace" ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                const id = String(
                  new FormData(event.currentTarget).get("alternative"),
                );
                try {
                  update((p) =>
                    replaceActiveExercise(p, session.id, target.id, id),
                  );
                  setAction(null);
                  setError("");
                } catch (reason) {
                  setError((reason as Error).message);
                }
              }}
            >
              <label>
                Alternativa
                <select name="alternative" required defaultValue="">
                  <option value="" disabled>
                    Selecciona una alternativa
                  </option>
                  {ExerciseLibrary.find(
                    (e) => e.id === target.exerciseId,
                  )?.alternatives.map((id) => (
                    <option key={id} value={id}>
                      {exerciseName(id)}
                    </option>
                  ))}
                </select>
              </label>
              <p>
                Se conservan las series, cargas y descansos prescritos. Revisa
                su adecuación al nuevo ejercicio. Se limpiará el borrador de
                series sin completar; las notas generales se conservan.
              </p>
              <button type="submit" className="primary-button">
                Aplicar sustitución
              </button>
            </form>
          ) : (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                const data = new FormData(event.currentTarget),
                  pain = action.kind === "pain",
                  reason = pain
                    ? "Molestia o dolor"
                    : String(data.get("reason")),
                  notes = String(data.get("notes") ?? "");
                change((p) =>
                  patchActive(
                    {
                      ...p,
                      workspace: pain
                        ? {
                            ...p.workspace!,
                            draft: {
                              ...p.workspace!.draft,
                              answers: {
                                ...p.workspace!.draft.answers,
                                P26: "Sí",
                              },
                              updatedAt: new Date().toISOString(),
                            },
                          }
                        : p.workspace,
                    },
                    session.id,
                    (s) => ({
                      ...s,
                      exercises: s.exercises.map((e) =>
                        e.id === target.id
                          ? {
                              ...e,
                              skipped: true,
                              skipReason: reason,
                              notes: [e.notes, notes]
                                .filter(Boolean)
                                .join("\n"),
                              sets: e.sets.map((set) =>
                                !set.done && pain
                                  ? { ...set, pain: true }
                                  : set,
                              ),
                            }
                          : e,
                      ),
                    }),
                  ),
                );
                setAction(null);
              }}
            >
              {action.kind === "pain" && (
                <label>
                  Ejercicio
                  <select
                    value={action.id}
                    onChange={(event) =>
                      setAction({ kind: "pain", id: event.target.value })
                    }
                  >
                    {session.exercises.map((e) => (
                      <option key={e.id} value={e.id}>
                        {exerciseName(e.exerciseId)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {action.kind === "skip" && (
                <label>
                  Motivo
                  <select name="reason">
                    <option>Tiempo insuficiente</option>
                    <option>Sin equipo</option>
                    <option>Otro</option>
                  </select>
                </label>
              )}
              <label>
                {action.kind === "pain"
                  ? "Describe la molestia"
                  : "Observación"}
                <textarea name="notes" maxLength={500} />
              </label>
              {action.kind === "pain" && (
                <p className="notice">
                  Detén el ejercicio si hay dolor. Solicita orientación
                  profesional; no se sustituye automáticamente un ejercicio
                  doloroso.
                </p>
              )}
              <button type="submit" className="primary-button">
                {action.kind === "pain"
                  ? "Registrar y suspender ejercicio"
                  : "Confirmar omisión"}
              </button>
            </form>
          )}
          {error && (
            <p role="alert" className="form-error">
              {error}
            </p>
          )}
        </Dialog>
      )}
      {progress.done !== progress.total && (
        <p className="fine-print">
          Completa todas las series para habilitar la finalización.
        </p>
      )}
      {dialog && (
        <Dialog
          note={storageNote}
          title={
            dialog === "finish" ? "Finalizar entrenamiento" : "Descartar sesión"
          }
          onClose={() => {
            setDialog(null);
            setError("");
          }}
        >
          {dialog === "finish" ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                const minutes = Number(
                  new FormData(event.currentTarget).get("minutes"),
                );
                try {
                  update((previous) =>
                    finishSession(previous, session.id, minutes),
                  );
                  const data = new FormData(event.currentTarget);
                  const rpe = Number(data.get("feedbackRpe"));
                  const fatigue = Number(data.get("fatigue"));
                  const technique = String(data.get("technique"));
                  const recovered = String(data.get("recovered"));
                  update((previous) => ({
                    ...previous,
                    workspace: {
                      ...previous.workspace!,
                      feedback: [
                        ...previous.workspace!.feedback,
                        {
                          id: crypto.randomUUID(),
                          sessionId: session.id,
                          date: session.date,
                          rpe,
                          fatigue,
                          pain: false,
                          technique,
                          recovered,
                          notes: String(data.get("feedbackNotes") ?? ""),
                        },
                      ],
                    },
                  }));
                  onEnd(true);
                } catch (reason) {
                  setError((reason as Error).message);
                }
              }}
            >
              <label>
                Duración registrada (minutos)
                <input
                  type="number"
                  name="minutes"
                  min="1"
                  max="600"
                  required
                  placeholder="Ej. 35"
                />
              </label>
              <p className="fine-print">
                Confirma la duración que deseas registrar; el cronómetro es una
                referencia y no estima calorías.
              </p>
              <div className="form-columns">
                <label>
                  Esfuerzo global RPE (0–10)
                  <input
                    type="number"
                    name="feedbackRpe"
                    min="0"
                    max="10"
                    required
                  />
                </label>
                <label>
                  Fatiga (0–10)
                  <input
                    type="number"
                    name="fatigue"
                    min="0"
                    max="10"
                    required
                  />
                </label>
              </div>
              <label>
                Técnica reportada
                <select name="technique">
                  <option>No evaluada</option>
                  <option>Controlada</option>
                  <option>Con dificultades</option>
                  <option>No evaluada</option>
                </select>
              </label>
              <label>
                ¿Te sientes recuperado?
                <select name="recovered">
                  <option>No sé</option>
                  <option>Sí</option>
                  <option>No</option>
                </select>
              </label>
              <label>
                Notas
                <input name="feedbackNotes" maxLength={300} />
              </label>
              {error && (
                <p role="alert" className="form-error">
                  {error}
                </p>
              )}
              <button type="submit" className="primary-button">
                Guardar sesión completada
              </button>
            </form>
          ) : (
            <>
              <p>
                Se quitarán todas las series de esta sesión en curso. Las
                rutinas y el historial completado se conservan.
              </p>
              <button
                className="primary-button"
                onClick={() => {
                  update((previous) => ({
                    ...previous,
                    sessions: previous.sessions.filter(
                      (item) => item.id !== session.id,
                    ),
                  }));
                  onEnd(false);
                }}
              >
                Descartar esta sesión
              </button>
            </>
          )}
        </Dialog>
      )}
    </Panel>
  );
}

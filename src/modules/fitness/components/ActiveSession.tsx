import { useState } from "react";
import { Panel, Progress, Dialog } from "../../../shared/components/Dashboard";
import { useFitness } from "../data/FitnessProvider";
import {
  exerciseName,
  updateSet,
  finishSession,
  sessionProgress,
} from "../domain/training";
import type { LoggedSet, Session } from "../domain/training";
function SetRow({
  set,
  index,
  onSave,
  onUndo,
}: {
  set: LoggedSet;
  index: number;
  onSave: (reps: number, weight: number) => void;
  onUndo: () => void;
}) {
  return (
    <form
      className={`set-row ${set.done ? "set-done" : ""}`}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        onSave(Number(data.get("reps")), Number(data.get("weight")));
      }}
    >
      <span className="set-number">{index + 1}</span>
      <label>
        Reps
        <input
          type="number"
          name="reps"
          min="1"
          max="100"
          required
          readOnly={set.done}
          defaultValue={set.reps}
        />
      </label>
      <label>
        Kg externos
        <input
          type="number"
          name="weight"
          min="0"
          max="500"
          step="0.5"
          required
          readOnly={set.done}
          defaultValue={set.weight}
        />
      </label>
      {set.done ? (
        <button
          className="set-button done"
          type="button"
          onClick={onUndo}
          aria-label={`Desmarcar serie ${index + 1}`}
        >
          ✓ Completada
        </button>
      ) : (
        <button
          className="set-button"
          type="submit"
          aria-label={`Completar serie ${index + 1}`}
        >
          Completar
        </button>
      )}
    </form>
  );
}
export function ActiveSession({
  session,
  onEnd,
}: {
  session: Session;
  onEnd: (completed: boolean) => void;
}) {
  const { update } = useFitness();
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState<"finish" | "discard" | null>(null);
  const progress = sessionProgress(session);
  function change(action: Parameters<typeof update>[0]) {
    try {
      update(action);
      setError("");
    } catch (reason) {
      setError((reason as Error).message);
    }
  }
  return (
    <Panel title="Tu sesión en curso" icon="fitness" className="fitness-active">
      <div className="active-session-title">
        <div>
          <h3>{session.routineName}</h3>
          <p>
            {session.date} · {progress.done} de {progress.total} series
            completadas
          </p>
        </div>
        <span className="status">En curso</span>
      </div>
      <Progress
        value={progress.done}
        max={progress.total}
        label="Series completadas de la sesión"
      />
      <p className="fine-print">
        Registra las repeticiones y carga del ejemplo y completa cada serie. El
        descanso indicado es una referencia, sin temporizador automático.
      </p>
      {session.exercises.map((exercise) => (
        <section className="session-exercise" key={exercise.id}>
          <div className="session-exercise-heading">
            <h3>{exerciseName(exercise.exerciseId)}</h3>
            <span>
              {exercise.rest} s de descanso ·{" "}
              {exercise.sets.every((set) => set.done)
                ? "Ejercicio completado"
                : `${exercise.sets.filter((set) => set.done).length}/${exercise.sets.length} series`}
            </span>
          </div>
          {exercise.sets.map((set, index) => (
            <SetRow
              key={`${exercise.id}-${index}-${set.done}`}
              set={set}
              index={index}
              onSave={(reps, weight) =>
                change((previous) =>
                  updateSet(previous, session.id, exercise.id, index, {
                    reps,
                    weight,
                    done: true,
                  }),
                )
              }
              onUndo={() =>
                change((previous) =>
                  updateSet(previous, session.id, exercise.id, index, {
                    done: false,
                  }),
                )
              }
            />
          ))}
        </section>
      ))}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <div className="fitness-actions">
        <button
          className="primary-button"
          disabled={progress.done !== progress.total}
          onClick={() => setDialog("finish")}
        >
          Finalizar sesión
        </button>
        <button
          className="text-link destructive"
          onClick={() => setDialog("discard")}
        >
          Descartar sesión
        </button>
      </div>
      {progress.done !== progress.total && (
        <p className="fine-print">
          Completa todas las series para habilitar la finalización.
        </p>
      )}
      {dialog && (
        <Dialog
          title={
            dialog === "finish"
              ? "Finalizar entrenamiento"
              : "Descartar sesión de ejemplo"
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
                Registra una duración de demostración. No se mide
                automáticamente ni se estiman calorías.
              </p>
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

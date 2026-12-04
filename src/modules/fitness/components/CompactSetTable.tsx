import { Fragment } from "react";
import {
  exerciseName,
  type SessionExercise,
  type SetDraft,
} from "../domain/training";
import { setDraft, previousSetLabel } from "../domain/activeTraining";
import type { LoggedSet } from "../domain/training";
export function CompactSetTable({
  exercise,
  paused,
  previous,
  onDraft,
  onComplete,
  onUndo,
}: {
  exercise: SessionExercise;
  paused: boolean;
  previous?: LoggedSet[];
  onDraft: (index: number, patch: Partial<SetDraft>) => void;
  onComplete: (index: number) => void;
  onUndo: (index: number) => void;
}) {
  return (
    <div className="compact-set-scroll">
      <table className="compact-set-table">
        <caption>
          Series de {exerciseName(exercise.exerciseId)} · carga externa; 0 kg
          para peso corporal
        </caption>
        <thead>
          <tr>
            <th scope="col">Serie</th>
            <th scope="col">Reps</th>
            <th scope="col">Kg</th>
            <th scope="col">RPE</th>
            <th scope="col">RIR</th>
            <th scope="col">Estado</th>
          </tr>
        </thead>
        <tbody>
          {exercise.sets.map((set, index) => {
            const draft = setDraft(exercise, index);
            return (
              <Fragment key={index}>
                <tr className={set.done ? "series-completed" : ""}>
                  <th scope="row">{index + 1}</th>
                  {(["reps", "weight", "rpe", "rir"] as const).map((field) => (
                    <td key={field}>
                      <input
                        aria-label={`${{ reps: "Repeticiones", weight: "Carga externa en kg", rpe: "RPE", rir: "RIR" }[field]} serie ${index + 1}`}
                        inputMode={
                          field === "weight" || field === "rpe"
                            ? "decimal"
                            : "numeric"
                        }
                        type="number"
                        min={field === "reps" ? 1 : 0}
                        max={
                          field === "reps" ? 100 : field === "weight" ? 500 : 10
                        }
                        step={field === "weight" || field === "rpe" ? 0.5 : 1}
                        value={draft[field]}
                        placeholder="—"
                        readOnly={set.done}
                        disabled={paused}
                        onChange={(event) =>
                          onDraft(index, { [field]: event.target.value })
                        }
                      />
                    </td>
                  ))}
                  <td>
                    <button
                      type="button"
                      className={`series-check ${set.done ? "is-done" : ""}`}
                      disabled={paused}
                      aria-label={`${set.done ? "Desmarcar" : "Completar"} serie ${index + 1}`}
                      onClick={() =>
                        set.done ? onUndo(index) : onComplete(index)
                      }
                    >
                      {set.done ? "✓" : "Completar"}
                    </button>
                  </td>
                </tr>
                <tr className="series-detail">
                  <td colSpan={6}>
                    <details>
                      <summary>
                        Nota de serie {index + 1}
                        {set.note || draft.note ? " · guardada" : ""}
                        {previous?.[index]?.done
                          ? ` · Anterior: ${previousSetLabel(previous[index])}`
                          : ""}
                      </summary>
                      <label>
                        Nota de serie {index + 1}
                        <input
                          maxLength={200}
                          value={draft.note}
                          disabled={paused}
                          onChange={(event) =>
                            onDraft(index, { note: event.target.value })
                          }
                        />
                      </label>
                      {!previous?.[index]?.done && (
                        <small>Sin registro anterior para esta serie.</small>
                      )}
                    </details>
                  </td>
                </tr>
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

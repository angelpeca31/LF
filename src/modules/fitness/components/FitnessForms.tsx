import { useState } from "react";
import { useFitness } from "../data/FitnessProvider";
import {
  exerciseCatalog,
  validatePreferences,
  saveRoutine,
} from "../domain/training";
import type { Exercise, Preferences, Routine } from "../domain/training";
export const dayNames = [
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
];
export function PreferencesForm({ onClose }: { onClose: () => void }) {
  const { state, update } = useFitness();
  const [days, setDays] = useState(state.preferences.days);
  const [error, setError] = useState("");
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const preferences: Preferences = {
          goal: String(data.get("goal")) as Preferences["goal"],
          level: String(data.get("level")) as Preferences["level"],
          equipment: String(data.get("equipment")) as Preferences["equipment"],
          days,
          minutes: Number(data.get("minutes")),
          time: String(data.get("time")),
          routineId: String(data.get("routine")),
        };
        try {
          validatePreferences(preferences, state.routines);
          update((previous) => ({ ...previous, preferences }));
          onClose();
        } catch (reason) {
          setError((reason as Error).message);
        }
      }}
    >
      <label>
        Objetivo
        <select name="goal" defaultValue={state.preferences.goal}>
          {["Fuerza", "Constancia", "Condición física"].map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
      </label>
      <div className="form-columns">
        <label>
          Nivel
          <select name="level" defaultValue={state.preferences.level}>
            {["Principiante", "Intermedio", "Avanzado"].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <label>
          Equipo disponible
          <select name="equipment" defaultValue={state.preferences.equipment}>
            {["Peso corporal", "Mancuernas", "Gimnasio"].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
      </div>
      <fieldset className="training-day-options">
        <legend>Días disponibles</legend>
        {dayNames.map((name, index) => (
          <label className="check-row" key={name}>
            <input
              type="checkbox"
              checked={days.includes(index + 1)}
              onChange={() =>
                setDays((previous) =>
                  previous.includes(index + 1)
                    ? previous.filter((day) => day !== index + 1)
                    : [...previous, index + 1].sort((a, b) => a - b),
                )
              }
            />
            {name}
          </label>
        ))}
      </fieldset>
      <div className="form-columns">
        <label>
          Duración prevista (min)
          <input
            type="number"
            name="minutes"
            min="10"
            max="180"
            required
            defaultValue={state.preferences.minutes}
          />
        </label>
        <label>
          Hora de entrenamiento
          <input
            name="time"
            type="time"
            required
            defaultValue={state.preferences.time}
          />
        </label>
      </div>
      <label>
        Rutina del plan semanal
        <select name="routine" defaultValue={state.preferences.routineId}>
          {state.routines.map((routine) => (
            <option key={routine.id} value={routine.id}>
              {routine.name}
            </option>
          ))}
        </select>
      </label>
      <p className="fine-print">
        Estas preferencias organizan el calendario. No generan ni adaptan
        ejercicios automáticamente. Las rutinas son ejemplos editables, sin IA
        ni prescripción personalizada.
      </p>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <button type="submit" className="primary-button">
        Guardar preferencias
      </button>
    </form>
  );
}
export function RoutineForm({
  routine,
  onClose,
}: {
  routine?: Routine;
  onClose: () => void;
}) {
  const { update } = useFitness();
  const [rows, setRows] = useState<Exercise[]>(
    routine?.exercises.map((item) => ({ ...item })) ?? [
      {
        id: crypto.randomUUID(),
        exerciseId: "squat",
        sets: 2,
        reps: 10,
        weight: 0,
        rest: 60,
      },
    ],
  );
  const [error, setError] = useState("");
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const item: Routine = {
          id: routine?.id ?? crypto.randomUUID(),
          name: String(data.get("name")).trim(),
          exercises: rows.map((row) => ({
            ...row,
            exerciseId: String(data.get(`${row.id}-exercise`)),
            sets: Number(data.get(`${row.id}-sets`)),
            reps: Number(data.get(`${row.id}-reps`)),
            weight: Number(data.get(`${row.id}-weight`)),
            rest: Number(data.get(`${row.id}-rest`)),
          })),
        };
        try {
          update((previous) => saveRoutine(previous, item));
          onClose();
        } catch (reason) {
          setError((reason as Error).message);
        }
      }}
    >
      <label>
        Nombre de la rutina
        <input
          name="name"
          maxLength={40}
          required
          defaultValue={routine?.name}
          placeholder="Ej. Rutina de demostración"
        />
      </label>
      {rows.map((row, index) => (
        <fieldset className="routine-editor-row" key={row.id}>
          <legend>Ejercicio {index + 1}</legend>
          <label>
            Ejercicio
            <select
              name={`${row.id}-exercise`}
              value={row.exerciseId}
              onChange={(event) =>
                setRows((previous) =>
                  previous.map((item) =>
                    item.id === row.id
                      ? { ...item, exerciseId: event.target.value }
                      : item,
                  ),
                )
              }
            >
              {exerciseCatalog.map((exercise) => (
                <option value={exercise.id} key={exercise.id}>
                  {exercise.name}
                </option>
              ))}
            </select>
          </label>
          <div className="form-columns">
            <label>
              Series
              <input
                name={`${row.id}-sets`}
                type="number"
                min="1"
                max="10"
                required
                defaultValue={row.sets}
              />
            </label>
            <label>
              Repeticiones
              <input
                name={`${row.id}-reps`}
                type="number"
                min="1"
                max="100"
                required
                defaultValue={row.reps}
              />
            </label>
            <label>
              Carga externa (kg)
              <input
                name={`${row.id}-weight`}
                type="number"
                min="0"
                max="500"
                step="0.5"
                required
                defaultValue={row.weight}
              />
            </label>
            <label>
              Descanso (seg)
              <input
                name={`${row.id}-rest`}
                type="number"
                min="0"
                max="300"
                required
                defaultValue={row.rest}
              />
            </label>
          </div>
          <button
            type="button"
            className="text-link destructive"
            disabled={rows.length === 1}
            onClick={() =>
              setRows((previous) =>
                previous.filter((item) => item.id !== row.id),
              )
            }
          >
            Quitar ejercicio {index + 1}
          </button>
        </fieldset>
      ))}
      <button
        type="button"
        className="secondary-button"
        disabled={rows.length >= exerciseCatalog.length}
        onClick={() =>
          setRows((previous) => [
            ...previous,
            {
              id: crypto.randomUUID(),
              exerciseId:
                exerciseCatalog.find(
                  (exercise) =>
                    !previous.some((row) => row.exerciseId === exercise.id),
                )?.id ?? "squat",
              sets: 2,
              reps: 10,
              weight: 0,
              rest: 60,
            },
          ])
        }
      >
        Agregar ejercicio
      </button>
      <p className="fine-print">
        0 kg indica peso corporal sin carga externa. Los cambios afectan
        sesiones futuras; el registro de una sesión iniciada conserva su propia
        copia.
      </p>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <button className="primary-button" type="submit">
        Guardar rutina
      </button>
    </form>
  );
}

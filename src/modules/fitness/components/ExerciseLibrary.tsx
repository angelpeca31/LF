import { useState } from "react";
import { ExerciseLibrary as catalog } from "../data/exerciseLibrary";
import { Dialog } from "../../../shared/components/Dashboard";
import { ExerciseVisual, ExerciseTechnique } from "../animation/ExerciseVisual";
import { muscleGroups } from "./BodySelector";
import { equipment } from "../domain/questions";
import { catalogCoverage } from "../data/masterExercises";
export function ExerciseLibrary() {
  const coverage = catalogCoverage();
  const [muscle, setMuscle] = useState("");
  const [tool, setTool] = useState("");
  const [mode, setMode] = useState("");
  const [level, setLevel] = useState("");
  const [goal, setGoal] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const list = catalog.filter(
    (item) =>
      (!muscle ||
        item.primary.includes(muscle) ||
        item.secondary.includes(muscle)) &&
      (!tool || item.equipment.includes(tool)) &&
      (!mode || item.modality === mode) &&
      (!level || item.level === level) &&
      (!goal || item.goals.includes(goal)),
  );
  const exercise = catalog.find((item) => item.id === selected);
  return (
    <section>
      <div className="library-filters">
        {[
          {
            label: "Músculo",
            value: muscle,
            set: setMuscle,
            values: muscleGroups,
          },
          { label: "Equipo", value: tool, set: setTool, values: equipment },
          {
            label: "Modalidad",
            value: mode,
            set: setMode,
            values: Array.from(new Set(catalog.map((item) => item.modality))),
          },
          {
            label: "Dificultad",
            value: level,
            set: setLevel,
            values: ["Inicial", "Familiarizado"],
          },
          {
            label: "Objetivo",
            value: goal,
            set: setGoal,
            values: Array.from(new Set(catalog.flatMap((item) => item.goals))),
          },
        ].map((filter) => (
          <label key={filter.label}>
            {filter.label}
            <select
              value={filter.value}
              onChange={(event) => filter.set(event.target.value)}
            >
              <option value="">Todos</option>
              {filter.values.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <p className="fine-print">
        {list.length} fichas · {coverage.illustrations} ilustraciones ·{" "}
        {coverage.animations} animaciones · {coverage.validated} validadas
        técnicamente. Recursos educativos locales.
      </p>
      <div className="library-grid">
        {list.map((item) => (
          <button
            className="library-card"
            key={item.id}
            onClick={() => setSelected(item.id)}
          >
            <span className="library-art">
              <ExerciseVisual id={item.id} />
            </span>
            <span className="status">{item.modality}</span>
            <strong>{item.name}</strong>
            <small>
              {item.pattern} · {item.level}
            </small>
            <span>{item.primary.join(", ")}</span>
          </button>
        ))}
      </div>
      {!list.length && (
        <p className="notice">
          No hay ejercicios con esta combinación de filtros.
        </p>
      )}
      {exercise && (
        <Dialog title={exercise.name} onClose={() => setSelected(null)}>
          <ExerciseTechnique id={exercise.id} />
          <p>{exercise.description}</p>
          <dl className="exercise-facts">
            <div>
              <dt>Patrón</dt>
              <dd>{exercise.pattern}</dd>
            </div>
            <div>
              <dt>Equipo</dt>
              <dd>{exercise.equipment.join(", ")}</dd>
            </div>
            <div>
              <dt>Músculos principales</dt>
              <dd>{exercise.primary.join(", ")}</dd>
            </div>
            <div>
              <dt>Secundarios</dt>
              <dd>{exercise.secondary.join(", ")}</dd>
            </div>
            <div>
              <dt>Objetivos</dt>
              <dd>{exercise.goals.join(", ")}</dd>
            </div>
          </dl>
          <h3>Ejecución</h3>
          <ol>
            {exercise.instructions.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ol>
          <h3>Errores a evitar</h3>
          <ul>
            {exercise.errors.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
          <p className="notice">{exercise.safety.join(" ")}</p>
          <h3>Alternativas de movimiento</h3>
          <div className="assessment-choices">
            {exercise.alternatives.map((id) => (
              <button type="button" key={id} onClick={() => setSelected(id)}>
                {catalog.find((item) => item.id === id)?.name}
              </button>
            ))}
          </div>
          <p className="fine-print">
            Las alternativas no son equivalentes clínicos y requieren revisar
            equipo, técnica y restricciones. Revisión técnica:{" "}
            {exercise.reviewedOn}. Consulta el estado del recurso en el
            reproductor.
          </p>
          <a
            className="text-link"
            href={exercise.source}
            target="_blank"
            rel="noreferrer"
          >
            Fuente de referencia ↗
          </a>
        </Dialog>
      )}
    </section>
  );
}

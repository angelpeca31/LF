import { useState } from "react";
import { Link } from "react-router";
import type { PlannedSession } from "../domain/workspace";
import { ExerciseLibrary } from "../data/exerciseLibrary";
import { ExerciseIllustration } from "./ExerciseIllustration";
import { exerciseName } from "../domain/training";
import { ExerciseTechnique } from "../animation/ExerciseVisual";

export function SessionPreview({ session }: { session: PlannedSession }) {
  const [index, setIndex] = useState(0);
  const selected = session.exercises[index];
  const definition = ExerciseLibrary.find(
    (item) => item.id === selected?.exerciseId,
  );
  return (
    <div className="session-preview">
      <p>
        <Link className="text-link" to="/fitness?view=demostraciones">
          Explorar recursos de técnica →
        </Link>
      </p>
      <header className="session-preview-hero">
        <span className="status">Tu recorrido de entrenamiento</span>
        <h3>{session.title}</h3>
        <p>{session.goal}</p>
        <div className="session-preview-stats">
          <span>◷ {session.minutes} min</span>
          <span>
            {session.exercises.length
              ? `${session.exercises.length} ejercicios`
              : session.modality}
          </span>
          <span>
            {session.date} · {session.time}
          </span>
        </div>
      </header>
      <div className="session-phases">
        <span>
          01 · Preparar <strong>{session.warmup} min</strong>
        </span>
        <span>
          02 · Entrenar <strong>A tu ritmo</strong>
        </span>
        <span>
          03 · Vuelta a la calma <strong>{session.cooldown} min</strong>
        </span>
      </div>
      {selected && definition ? (
        <>
          <nav
            className="exercise-preview-list"
            aria-label="Ejercicios de la rutina"
          >
            {session.exercises.map((exercise, i) => (
              <button
                type="button"
                key={exercise.exerciseId}
                aria-pressed={i === index}
                onClick={() => setIndex(i)}
              >
                <span>{i + 1}</span>
                {exerciseName(exercise.exerciseId)}
              </button>
            ))}
          </nav>
          <article className="exercise-preview-card" key={selected.exerciseId}>
            <div className="exercise-preview-visual">
              <ExerciseTechnique id={selected.exerciseId} />
            </div>
            <div className="exercise-preview-copy">
              <span className="fine-print">
                EJERCICIO {index + 1} DE {session.exercises.length}
              </span>
              <h4>{definition.name}</h4>
              <p>{definition.description}</p>
              <div className="exercise-dose">
                <span>
                  <strong>
                    {selected.sets} × {selected.reps}
                  </strong>
                  series × repeticiones
                </span>
                <span>
                  <strong>{selected.rest} s</strong>descanso
                </span>
                <span>
                  <strong>RPE {selected.rpe}</strong>esfuerzo objetivo
                </span>
              </div>
              <p className="fine-print">
                {selected.load === null
                  ? "Carga por definir según técnica y esfuerzo"
                  : selected.load === 0
                    ? "Peso corporal · sin carga externa"
                    : `${selected.load} kg externos`}{" "}
                · RIR {selected.rir}
              </p>
              <h5>Cómo realizarlo</h5>
              <ol>
                {definition.instructions.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ol>
              <details>
                <summary>Cuidados y errores que evitar</summary>
                <ul>
                  {[...definition.safety, ...definition.errors].map(
                    (text, i) => (
                      <li key={i}>{text}</li>
                    ),
                  )}
                </ul>
              </details>
              <details>
                <summary>Alternativas del plan</summary>
                <p>
                  {selected.alternatives.map(exerciseName).join(" · ") ||
                    "Revisión manual necesaria."}
                </p>
                <small>
                  La sustitución se realiza antes de registrar series en
                  Entrenamiento de hoy.
                </small>
              </details>
            </div>
          </article>
          <footer className="exercise-preview-controls">
            <button
              type="button"
              className="secondary-button"
              disabled={index === 0}
              onClick={() => setIndex(index - 1)}
            >
              ← Anterior
            </button>
            <span aria-live="polite">
              {index + 1} / {session.exercises.length}
            </span>
            <button
              type="button"
              className="primary-button"
              disabled={index === session.exercises.length - 1}
              onClick={() => setIndex(index + 1)}
            >
              Siguiente →
            </button>
          </footer>
          <p className="fine-print">
            Ilustraciones orientativas; consulta las instrucciones y mantén un
            movimiento cómodo y controlado. Esta vista no registra series ni
            cambia tu plan.
          </p>
        </>
      ) : (
        <div className="notice">
          <ExerciseIllustration
            id={
              session.modality === "Ciclismo"
                ? "cycle"
                : session.modality === "Running"
                  ? "run"
                  : "walk"
            }
          />
          <p>
            Actividad a esfuerzo cómodo. Registra duración, distancia y esfuerzo
            en Entrenamiento de hoy; no se exige una prueba máxima.
          </p>
        </div>
      )}
    </div>
  );
}


import { useState } from "react";
import { MasterExercises } from "../data/masterExercises";
import { ExerciseTechnique } from "./ExerciseVisual";
import "./animation.css";
export function ExercisePilotReview() {
  const [id, setId] = useState<string>("row");
  return (
    <section className="card dashboard-panel">
      <h2>
        {import.meta.env.DEV
          ? "Revisión de recursos del catálogo"
          : "Demostraciones de ejercicios"}
      </h2>
      {import.meta.env.DEV && (
        <p>
          Ilustraciones y demostraciones educativas disponibles. La revisión
          técnica profesional de los pilotos sigue pendiente; esta vista no
          modifica rutinas ni registra entrenamiento.
        </p>
      )}
      <nav
        className="pilot-selector"
        aria-label="Ejercicios piloto de la rutina"
      >
        {MasterExercises.filter((e) => e.illustration).map((motion) => (
          <button
            type="button"
            key={motion.id}
            aria-pressed={id === motion.id}
            onClick={() => setId(motion.id)}
          >
            {motion.name}
          </button>
        ))}
      </nav>
      <div className="exercise-player-gallery">
        <article>
          <h3>{MasterExercises.find((motion) => motion.id === id)!.name}</h3>
          <ExerciseTechnique key={id} id={id} />
        </article>
      </div>
    </section>
  );
}

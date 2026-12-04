import type { PlaybackMotion } from "./exercisePlayback";
export type ExerciseViewMode = "technique" | "muscles" | "errors";
export function ExerciseTechniqueGuide({
  motion,
  mode,
  progress,
}: {
  motion: PlaybackMotion;
  mode: ExerciseViewMode;
  progress: number;
}) {
  return (
    <div className="exercise-technique-guide" aria-live="polite">
      {mode === "errors" ? (
        <>
          <strong>A evitar: {motion.error}</strong>
          <p>{motion.correction}</p>
        </>
      ) : mode === "muscles" ? (
        <>
          <p>
            <span className="muscle-key primary" />
            Principales: {motion.primary.join(" · ")}
          </p>
          <p>
            <span className="muscle-key secondary" />
            Secundarios: {motion.secondary.join(" · ")}
          </p>
          <small>Resaltado orientativo; no mide activación muscular.</small>
        </>
      ) : (
        <>
          <strong>
            {progress < 0.25 || progress > 0.85
              ? "Preparación"
              : "Movimiento controlado"}
          </strong>
          <p>
            {progress < 0.25 || progress > 0.85 ? motion.initial : motion.final}
          </p>
        </>
      )}
      {import.meta.env.DEV && (
        <details>
          <summary>Revisión del piloto y referencia</summary>
          <p>
            Posturas y articulaciones verificadas mediante reglas geométricas y
            revisión visual. La validación técnica profesional de estas
            animaciones está pendiente; no son una prescripción ni una
            certificación de ejecución.
          </p>
          <a href={motion.source} target="_blank" rel="noreferrer">
            Consultar referencia técnica ↗
          </a>
        </details>
      )}
    </div>
  );
}

import { memo, lazy, Suspense, useEffect, useRef, useState } from "react";
import { exerciseVisual } from "./exerciseVisuals";
import type { PlaybackId } from "./exercisePlayback";
import "./exercise-visual.css";
const StaticResource = lazy(() => import("./StaticExerciseResource"));
const Player = lazy(() =>
  import("./ExerciseAnimationPlayer").then((m) => ({
    default: m.ExerciseAnimationPlayer,
  })),
);
function SportPlaceholder() {
  return (
    <svg
      viewBox="0 0 120 100"
      role="img"
      aria-label="Consulta las instrucciones del ejercicio"
    >
      <path
        d="M27 50h66M24 35v30m10-25v20m52-20v20m10-25v30"
        fill="none"
        stroke="#af9ac7"
        strokeWidth="7"
        strokeLinecap="round"
      />
    </svg>
  );
}
export const ExerciseVisual = memo(function ExerciseVisual({
  id,
}: {
  id: string;
}) {
  const { illustration, definition } = exerciseVisual(id),
    root = useRef<HTMLSpanElement>(null),
    [visible, setVisible] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    });
    if (root.current) observer.observe(root.current);
    return () => observer.disconnect();
  }, []);
  return (
    <span
      ref={root}
      className="shared-exercise-visual"
      data-exercise-visual={id}
    >
      {illustration && visible ? (
        <Suspense fallback={<SportPlaceholder />}>
          <StaticResource id={id} />
        </Suspense>
      ) : (
        <SportPlaceholder />
      )}
      <span className="visual-status">
        {illustration ? definition?.variant.label : "Instrucciones disponibles"}
      </span>
    </span>
  );
});
export function ExerciseTechnique({ id }: { id: string }) {
  const { animation, definition } = exerciseVisual(id);
  return (
    <div className="shared-exercise-technique">
      {definition && (
        <p className="fine-print">
          {definition.variant.label} ·{" "}
          {definition.technicalReview.status === "technically-validated"
            ? "Validado técnicamente"
            : animation
              ? "Demostración en revisión"
              : "Ilustración educativa"}
        </p>
      )}
      {animation ? (
        <Suspense fallback={<p role="status">Cargando demostración…</p>}>
          <Player key={id} id={id as PlaybackId} />
        </Suspense>
      ) : (
        <ExerciseVisual id={id} />
      )}
      {definition && (
        <details open={!animation}>
          <summary>Instrucciones y cuidados</summary>
          <ol>
            {definition.instructions.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ol>
          <p>{definition.safety.join(" ")}</p>
          {!animation && (
            <p className="fine-print">
              Animación no disponible para esta variante.
            </p>
          )}
        </details>
      )}
    </div>
  );
}

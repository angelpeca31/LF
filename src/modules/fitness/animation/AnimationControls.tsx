import type { Ref } from "react";
export interface AnimationControlsProps {
  playing: boolean;
  onPlay: () => void;
  progress: number;
  onSeek: (value: number) => void;
  speed: number;
  onSpeed: (value: number) => void;
  loop: boolean;
  onLoop: (value: boolean) => void;
  reduced: boolean;
  finalProgress?: number;
  timelineRef?: Ref<HTMLInputElement>;
  compact?: boolean;
}
export function AnimationControls(p: AnimationControlsProps) {
  return (
    <div
      className={`exercise-player-controls ${p.compact ? "compact-controls" : ""}`}
    >
      <div className="exercise-player-transport">
        <button
          type="button"
          className="primary-button"
          disabled={p.reduced}
          onClick={p.onPlay}
        >
          {p.playing ? "Pausar" : "Reproducir"}
        </button>
        {p.compact && (
          <button
            type="button"
            className="repeat-toggle"
            aria-label="Repetir animación"
            aria-pressed={p.loop}
            onClick={() => p.onLoop(!p.loop)}
            title="Repetir animación"
          >
            ↻
          </button>
        )}
        <label>
          Velocidad
          <select
            value={p.speed}
            onChange={(event) => p.onSpeed(Number(event.target.value))}
          >
            <option value="0.5">0,5×</option>
            <option value="1">1×</option>
            <option value="1.5">1,5×</option>
            <option value="2">2×</option>
          </select>
        </label>
      </div>
      <label className="exercise-timeline">
        Recorrido · {Math.round(p.progress * 100)} %
        <input
          type="range"
          aria-label="Progreso temporal del ejercicio"
          min="0"
          max="1000"
          defaultValue={Math.round(p.progress * 1000)}
          ref={p.timelineRef}
          onChange={(event) => p.onSeek(Number(event.target.value) / 1000)}
        />
      </label>
      <div className="exercise-player-stills">
        <button type="button" onClick={() => p.onSeek(0)}>
          Posición inicial
        </button>
        <button type="button" onClick={() => p.onSeek(p.finalProgress ?? 0.5)}>
          Posición final
        </button>
        {!p.compact && (
          <label>
            <input
              type="checkbox"
              checked={p.loop}
              onChange={(event) => p.onLoop(event.target.checked)}
            />
            Repetir
          </label>
        )}
      </div>
      {p.reduced && (
        <p className="fine-print">
          Movimiento reducido activado: revisa las posiciones con los controles
          y la barra.
        </p>
      )}
    </div>
  );
}

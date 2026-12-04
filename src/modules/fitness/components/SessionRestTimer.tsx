import { useEffect, useState } from "react";
import { useFitness } from "../data/FitnessContext";
import {
  expireRest,
  patchActive,
  pauseRest,
  resumeRest,
  startRest,
} from "../domain/activeTraining";
import type { Session } from "../domain/training";
export function SessionRestNotifier() {
  const { state, update } = useFitness(),
    session = state.sessions.find((s) => s.status === "active");
  useEffect(() => {
    if (!session?.restUntil) return;
    const deadline = session.restUntil,
      id = session.id;
    const check = () => {
      if (Date.now() >= deadline)
        update((previous) => expireRest(previous, id, deadline));
    };
    const timeout = window.setTimeout(
      check,
      Math.max(0, deadline - Date.now()),
    );
    document.addEventListener("visibilitychange", check);
    return () => {
      clearTimeout(timeout);
      document.removeEventListener("visibilitychange", check);
    };
  }, [session?.id, session?.restUntil]);
  return session?.restTimer?.endedAt ? (
    <div className="rest-finished" role="status">
      <span>✓ Descanso terminado</span>
      <button
        type="button"
        aria-label="Cerrar aviso de descanso"
        onClick={() =>
          update((p) =>
            patchActive(p, session.id, (s) => ({
              ...s,
              restTimer: { ...s.restTimer!, endedAt: undefined },
            })),
          )
        }
      >
        ×
      </button>
    </div>
  ) : null;
}
export function SessionRestTimer({
  session,
  now,
  onPain,
}: {
  session: Session;
  now: number;
  onPain: () => void;
}) {
  const { update } = useFitness();
  const [seconds, setSeconds] = useState(
    String(session.restTimer?.duration ?? 60),
  );
  useEffect(
    () => setSeconds(String(session.restTimer?.duration ?? 60)),
    [session.restTimer?.duration],
  );
  const remaining = session.restUntil
    ? Math.max(0, session.restUntil - now)
    : (session.restTimer?.remainingMs ?? 0);
  const act = (f: (s: Session) => Session) =>
    update((p) => patchActive(p, session.id, f));
  return (
    <section className="active-rest" aria-label="Temporizador de descanso">
      <div>
        <small>Descanso</small>
        <strong role="timer" aria-label="Descanso restante">
          {String(Math.floor(Math.ceil(remaining / 1000) / 60)).padStart(
            2,
            "0",
          )}
          :{String(Math.ceil(remaining / 1000) % 60).padStart(2, "0")}
        </strong>
      </div>
      <button
        type="button"
        onClick={() =>
          session.restUntil
            ? act((s) => pauseRest(s))
            : session.restTimer?.remainingMs
              ? act((s) => resumeRest(s))
              : act((s) => startRest(s, session.restTimer?.duration ?? 60))
        }
      >
        {session.restUntil
          ? "Pausar descanso"
          : session.restTimer?.remainingMs
            ? "Reanudar descanso"
            : "Iniciar descanso"}
      </button>
      <button
        type="button"
        onClick={() =>
          act((s) => startRest(s, session.restTimer?.duration ?? 60))
        }
      >
        Reiniciar
      </button>
      <details className="rest-options">
        <summary>Ajustar</summary>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            act((s) => startRest(s, Number(seconds)));
          }}
        >
          <label>
            Segundos
            <input
              type="number"
              min="0"
              max="1800"
              required
              value={seconds}
              onChange={(e) => setSeconds(e.target.value)}
            />
          </label>
          <button type="submit">Aplicar</button>
        </form>
      </details>
      <button type="button" className="pain-action" onClick={onPain}>
        Molestia
      </button>
      <label className="auto-rest">
        <input
          type="checkbox"
          checked={session.restTimer?.autoStart ?? false}
          onChange={(e) =>
            act((s) => ({
              ...s,
              restTimer: {
                ...s.restTimer,
                duration: s.restTimer?.duration ?? 60,
                autoStart: e.target.checked,
              },
            }))
          }
        />
        Automático al completar serie
      </label>
    </section>
  );
}

import { useEffect, useRef, useState, useCallback, Profiler } from "react";
import {
  playbackMotions,
  playbackPose,
  playbackPeak,
  type PlaybackId,
} from "./exercisePlayback";
import type { Pose } from "./pilots";
import { ExerciseAvatar } from "./ExerciseAvatar";
import { AnimationControls } from "./AnimationControls";
import {
  ExerciseTechniqueGuide,
  type ExerciseViewMode,
} from "./ExerciseTechniqueGuide";
import { AnimationProbe, type AnimationReport } from "./AnimationProbe";
import { bindExerciseAvatar } from "./nativePoseRenderer";
import { advanceProgress } from "./playbackClock";
import "./exercise-player.css";
export function ExerciseAnimationPlayer({ id }: { id: PlaybackId }) {
  const motion = playbackMotions.find((item) => item.id === id)!;
  const [mode, setMode] = useState<ExerciseViewMode>("technique");
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [loop, setLoop] = useState(true);
  const [reduced, setReduced] = useState(false);
  const [visible, setVisible] = useState(true);
  const [report, setReport] = useState<AnimationReport | null>(null);
  const clock = useRef(0),
    speedRef = useRef(1),
    loopRef = useRef(true);
  const host = useRef<HTMLDivElement>(null);
  const timeline = useRef<HTMLInputElement>(null);
  const renderers = useRef(new Map<boolean, (pose: Pose) => void>());
  const probe = useRef(new AnimationProbe()),
    measuring = useRef(false);
  const diagnostic =
    import.meta.env.DEV &&
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).has("perf");
  const paint = useCallback(
    (value: number) => {
      for (const [error, render] of renderers.current)
        render(playbackPose(id, value, error));
      if (timeline.current)
        timeline.current.value = String(Math.round(value * 1000));
    },
    [id],
  );
  const register = useCallback(
    (element: HTMLDivElement | null, error: boolean) => {
      if (!element) {
        renderers.current.delete(error);
        return;
      }
      const render = bindExerciseAvatar(element, id);
      renderers.current.set(error, render);
      render(playbackPose(id, clock.current, error));
    },
    [id],
  );
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => {
      setReduced(media.matches);
      if (media.matches) setPlaying(false);
    };
    change();
    media.addEventListener("change", change);
    const visibility = () => {
      if (document.hidden) setPlaying(false);
    };
    document.addEventListener("visibilitychange", visibility);
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting),
    );
    if (host.current) observer.observe(host.current);
    return () => {
      media.removeEventListener("change", change);
      document.removeEventListener("visibilitychange", visibility);
      observer.disconnect();
    };
  }, []);
  useEffect(() => {
    if (!playing || reduced || !visible) return;
    let frame = 0,
      last: number | undefined,
      nextUI = 0,
      pendingWrap = false;
    const tick = (time: number) => {
      const started = performance.now();
      let finished = false;
      if (last !== undefined) {
        const next = advanceProgress(
          clock.current,
          time - last,
          motion.duration,
          speedRef.current,
          loopRef.current,
        );
        clock.current = next.progress;
        pendingWrap ||= next.cycles > 0;
        finished = next.finished;
      }
      last = time;
      {
        paint(clock.current);
        if (time >= nextUI || finished) {
          setProgress(clock.current);
          nextUI = time + 250;
        }
        if (measuring.current) {
          probe.current.sample(time, performance.now() - started, pendingWrap);
          pendingWrap = false;
          if (probe.current.elapsed() >= 8000) {
            measuring.current = false;
            setReport(probe.current.report());
            setProgress(clock.current);
            setPlaying(false);
            return;
          }
        }
      }
      if (finished) {
        setProgress(clock.current);
        setPlaying(false);
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, reduced, visible, motion.duration, paint]);
  const seek = (value: number) => {
    setPlaying(false);
    clock.current = value;
    paint(value);
    setProgress(value);
  };
  return (
    <Profiler
      id="exercise-native"
      onRender={(_id, _phase, duration) => {
        if (measuring.current) probe.current.react(duration);
      }}
    >
      <div
        ref={host}
        className={`exercise-animation-player ${id === "wall-push" ? "wall-push-player" : ""}`}
        aria-label={`Demostración de ${motion.name}`}
      >
        {import.meta.env.DEV && (
          <div className="exercise-player-title">
            <span>LifeOS · estudio de movimiento</span>
            <small>
              Piloto para revisión · ciclo visual{" "}
              {motion.duration.toLocaleString("es-MX")} s
            </small>
          </div>
        )}
        <div
          className="exercise-mode-tabs"
          role="group"
          aria-label="Modo de demostración"
        >
          {(
            [
              ["technique", "Técnica"],
              ["muscles", "Músculos"],
              ["errors", "Errores"],
            ] as const
          ).map(([value, label]) => (
            <button
              type="button"
              key={value}
              aria-pressed={mode === value}
              onClick={() => {
                setMode(value);
                if (value === "errors") seek(playbackPeak(id));
              }}
            >
              {label}
            </button>
          ))}
        </div>
        {mode === "errors" ? (
          <div className="exercise-error-comparison">
            <ExerciseAvatar motion={motion} onReady={register} />
            <ExerciseAvatar motion={motion} onReady={register} error />
          </div>
        ) : (
          <ExerciseAvatar
            motion={motion}
            onReady={register}
            muscles={mode === "muscles"}
          />
        )}
        <AnimationControls
          playing={playing}
          onPlay={() => {
            if (clock.current >= 1) {
              clock.current = 0;
              paint(0);
              setProgress(0);
            }
            setPlaying(!playing);
          }}
          progress={progress}
          onSeek={seek}
          speed={speed}
          onSpeed={(value) => {
            speedRef.current = value;
            setSpeed(value);
          }}
          loop={loop}
          onLoop={(value) => {
            loopRef.current = value;
            setLoop(value);
          }}
          reduced={reduced}
          finalProgress={playbackPeak(id)}
          timelineRef={timeline}
          compact={id === "wall-push"}
        />
        <ExerciseTechniqueGuide
          motion={motion}
          mode={mode}
          progress={progress}
        />
        {import.meta.env.DEV && (
          <p className="fine-print">
            La velocidad de demostración no cambia el tempo ni los parámetros de
            tu rutina.
          </p>
        )}
        {diagnostic && (
          <details open>
            <summary>Medición de diagnóstico</summary>
            <button
              type="button"
              disabled={reduced}
              onClick={() => {
                probe.current.reset(`native-${id}`);
                measuring.current = true;
                clock.current = 0;
                paint(0);
                setProgress(0);
                setReport(null);
                setPlaying(true);
              }}
            >
              Medir 8 s
            </button>
            {report && (
              <pre data-animation-metrics>{JSON.stringify(report)}</pre>
            )}
          </details>
        )}
      </div>
    </Profiler>
  );
}

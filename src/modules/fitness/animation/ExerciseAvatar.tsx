import {
  playbackPose,
  playbackFrame,
  type PlaybackMotion,
} from "./exercisePlayback";
import { catalogPilot } from "./catalogPoses";
import { CatalogEquipment } from "./CatalogEquipment";
import { useId, useLayoutEffect, useRef, memo } from "react";
import { useDemo } from "../../../shared/demo";
import { ArticulatedBody } from "./ArticulatedBody";

export const ExerciseAvatar = memo(function ExerciseAvatar({
  motion,
  progress = 0,
  muscles = false,
  error = false,
  onReady,
}: {
  motion: PlaybackMotion;
  progress?: number;
  muscles?: boolean;
  error?: boolean;
  onReady?: (element: HTMLDivElement | null, error: boolean) => void;
}) {
  const { avatar } = useDemo();
  const uid = useId().replace(/:/g, "");
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    onReady?.(root.current, error);
    return () => onReady?.(null, error);
  });
  return (
    <div
      ref={root}
      className={`exercise-avatar-frame ${error ? "exercise-avatar-error" : ""}`}
    >
      <ArticulatedBody
        pose={playbackPose(motion.id, progress, error)}
        pilot={{
          ...catalogPilot(motion.id),
          name: motion.name,
          muscles: motion.primary,
          equipment: motion.equipment,
        }}
        avatar={avatar}
        highlight={muscles}
        secondaryMuscles={motion.secondary}
        mirrored={false}
        arrows={false}
        equipmentLayer={
          motion.id === "row" || motion.id === "press" ? (
            <CatalogEquipment id={motion.id} />
          ) : undefined
        }
        handEquipment={
          motion.id === "row"
            ? "near"
            : motion.id === "press"
              ? "both"
              : undefined
        }
        frame={playbackFrame(motion.id)}
      />
      <svg
        className="exercise-trajectory"
        viewBox={playbackFrame(motion.id)}
        aria-hidden="true"
      >
        <defs>
          <marker
            id={uid}
            markerWidth="7"
            markerHeight="7"
            refX="5"
            refY="3"
            orient="auto"
          >
            <path d="M0 0 6 3 0 6" fill={error ? "#c36769" : "#8a50cc"} />
          </marker>
        </defs>
        <path
          d={motion.trajectory}
          fill="none"
          stroke={error ? "#c36769" : "#8a50cc"}
          strokeWidth="2.5"
          strokeDasharray="4 5"
          markerEnd={`url(#${uid})`}
        />
      </svg>
      <span className="exercise-pose-caption">
        {error
          ? "Ejemplo a evitar · ilustración"
          : import.meta.env.DEV
            ? "Referencia del piloto · vista lateral"
            : "Vista lateral"}
      </span>
    </div>
  );
});

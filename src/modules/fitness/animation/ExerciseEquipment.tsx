import { Bench } from "./Equipment";
import type { Pilot } from "./pilots";
export function ExerciseEquipment({ kind }: { kind: Pilot["equipment"] }) {
  if (kind === "bench") return <Bench />;
  if (kind === "wall")
    return (
      <g data-equipment="wall">
        <rect x="278" y="73" width="18" height="291" rx="5" fill="#cfc1e1" />
        <path d="M270 73V364" stroke="#aa8bc4" strokeWidth="4" />
        <path d="M296 364H325" stroke="#ded5ea" strokeWidth="3" />
      </g>
    );
  if (kind === "mat")
    return <path data-equipment="mat" d="M15 365H335l18 9H8Z" fill="#c9afe8" />;
  return null;
}

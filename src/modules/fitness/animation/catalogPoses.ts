import { endpoint, inverseArm, type Pose, type PilotId } from "./pilots";
import { masterExercise } from "../data/masterExercises";
export type CatalogMotionId = "row" | "press";
export const priorityVisualIds = [
  "row",
  "press",
  "curl",
  "overhead-press",
  "rdl-dumbbell",
  "lunge",
  "raise",
  "plank-forearms",
  "triceps-kickback",
  "calf",
] as const;
const stand: Pose = {
  x: 180,
  y: 230,
  torso: 180,
  upper: 0,
  fore: 0,
  thigh: 0,
  shin: 0,
};
function leg(
  hip: { x: number; y: number },
  foot: { x: number; y: number },
  direction = 1,
): [number, number] {
  const dx = foot.x - hip.x,
    dy = foot.y - hip.y,
    d = Math.hypot(dx, dy),
    angle =
      Math.atan2(dx, dy) +
      direction *
        Math.acos(
          Math.max(-1, Math.min(1, (64 * 64 + d * d - 56 * 56) / (128 * d))),
        );
  const thigh = (angle * 180) / Math.PI,
    knee = endpoint(hip, 64, thigh);
  return [
    thigh,
    (Math.atan2(foot.x - knee.x, foot.y - knee.y) * 180) / Math.PI,
  ];
}
export function catalogPose(id: string, progress = 0.5, error = false): Pose {
  const q =
    (1 - Math.cos(2 * Math.PI * Math.max(0, Math.min(1, progress)))) / 2;
  if (id === "row" || id === "triceps-kickback") {
    const p = { ...stand, x: 160, y: 237, torso: 110, thigh: -18, shin: 15 };
    const shoulder = endpoint({ x: p.x, y: p.y }, 84, p.torso);
    if (id === "row")
      [p.upper, p.fore] = inverseArm(shoulder, {
        x: shoulder.x - 8 - 25 * q,
        y: shoulder.y + 83 - 60 * q,
      });
    else {
      p.upper = -70;
      p.fore = -80;
    }
    if (error) p.torso += 10 * q;
    return p;
  }
  if (id === "press") {
    const p = {
      ...stand,
      x: 225,
      y: 270,
      torso: -90,
      headAngle: -90,
      upper: 100 + 75 * q,
      fore: 180,
    };
    [p.thigh, p.shin] = leg({ x: p.x, y: p.y }, { x: 295, y: 350 });
    if (error) p.fore -= 25 * q;
    return p;
  }
  if (id === "curl") return { ...stand, upper: 0, fore: 115 };
  if (id === "overhead-press")
    return { ...stand, y: 282, thigh: 80, shin: 0, upper: 145, fore: 180 };
  if (id === "raise") return { ...stand, upper: 75, fore: 65 };
  if (id === "rdl-dumbbell")
    return {
      ...stand,
      x: 172,
      y: 236,
      torso: 135,
      thigh: 20,
      shin: -15,
      upper: -15,
      fore: -15,
    };
  if (id === "lunge") {
    const p = { ...stand, x: 180, y: 265 };
    [p.thigh, p.shin] = leg({ x: p.x, y: p.y }, { x: 235, y: 350 });
    [p.farThigh, p.farShin] = leg(
      { x: p.x - 9, y: p.y },
      { x: 110, y: 350 },
      -1,
    );
    return p;
  }
  if (id === "plank-forearms") {
    const p = {
      ...stand,
      x: 150,
      y: 330,
      torso: 100,
      headAngle: 80,
      thigh: -80,
      shin: -80,
      upper: 0,
      fore: 90,
    };
    return p;
  }
  if (id === "calf") {
    const p = { ...stand, y: 218, heelLift: 22 };
    const s = endpoint({ x: p.x, y: p.y }, 84, p.torso);
    [p.upper, p.fore] = inverseArm(s, { x: 245, y: 180 });
    return p;
  }
  return stand;
}
export const catalogFrames: Record<string, string> = {
  row: "90 135 265 245",
  press: "65 130 285 250",
  curl: "100 75 170 310",
  "overhead-press": "100 35 240 345",
  raise: "85 65 260 315",
  "rdl-dumbbell": "100 105 250 275",
  lunge: "70 130 245 250",
  "plank-forearms": "0 240 340 150",
  "triceps-kickback": "70 135 285 245",
  calf: "100 70 210 310",
};
export const catalogMotionDefinitions = [
  {
    id: "row" as const,
    name: "Remo unilateral con mancuerna y apoyo",
    duration: 3.8,
    primary: ["Espalda"],
    secondary: ["Bíceps", "Hombros"],
    equipment: "bench" as const,
    initial: "Mantén la mano de apoyo, los pies y el tronco estables.",
    final:
      "Lleva el codo hacia atrás y la mancuerna al costado, sin girar el tronco.",
    error: "Mover el tronco para impulsar la carga.",
    correction:
      "Conserva la bisagra y reduce la carga si necesitas balancearte.",
    trajectory: "M205 292Q180 270 185 238",
    source:
      "https://www.acefitness.org/resources/everyone/exercise-library/126/single-arm-row/",
  },
  {
    id: "press" as const,
    name: "Press de pecho con mancuernas en banco plano",
    duration: 3.6,
    primary: ["Pecho"],
    secondary: ["Tríceps", "Hombros"],
    equipment: "dumbbell" as const,
    initial:
      "Apoya cabeza, espalda y pies; coloca las muñecas sobre los codos.",
    final:
      "Empuja de forma controlada, manteniendo el antebrazo vertical en esta vista lateral.",
    error: "Inclinar la muñeca respecto al codo.",
    correction: "Conserva muñecas alineadas y usa un recorrido que controles.",
    trajectory: "M202 220Q181 192 162 175",
    source: "https://www.acefitness.org/resources/everyone/exercise-library/",
  },
];
export function catalogPilot(id: string) {
  const m = catalogMotionDefinitions.find((m) => m.id === id);
  return {
    id: id as PilotId,
    name: m?.name ?? masterExercise(id)?.name ?? "Ejercicio",
    muscles: m?.primary ?? [],
    equipment: m?.equipment ?? ("none" as const),
    duration: m?.duration ?? 0,
    review: "pending-professional-review" as const,
    source: m?.source ?? "",
    frames: [],
  };
}

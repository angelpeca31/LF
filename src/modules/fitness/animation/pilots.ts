export type PilotId =
  | "curl"
  | "squat"
  | "pushup"
  | "overhead-press"
  | "row"
  | "wall-push"
  | "scapula"
  | "bridge"
  | "press"
  | "lunge"
  | "raise"
  | "calf"
  | "rdl-dumbbell"
  | "plank-forearms"
  | "triceps-kickback";
export interface Pose {
  x: number;
  y: number;
  torso: number;
  upper: number;
  fore: number;
  thigh: number;
  shin: number;
  scapula?: number;
  shoulderLift?: number;
  headAngle?: number;
  heelLift?: number;
  lumbarArch?: number;
  farThigh?: number;
  farShin?: number;
}
export interface Pilot {
  id: PilotId;
  name: string;
  muscles: string[];
  equipment: "dumbbell" | "mat" | "bench" | "none" | "wall";
  duration: number;
  frames: { at: number; pose: Pose; cue: string }[];
  review: "pending-professional-review";
  source: string;
}
const stand: Pose = {
  x: 180,
  y: 230,
  torso: 180,
  upper: 0,
  fore: 0,
  thigh: 0,
  shin: 0,
};
const ace = "https://www.acefitness.org/resources/everyone/exercise-library/";
function pilot(
  id: PilotId,
  name: string,
  muscles: string[],
  equipment: Pilot["equipment"],
  start: Pose,
  end: Pose,
  cues: [string, string],
): Pilot {
  return {
    id,
    name,
    muscles,
    equipment,
    duration: 6,
    review: "pending-professional-review",
    source:
      (
        {
          curl: "https://www.mayoclinic.org/healthy-lifestyle/fitness/multimedia/biceps-curl/vid-20084675",
          squat: ace + "135/bodyweight-squat/",
          row: ace + "126/single-arm-row/",
          pushup:
            "https://www.acefitness.org/resources/pros/expert-articles/7265/perfecting-the-push-up-for-all-levels/",
        } as Partial<Record<PilotId, string>>
      )[id] ?? ace,
    frames: [
      { at: 0, pose: start, cue: cues[0] },
      { at: 0.45, pose: end, cue: cues[1] },
      { at: 0.6, pose: end, cue: cues[1] },
      { at: 1, pose: start, cue: cues[0] },
    ],
  };
}
// Ángulos absolutos en el plano sagital, desde la vertical hacia abajo.
export const pilots: Pilot[] = [
  pilot(
    "curl",
    "Curl de bíceps con mancuernas",
    ["Bíceps"],
    "dumbbell",
    { ...stand, fore: 8 },
    { ...stand, fore: 145 },
    [
      "Mantén el brazo cerca del torso y evita balancearte.",
      "Flexiona el codo con la muñeca alineada; baja con control.",
    ],
  ),
  pilot(
    "squat",
    "Sentadilla",
    ["Cuádriceps", "Glúteos"],
    "none",
    stand,
    {
      ...stand,
      x: 154.7,
      y: 267.2,
      torso: 160,
      upper: 110,
      fore: 90,
      thigh: 65,
      shin: -35,
    },
    [
      "Apoya toda la planta y prepara un descenso controlado.",
      "Caderas atrás y abajo dentro de un recorrido cómodo; rodillas alineadas con los pies.",
    ],
  ),
  pilot(
    "pushup",
    "Flexiones de pecho",
    ["Pecho", "Tríceps"],
    "mat",
    pushupPose(23),
    pushupPose(12),
    [
      "Mantén tronco y piernas alineados, con las manos apoyadas.",
      "Flexiona los codos y desciende como una unidad; vuelve sin hundir la cadera.",
    ],
  ),
  pilot(
    "overhead-press",
    "Press de hombros",
    ["Hombros", "Tríceps"],
    "dumbbell",
    { ...stand, upper: 65, fore: 175 },
    { ...stand, upper: 165, fore: 175 },
    [
      "Sitúa las mancuernas junto a los hombros, sin arquear la zona lumbar.",
      "Empuja sobre la cabeza con control, sin bloquear bruscamente los codos.",
    ],
  ),
  pilot(
    "row",
    "Remo con mancuerna",
    ["Espalda", "Bíceps"],
    "bench",
    {
      ...stand,
      x: 160,
      y: 237,
      torso: 130,
      upper: 0,
      fore: 0,
      thigh: 15,
      shin: -15,
    },
    {
      ...stand,
      x: 160,
      y: 237,
      torso: 130,
      upper: -65,
      fore: 0,
      thigh: 15,
      shin: -15,
    },
    [
      "Apoya la mano libre en el banco y conserva el tronco estable.",
      "Lleva el codo hacia la cadera sin girar el torso; baja de forma controlada.",
    ],
  ),
];
export const lengths = { torso: 84, upper: 44, fore: 42, thigh: 64, shin: 56 };
export type Point = { x: number; y: number };
export function endpoint(p: Point, length: number, angle: number): Point {
  const a = (angle * Math.PI) / 180;
  return { x: p.x + Math.sin(a) * length, y: p.y + Math.cos(a) * length };
}
function pushupPose(angle: number): Pose {
  return {
    x: 40 + 120 * Math.cos((angle * Math.PI) / 180),
    y: 350 - 120 * Math.sin((angle * Math.PI) / 180),
    torso: 90 + angle,
    upper: 0,
    fore: 0,
    thigh: angle - 90,
    shin: angle - 90,
  };
}
export function inverseArm(shoulder: Point, hand: Point): [number, number] {
  const dx = hand.x - shoulder.x,
    dy = hand.y - shoulder.y;
  const d = Math.hypot(dx, dy);
  const bounded = Math.max(2.01, Math.min(85.99, d));
  const direction = Math.atan2(dx, dy);
  const offset = Math.acos(
    Math.max(
      -1,
      Math.min(1, (44 * 44 + bounded * bounded - 42 * 42) / (2 * 44 * bounded)),
    ),
  );
  const upper = ((direction - offset) * 180) / Math.PI;
  const elbow = endpoint(shoulder, 44, upper);
  return [
    upper,
    (Math.atan2(hand.x - elbow.x, hand.y - elbow.y) * 180) / Math.PI,
  ];
}
export function joints(p: Pose, id: PilotId) {
  const hip = { x: p.x, y: p.y };
  const shoulder = endpoint(hip, 84, p.torso);
  shoulder.x += p.scapula ?? 0;
  shoulder.y += p.shoulderLift ?? 0;
  let upper = p.upper,
    fore = p.fore;
  if (id === "pushup") [upper, fore] = inverseArm(shoulder, { x: 239, y: 350 });
  if (id === "wall-push")
    [upper, fore] = inverseArm(shoulder, { x: 270, y: 170 });
  const elbow = endpoint(shoulder, 44, upper);
  const hand = endpoint(elbow, 42, fore);
  const knee = endpoint(hip, 64, p.thigh);
  const ankle = endpoint(knee, 56, p.shin);
  return { hip, shoulder, elbow, hand, knee, ankle, upper, fore };
}
export function samplePose(pilot: Pilot, progress: number): Pose {
  const t = Math.max(0, Math.min(1, progress));
  const b = pilot.frames.findIndex((frame) => frame.at >= t);
  if (b <= 0) return { ...pilot.frames[0].pose };
  const a = pilot.frames[b - 1],
    next = pilot.frames[b];
  const raw = (t - a.at) / (next.at - a.at);
  const ease = raw * raw * (3 - 2 * raw);
  const pose = Object.fromEntries(
    Object.keys(a.pose).map((key) => {
      const k = key as keyof Pose;
      const start = a.pose[k] ?? 0;
      return [k, start + ((next.pose[k] ?? 0) - start) * ease];
    }),
  ) as unknown as Pose;
  // El apoyo se calcula en cada fotograma, no se interpola su posición.
  if (pilot.id === "squat") {
    const knee = endpoint({ x: 0, y: 0 }, 64, pose.thigh);
    const ankle = endpoint(knee, 56, pose.shin);
    pose.x = 180 - ankle.x;
    pose.y = 350 - ankle.y;
  }
  if (pilot.id === "pushup") {
    const angle = ((pose.torso - 90) * Math.PI) / 180;
    pose.x = 40 + 120 * Math.cos(angle);
    pose.y = 350 - 120 * Math.sin(angle);
  }
  return pose;
}

import { endpoint, type Pose, type Pilot } from "./pilots";
export type SessionMotionId = "squat" | "wall-push" | "scapula" | "bridge";
export interface SessionMotion {
  id: SessionMotionId;
  name: string;
  duration: number;
  primary: string[];
  secondary: string[];
  equipment: Pilot["equipment"];
  initial: string;
  final: string;
  error: string;
  correction: string;
  source: string;
  trajectory: string;
}
export const sessionMotions: SessionMotion[] = [
  {
    id: "squat",
    name: "Sentadilla",
    duration: 3.8,
    primary: ["Cuádriceps", "Glúteos"],
    secondary: ["Abdomen", "Isquiotibiales"],
    equipment: "none",
    initial: "Pies estables y tronco preparado, sin carga externa.",
    final:
      "Baja con control; conserva el apoyo de los pies y un recorrido cómodo.",
    error: "Despegar los talones al descender.",
    correction:
      "Mantén el apoyo completo y ajusta la profundidad a tu movilidad.",
    source:
      "https://www.acefitness.org/resources/everyone/exercise-library/135/bodyweight-squat/",
    trajectory: "M292 215Q315 260 288 310",
  },
  {
    id: "wall-push",
    name: "Flexión en pared",
    duration: 3.2,
    primary: ["Pecho"],
    secondary: ["Tríceps", "Hombros"],
    equipment: "wall",
    initial:
      "Manos en una pared estable, aproximadamente a la altura de los hombros.",
    final:
      "Acerca el cuerpo como una unidad mientras flexionas los codos; empuja con control.",
    error:
      "Doblar el tronco desde la cadera en vez de mover el cuerpo alineado.",
    correction:
      "Mantén alineados el tronco y las piernas; no busques acercarte solo con la cabeza.",
    source: "https://www.nhs.uk/live-well/exercise/strength-exercises/",
    trajectory: "M205 98H251",
  },
  {
    id: "scapula",
    name: "Retracción escapular sin carga",
    duration: 3.4,
    primary: ["Espalda"],
    secondary: ["Hombros"],
    equipment: "none",
    initial: "Tronco erguido y brazos relajados a los lados.",
    final:
      "Acerca suavemente las escápulas sin elevar los hombros ni arquear el tronco.",
    error: "Encoger los hombros hacia las orejas.",
    correction:
      "Deja el cuello relajado; usa un recorrido pequeño y controlado.",
    source:
      "https://www.uog.edu/_resources/files/schools-and-colleges/school-of-nursing-and-health-sciences/NCH_Tip_sheet_booklet_Mobility_DIGITAL.pdf",
    trajectory: "M241 151H216",
  },
  {
    id: "bridge",
    name: "Puente de glúteos",
    duration: 3.6,
    primary: ["Glúteos"],
    secondary: ["Isquiotibiales", "Abdomen"],
    equipment: "mat",
    initial:
      "Boca arriba, rodillas flexionadas, pies apoyados y brazos junto al cuerpo.",
    final:
      "Eleva la pelvis hasta alinear hombros, cadera y rodillas sin forzar el arco lumbar.",
    error: "Elevar de más la pelvis y extender la zona lumbar.",
    correction:
      "Termina el recorrido al alinear el cuerpo; conserva apoyos de hombros y pies.",
    source: "https://health.clevelandclinic.org/glute-bridges",
    trajectory: "M179 310V271",
  },
];
const stand: Pose = {
  x: 180,
  y: 230,
  torso: 180,
  upper: 0,
  fore: 0,
  thigh: 0,
  shin: 0,
};
export function motionPhase(t: number, id: SessionMotionId = "bridge") {
  const p = Math.max(0, Math.min(1, t));
  if (id === "bridge") return (1 - Math.cos(2 * Math.PI * p)) / 2;
  if (id === "squat") {
    const u = p < 0.52 ? p / 0.52 : (1 - p) / 0.48;
    return (1 - Math.cos(Math.PI * u)) / 2;
  }
  if (id === "wall-push") {
    const u = p < 0.5 ? p * 2 : (1 - p) * 2;
    return u * u * (3 - 2 * u);
  }
  if (p < 0.4) {
    const u = p / 0.4;
    return u * u * u * (u * (6 * u - 15) + 10);
  }
  if (p < 0.52) return 1;
  return (1 - Math.cos((Math.PI * (1 - p)) / 0.48)) / 2;
}
export const peakProgress: Record<SessionMotionId, number> = {
  squat: 0.52,
  "wall-push": 0.5,
  scapula: 0.46,
  bridge: 0.5,
};
export const motionFrames: Record<SessionMotionId, string> = {
  squat: "70 85 230 295",
  "wall-push": "120 85 200 295",
  scapula: "100 65 160 310",
  bridge: "0 245 360 150",
};
function legTo(
  hip: { x: number; y: number },
  foot: { x: number; y: number },
): [number, number] {
  const dx = foot.x - hip.x,
    dy = foot.y - hip.y,
    d = Math.hypot(dx, dy);
  const angle =
    Math.atan2(dx, dy) +
    Math.acos(
      Math.max(-1, Math.min(1, (64 * 64 + d * d - 56 * 56) / (128 * d))),
    );
  const thigh = (angle * 180) / Math.PI;
  const knee = endpoint(hip, 64, thigh);
  return [
    thigh,
    (Math.atan2(foot.x - knee.x, foot.y - knee.y) * 180) / Math.PI,
  ];
}
export function sessionPose(
  id: SessionMotionId,
  progress: number,
  error = false,
): Pose {
  const phase = motionPhase(progress, id);
  let pose: Pose;
  if (id === "squat") {
    pose = {
      ...stand,
      torso: 180 - 20 * phase,
      upper: 110 * phase,
      fore: 90 * phase,
      thigh: 65 * phase,
      shin: -35 * phase,
    };
    const ankle = endpoint(
      endpoint({ x: 0, y: 0 }, 64, pose.thigh),
      56,
      pose.shin,
    );
    pose.x = 180 - ankle.x;
    pose.y = 350 - ankle.y;
    if (error) pose.heelLift = 22 * phase;
    return pose;
  }
  if (id === "wall-push") {
    const torso = 175 - 11 * phase,
      a = ((180 - torso) * Math.PI) / 180;
    pose = {
      ...stand,
      x: 170 + 120 * Math.sin(a),
      y: 350 - 120 * Math.cos(a),
      torso,
      thigh: torso - 180,
      shin: torso - 180,
    };
    if (error) pose.torso -= 10 * phase;
    return pose;
  }
  if (id === "scapula") {
    pose = {
      ...stand,
      scapula: -6 * phase,
      shoulderLift: error ? -12 * phase : 0,
    };
    return pose;
  }
  const angle = (18 * phase * Math.PI) / 180;
  pose = {
    ...stand,
    x: 90 + 84 * Math.cos(angle),
    y: 340 - 84 * Math.sin(angle),
    torso: -90 + 18 * phase,
    headAngle: -90,
  };
  if (error) pose.lumbarArch = 14 * phase;
  [pose.thigh, pose.shin] = legTo({ x: pose.x, y: pose.y }, { x: 240, y: 350 });
  const shoulder = endpoint({ x: pose.x, y: pose.y }, 84, pose.torso);
  [pose.upper, pose.fore] = legArm(shoulder, { x: 168, y: 355 });
  return pose;
}
function legArm(
  shoulder: { x: number; y: number },
  hand: { x: number; y: number },
): [number, number] {
  const dx = hand.x - shoulder.x,
    dy = hand.y - shoulder.y;
  const d = Math.min(85.99, Math.max(2.01, Math.hypot(dx, dy)));
  const a =
    Math.atan2(dx, dy) -
    Math.acos(
      Math.max(-1, Math.min(1, (44 * 44 + d * d - 42 * 42) / (88 * d))),
    );
  const upper = (a * 180) / Math.PI;
  const elbow = endpoint(shoulder, 44, upper);
  return [
    upper,
    (Math.atan2(hand.x - elbow.x, hand.y - elbow.y) * 180) / Math.PI,
  ];
}
export function asPilot(motion: SessionMotion): Pilot {
  return {
    id: motion.id,
    name: motion.name,
    muscles: motion.primary,
    equipment: motion.equipment,
    duration: motion.duration,
    review: "pending-professional-review",
    source: motion.source,
    frames: [],
  };
}

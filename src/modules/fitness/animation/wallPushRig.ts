import { endpoint, inverseArm, type Pose } from "./pilots";
export interface RigPoint {
  x: number;
  y: number;
}
const add = (a: RigPoint, b: RigPoint, t = 1): RigPoint => ({
  x: a.x + b.x * t,
  y: a.y + b.y * t,
});
const lerp = (a: RigPoint, b: RigPoint, t: number) =>
  add(a, { x: b.x - a.x, y: b.y - a.y }, t);
const normal = (a: RigPoint, b: RigPoint): RigPoint => {
  const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  return { x: (b.y - a.y) / d, y: -(b.x - a.x) / d };
};
const xy = (p: RigPoint) => `${p.x.toFixed(3)} ${p.y.toFixed(3)}`;
// Jerarquía: raíz pélvica → columna → hombros → codos → muñecas;
// raíz → caderas → rodillas → tobillos. FK para el cuerpo, IK para las manos.
export const wallPushBones = {
  spine: 84,
  thigh: 64,
  shin: 56,
  upperArm: 44,
  forearm: 42,
} as const;
export const wallPushLimits = {
  lean: [5, 16],
  elbowFlexion: [12, 145],
  shoulderFlexion: [10, 100],
  errorHinge: [0, 10],
} as const;
export function wallPushRig(p: Pose) {
  const clamp = (v: number, min: number, max: number) =>
    Math.max(min, Math.min(max, v));
  const lean = clamp(-p.thigh, ...wallPushLimits.lean),
    legAngle = -lean;
  const hinge = clamp(180 - lean - p.torso, ...wallPushLimits.errorHinge),
    torso = 180 - lean - hinge;
  // Los límites actúan antes de FK/IK, conservando los apoyos al acotar el recorrido.
  const hip = endpoint({ x: 170, y: 350 }, 120, 180 - lean),
    shoulder = endpoint(hip, wallPushBones.spine, torso);
  const chain = (far: boolean) => {
    const offset = far ? -3 : 0;
    const h = add(hip, { x: offset, y: 0 }),
      s = add(shoulder, { x: offset, y: 0 });
    // La muñeca queda dentro de la silueta; la palma termina exactamente en x=270.
    const wrist = { x: 264, y: 170 };
    const [upper, fore] = inverseArm(s, wrist);
    return {
      hip: h,
      shoulder: s,
      elbow: endpoint(s, 44, upper),
      wrist,
      knee: endpoint(h, 64, legAngle),
      ankle: endpoint(endpoint(h, 64, legAngle), 56, legAngle),
      upper,
      fore,
      elbowFlexion: Math.abs(upper - fore),
      shoulderFlexion: upper + lean + hinge,
    };
  };
  return {
    hip,
    shoulder,
    near: chain(false),
    far: chain(true),
    head: endpoint(shoulder, 23, torso),
    headAngle: 180 - torso,
  };
}
// Contorno único de tres puntos. Las curvas comparten la tangente en el codo/
// rodilla; el ancho se redistribuye, nunca se escala la longitud de los huesos.
export function limbSurface(
  a: RigPoint,
  b: RigPoint,
  c: RigPoint,
  widths: [number, number, number],
) {
  const n1 = normal(a, b),
    n2 = normal(b, c),
    sum = add(n1, n2);
  const size = Math.hypot(sum.x, sum.y) || 1,
    joint = { x: sum.x / size, y: sum.y / size };
  const tangent = { x: -joint.y, y: joint.x },
    bend = Math.min(
      8,
      Math.hypot(b.x - a.x, b.y - a.y) * 0.25,
      Math.hypot(c.x - b.x, c.y - b.y) * 0.25,
    );
  const side = (sign: number) => {
    const start = add(a, n1, widths[0] * sign),
      mid = add(b, joint, widths[1] * sign),
      end = add(c, n2, widths[2] * sign);
    const in1 = add(lerp(a, b, 0.64), n1, widths[1] * sign),
      out1 = add(lerp(b, c, 0.3), n2, widths[1] * sign);
    return {
      start,
      mid,
      end,
      in1,
      out1,
      before: add(mid, tangent, -bend),
      after: add(mid, tangent, bend),
    };
  };
  const l = side(1),
    r = side(-1);
  return `M${xy(l.start)} C${xy(l.in1)} ${xy(l.before)} ${xy(l.mid)} C${xy(l.after)} ${xy(l.out1)} ${xy(l.end)} L${xy(r.end)} C${xy(r.out1)} ${xy(r.after)} ${xy(r.mid)} C${xy(r.before)} ${xy(r.in1)} ${xy(r.start)} Q${xy(a)} ${xy(l.start)}Z`;
}
function fusiform(a: RigPoint, b: RigPoint, width: number, offset: number) {
  const n = normal(a, b),
    s = add(lerp(a, b, 0.15), n, offset),
    e = add(lerp(a, b, 0.92), n, offset * 0.55);
  return `M${xy(s)} C${xy(add(lerp(a, b, 0.3), n, offset + width))} ${xy(add(lerp(a, b, 0.7), n, offset + width * 0.6))} ${xy(e)} C${xy(add(lerp(a, b, 0.7), n, offset - width * 0.6))} ${xy(add(lerp(a, b, 0.3), n, offset - width))} ${xy(s)}Z`;
}
export function wallPushSurfaces(p: Pose) {
  const rig = wallPushRig(p),
    n = normal(rig.hip, rig.shoulder);
  const body = (t: number, w: number) =>
    add(lerp(rig.hip, rig.shoulder, t), n, w);
  // En esta proyección n apunta hacia atrás; el pecho está al lado de la pared.
  const back = body(0, 14),
    backTop = body(1, 18),
    frontTop = body(1, -17),
    front = body(0, -13);
  const paths: Record<string, string> = {
    torso: `M${xy(back)} Q${xy(body(0.5, 16))} ${xy(backTop)} Q${xy(body(1.12, 0))} ${xy(frontTop)} C${xy(body(0.72, -24))} ${xy(body(0.35, -14))} ${xy(front)} Q${xy(body(-0.07, 0))} ${xy(back)}Z`,
    neck: limbSurface(body(0.89, 0), body(1.08, 0), body(1.21, 0), [7, 6, 6]),
    chest: `M${xy(body(0.91, -3))} C${xy(body(0.93, -15))} ${xy(body(0.8, -21))} ${xy(body(0.67, -15))} Q${xy(body(0.65, -5))} ${xy(body(0.91, -3))}Z`,
    shirtLight: `M${xy(body(0.08, 10))} Q${xy(body(0.5, 11))} ${xy(body(0.88, 12))}`,
    collar: `M${xy(body(0.98, 8))} Q${xy(body(0.9, 0))} ${xy(body(0.98, -8))}`,
    hem: `M${xy(body(0.03, 13))} Q${xy(body(-0.01, 0))} ${xy(body(0.03, -13))}`,
  };
  for (const side of ["far", "near"] as const) {
    const s = rig[side],
      sleeveEnd = lerp(s.shoulder, s.elbow, 0.4),
      sleeveMid = lerp(s.shoulder, s.elbow, 0.2);
    paths[side + "Leg"] = limbSurface(s.hip, s.knee, s.ankle, [13, 8, 5]);
    paths[side + "Shorts"] = limbSurface(
      s.hip,
      lerp(s.hip, s.knee, 0.32),
      lerp(s.hip, s.knee, 0.67),
      [14, 14, 11],
    );
    paths[side + "Arm"] = limbSurface(s.shoulder, s.elbow, s.wrist, [9, 6, 4]);
    paths[side + "Sleeve"] = limbSurface(
      s.shoulder,
      sleeveMid,
      sleeveEnd,
      [11, 11, 10],
    );
    paths[side + "Triceps"] = fusiform(
      lerp(s.shoulder, s.elbow, 0.24),
      s.elbow,
      3.7,
      -3,
    );
    paths[side + "Deltoid"] = fusiform(
      s.shoulder,
      lerp(s.shoulder, s.elbow, 0.42),
      7,
      0,
    );
    paths[side + "ArmLight"] =
      `M${xy(add(lerp(s.shoulder, s.elbow, 0.5), normal(s.shoulder, s.elbow), 3))} Q${xy(add(s.elbow, normal(s.elbow, s.wrist), 2))} ${xy(add(lerp(s.elbow, s.wrist, 0.8), normal(s.elbow, s.wrist), 2))}`;
    paths[side + "Palm"] =
      "M264 174Q260 171 262 165L265 151Q266 148 268 150L270 153V173Q269 177 264 174Z";
  }
  return {
    rig,
    paths,
    headTransform: `translate(${xy(rig.head)}) rotate(${rig.headAngle}) scale(.78)`,
  };
}

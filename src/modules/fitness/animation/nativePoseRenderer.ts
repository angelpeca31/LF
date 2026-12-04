import {
  endpoint,
  joints,
  inverseArm,
  type Pose,
  type PilotId,
} from "./pilots";
import { wallPushSurfaces } from "./wallPushRig";
// El DOM se consulta una sola vez al montar/cambiar apariencia, nunca en el bucle.
export function bindExerciseAvatar(root: HTMLElement, id: PilotId) {
  if (id === "wall-push") {
    const paths = [
      ...root.querySelectorAll<SVGPathElement>("[data-wall-surface]"),
    ].map((el) => ({
      el,
      key: el.getAttribute("data-wall-surface")!,
      last: "",
    }));
    const head = root.querySelector<SVGGElement>("[data-wall-head]")!;
    let previous = "";
    return (pose: Pose) => {
      const surface = wallPushSurfaces(pose);
      for (const item of paths) {
        const next = surface.paths[item.key];
        if (item.last !== next) {
          item.el.setAttribute("d", next);
          item.last = next;
        }
      }
      if (previous !== surface.headTransform) {
        head.setAttribute("transform", surface.headTransform);
        previous = surface.headTransform;
      }
    };
  }
  const find = (part: string) =>
    root.querySelector<SVGElement>(`[data-part="${part}"]`)!;
  const torso = find("torso"),
    torsoPath = torso.querySelector("path")!,
    head = find("head");
  const legs = [
    { g: find("far-leg"), offset: -9 },
    { g: find("near-leg"), offset: 7 },
  ].map((item) => ({
    ...item,
    lower: item.g.querySelector('[data-part="lower-leg"]')!.parentElement!,
    foot: item.g.querySelector('[data-part="foot"]')!.parentElement!,
  }));
  const arms = [
    { g: find("far-arm"), offset: -9 },
    { g: find("near-arm"), offset: 0 },
  ].map((item) => ({
    ...item,
    lower: item.g.querySelector('[data-part="forearm"]')!.parentElement!,
  }));
  const shoulders = root.querySelectorAll<SVGEllipseElement>(
    '[data-muscle="Hombros"] ellipse',
  );
  const cache = new WeakMap<Element, Map<string, string>>();
  const attr = (el: Element, key: string, value: string) => {
    let values = cache.get(el);
    if (!values) {
      values = new Map();
      cache.set(el, values);
    }
    if (values.get(key) !== value) {
      el.setAttribute(key, value);
      values.set(key, value);
    }
  };
  return (pose: Pose) => {
    const j = joints(pose, id);
    const h = endpoint(
      endpoint(j.hip, 84, pose.torso),
      30,
      pose.headAngle ?? pose.torso,
    );
    attr(
      torso,
      "transform",
      `translate(${j.hip.x} ${j.hip.y}) rotate(${-pose.torso}) scale(${id === "bridge" || id === "press" ? -1 : 1} 1)`,
    );
    attr(
      torsoPath,
      "d",
      `M-16 0Q${-23 - (pose.lumbarArch ?? 0)} 30-26 69Q-24 85-14 85H14Q24 85 26 69Q23 30 16 0Z`,
    );
    attr(
      head,
      "transform",
      `translate(${h.x} ${h.y}) rotate(${pose.headAngle ?? 180 - pose.torso}) scale(.82)`,
    );
    for (const leg of legs) {
      attr(
        leg.g,
        "transform",
        `translate(${j.hip.x + leg.offset} ${j.hip.y}) rotate(${-pose.thigh})`,
      );
      attr(
        leg.lower,
        "transform",
        `translate(0 64) rotate(${pose.thigh - pose.shin})`,
      );
      attr(
        leg.foot,
        "transform",
        `translate(0 56) rotate(${pose.shin}) translate(24 0) rotate(${pose.heelLift ?? 0}) translate(-24 0)`,
      );
    }
    for (const arm of arms) {
      let upper = j.upper,
        fore = j.fore;
      if (id === "row" && arm.offset === -9)
        [upper, fore] = inverseArm(
          { x: j.shoulder.x - 9, y: j.shoulder.y },
          { x: 275, y: 241 },
        );
      attr(
        arm.g,
        "transform",
        `translate(${j.shoulder.x + arm.offset} ${j.shoulder.y}) rotate(${-upper})`,
      );
      attr(arm.lower, "transform", `translate(0 44) rotate(${upper - fore})`);
    }
    for (const shoulder of shoulders) {
      attr(shoulder, "cx", String(j.shoulder.x + 5));
      attr(shoulder, "cy", String(j.shoulder.y + 6));
    }
  };
}

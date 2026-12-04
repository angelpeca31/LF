import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { wallPushRig, wallPushSurfaces, wallPushLimits } from "./wallPushRig";
import { sessionPose } from "./sessionMotions";
import { WallPushBody } from "./WallPushBody";
import { initialAvatar } from "../../../shared/components/Avatar";
import { endpoint } from "./pilots";
const d = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);
describe("Flexión en pared: esqueleto y superficies continuas", () => {
  it("conserva los dos apoyos, huesos y límites articulares durante todo el ciclo y el error", () => {
    for (const error of [false, true])
      for (let i = 0; i <= 400; i++) {
        const p = sessionPose("wall-push", i / 400, error),
          r = wallPushRig(p);
        expect(d(r.hip, r.shoulder)).toBeCloseTo(84, 8);
        for (const side of ["near", "far"] as const) {
          const s = r[side];
          expect(d(s.hip, s.knee)).toBeCloseTo(64, 8);
          expect(d(s.knee, s.ankle)).toBeCloseTo(56, 8);
          expect(d(s.shoulder, s.elbow)).toBeCloseTo(44, 8);
          expect(d(s.elbow, s.wrist)).toBeCloseTo(42, 8);
          const solved = endpoint(s.elbow, 42, s.fore);
          expect(d(solved, s.wrist)).toBeLessThan(1e-8);
          expect(s.wrist).toEqual({ x: 264, y: 170 });
          expect(s.ankle.x).toBeCloseTo(side === "far" ? 167 : 170, 8);
          expect(s.ankle.y).toBeCloseTo(350, 8);
          expect(s.elbowFlexion).toBeGreaterThanOrEqual(
            wallPushLimits.elbowFlexion[0],
          );
          expect(s.elbowFlexion).toBeLessThanOrEqual(
            wallPushLimits.elbowFlexion[1],
          );
          expect(s.shoulderFlexion).toBeGreaterThanOrEqual(
            wallPushLimits.shoulderFlexion[0],
          );
          expect(s.shoulderFlexion).toBeLessThanOrEqual(
            wallPushLimits.shoulderFlexion[1],
          );
        }
        if (!error) {
          const v = {
              x: r.shoulder.x - r.near.ankle.x,
              y: r.shoulder.y - r.near.ankle.y,
            },
            h = { x: r.hip.x - r.near.ankle.x, y: r.hip.y - r.near.ankle.y };
          expect(Math.abs(v.x * h.y - v.y * h.x)).toBeLessThan(1e-8);
        }
      }
  });
  it("flexiona y extiende ambos codos coordinados y conserva la continuidad del bucle", () => {
    for (const side of ["near", "far"] as const) {
      const initial = wallPushRig(sessionPose("wall-push", 0))[side],
        end = wallPushRig(sessionPose("wall-push", 0.5))[side];
      expect(end.elbowFlexion - initial.elbowFlexion).toBeGreaterThan(50);
    }
    expect(wallPushSurfaces(sessionPose("wall-push", 0))).toEqual(
      wallPushSurfaces(sessionPose("wall-push", 1)),
    );
    let previous = wallPushRig(sessionPose("wall-push", 0));
    for (let i = 1; i <= 400; i++) {
      const next = wallPushRig(sessionPose("wall-push", i / 400));
      expect(d(previous.near.elbow, next.near.elbow)).toBeLessThan(1);
      previous = next;
    }
  });
  it("deforma contornos sin separar articulaciones y los músculos son superficies locales", () => {
    for (let i = 0; i <= 100; i++) {
      const s = wallPushSurfaces(sessionPose("wall-push", i / 100));
      for (const [key, path] of Object.entries(s.paths)) {
        expect(path).not.toMatch(/NaN|Infinity/);
        if (!/Light|collar|hem/.test(key))
          expect(path.endsWith("Z")).toBe(true);
      }
    }
    const html = renderToStaticMarkup(
      createElement(WallPushBody, {
        pose: sessionPose("wall-push", 0.5),
        avatar: initialAvatar,
        highlight: true,
        frame: "120 85 200 295",
      }),
    );
    for (const name of ["Pecho", "Tríceps", "Hombros"])
      expect(html).toContain(`data-muscle="${name}"`);
    expect(html).not.toMatch(/<circle|<polygon|<image/);
    expect(html).toContain('data-wall-surface="nearArm"');
    expect(html).toContain('data-wall-rig="continuous"');
  });
});

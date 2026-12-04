import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { sessionMotions, sessionPose, asPilot } from "./sessionMotions";
import { joints, endpoint } from "./pilots";
import { ArticulatedBody } from "./ArticulatedBody";
import { initialAvatar } from "../../../shared/components/Avatar";
import { AnimationControls } from "./AnimationControls";
const distance = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);
describe("Cuatro demostraciones de rutina — revisión geométrica", () => {
  it("limita los pilotos a cuatro secuencias específicas", () => {
    expect(sessionMotions.map((m) => m.id)).toEqual([
      "squat",
      "wall-push",
      "scapula",
      "bridge",
    ]);
    expect(
      new Set(
        sessionMotions.map((m) => JSON.stringify(sessionPose(m.id, 0.5))),
      ),
    ).toHaveLength(4);
  });
  for (const m of sessionMotions)
    it(`${m.name}: transiciones finitas, huesos fijos y apoyos estables`, () => {
      expect(sessionPose(m.id, 0)).toEqual(sessionPose(m.id, 1));
      for (let frame = 0; frame <= 200; frame++) {
        const p = sessionPose(m.id, frame / 200),
          j = joints(p, m.id);
        expect(Object.values(p).every(Number.isFinite)).toBe(true);
        expect(distance(j.hip, j.knee)).toBeCloseTo(64, 6);
        expect(distance(j.knee, j.ankle)).toBeCloseTo(56, 6);
        expect(distance(j.shoulder, j.elbow)).toBeCloseTo(44, 6);
        expect(distance(j.elbow, j.hand)).toBeCloseTo(42, 6);
        if (m.id === "wall-push") {
          expect(j.hand.x).toBeCloseTo(270, 5);
          expect(j.hand.y).toBeCloseTo(170, 5);
          expect(j.ankle.x).toBeCloseTo(170, 5);
          expect(j.ankle.y).toBeCloseTo(350, 5);
        }
        if (m.id === "bridge") {
          expect(j.shoulder.x).toBeCloseTo(90, 5);
          expect(j.shoulder.y).toBeCloseTo(340, 5);
          expect(j.ankle.x).toBeCloseTo(240, 5);
          expect(j.ankle.y).toBeCloseTo(350, 5);
        }
        if (m.id === "squat") {
          expect(j.ankle.x).toBeCloseTo(180, 5);
          expect(j.ankle.y).toBeCloseTo(350, 5);
        }
        for (const point of [j.hip, j.shoulder, j.knee, j.ankle, j.hand]) {
          expect(point.x).toBeGreaterThan(0);
          expect(point.x).toBeLessThan(380);
          expect(point.y).toBeGreaterThan(0);
          expect(point.y).toBeLessThan(380);
        }
      }
    });
  it("la retracción no balancea el tronco y sus hombros se desplazan sin elevarse", () => {
    const a = sessionPose("scapula", 0),
      b = sessionPose("scapula", 0.5);
    expect(a.torso).toBe(b.torso);
    expect(a.x).toBe(b.x);
    expect(a.y).toBe(b.y);
    expect(b.shoulderLift).toBe(0);
    expect(
      joints(a, "scapula").shoulder.x - joints(b, "scapula").shoulder.x,
    ).toBeCloseTo(6);
  });
  it("el puente conserva apoyo y alineación aproximada de hombro-cadera-rodilla en la posición final", () => {
    const j = joints(sessionPose("bridge", 0.5), "bridge");
    const torso = Math.atan2(j.hip.y - j.shoulder.y, j.hip.x - j.shoulder.x);
    const thigh = Math.atan2(j.knee.y - j.hip.y, j.knee.x - j.hip.x);
    expect((Math.abs(torso - thigh) * 180) / Math.PI).toBeLessThan(8);
  });
  it("cada error es independiente y está separado de la referencia", () => {
    for (const m of sessionMotions) {
      expect(sessionPose(m.id, 0.5, true)).not.toEqual(sessionPose(m.id, 0.5));
      expect(m.error).toBeTruthy();
      expect(m.correction).toBeTruthy();
    }
    expect(sessionPose("scapula", 0.5, true).shoulderLift).toBeLessThan(0);
    expect(sessionPose("squat", 0.5, true).heelLift).toBeGreaterThan(0);
  });
  it("el SVG reutiliza apariencia, equipamiento y músculos principales/secundarios", () => {
    const m = sessionMotions[1];
    const svg = renderToStaticMarkup(
      createElement(ArticulatedBody, {
        pose: sessionPose(m.id, 0.5),
        pilot: asPilot(m),
        avatar: initialAvatar,
        highlight: true,
        secondaryMuscles: m.secondary,
        arrows: false,
        mirrored: false,
      }),
    );
    expect(svg).toContain('data-equipment="wall"');
    expect(svg).toContain('data-muscle-role="primary"');
    expect(svg).toContain('data-muscle-role="secondary"');
    expect(svg).not.toContain("<image");
  });
  it("el modo reducido desactiva reproducción y conserva controles estáticos", () => {
    const html = renderToStaticMarkup(
      createElement(AnimationControls, {
        playing: false,
        onPlay: () => {},
        progress: 0,
        onSeek: () => {},
        speed: 1,
        onSpeed: () => {},
        loop: true,
        onLoop: () => {},
        reduced: true,
      }),
    );
    expect(html).toContain("disabled");
    expect(html).toContain("Posición inicial");
    expect(html).toContain("Posición final");
    expect(html).toContain("Movimiento reducido");
  });
  it("ningún punto del pie requiere una longitud variable en la sentadilla", () => {
    const p = sessionPose("squat", 0.5),
      j = joints(p, "squat");
    expect(distance(endpoint(j.knee, 56, p.shin), j.ankle)).toBeCloseTo(0, 8);
  });
});

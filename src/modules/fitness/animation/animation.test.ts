import { createElement } from "react";
import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  pilots,
  samplePose,
  joints,
  lengths,
  endpoint,
  inverseArm,
} from "./pilots";
import { ArticulatedBody } from "./ArticulatedBody";
import { initialAvatar } from "../../../shared/components/Avatar";
const distance = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);
describe("Pilotos articulados — invariantes gráficos, no certificación técnica", () => {
  it("limita el catálogo piloto y mantiene cinco secuencias distintas sin aprobar", () => {
    expect(pilots.map((p) => p.id)).toEqual([
      "curl",
      "squat",
      "pushup",
      "overhead-press",
      "row",
    ]);
    expect(new Set(pilots.map((p) => JSON.stringify(p.frames)))).toHaveLength(
      5,
    );
    expect(
      pilots.every((p) => p.review === "pending-professional-review"),
    ).toBe(true);
  });
  for (const pilot of pilots)
    it(`${pilot.name}: longitudes constantes y coordenadas dentro del escenario en 101 muestras`, () => {
      const before = JSON.stringify(pilot);
      for (let i = 0; i <= 100; i++) {
        const pose = samplePose(pilot, i / 100),
          j = joints(pose, pilot.id);
        expect(distance(j.hip, j.shoulder)).toBeCloseTo(lengths.torso, 8);
        expect(distance(j.shoulder, j.elbow)).toBeCloseTo(lengths.upper, 8);
        expect(distance(j.elbow, j.hand)).toBeCloseTo(lengths.fore, 8);
        expect(distance(j.hip, j.knee)).toBeCloseTo(lengths.thigh, 8);
        expect(distance(j.knee, j.ankle)).toBeCloseTo(lengths.shin, 8);
        for (const point of [
          j.hip,
          j.shoulder,
          j.elbow,
          j.hand,
          j.knee,
          j.ankle,
        ]) {
          expect(point.x).toBeGreaterThan(0);
          expect(point.x).toBeLessThan(380);
          expect(point.y).toBeGreaterThan(0);
          expect(point.y).toBeLessThan(380);
        }
        if (pilot.id === "squat") {
          expect(j.ankle.x).toBeCloseTo(180, 6);
          expect(j.ankle.y).toBeCloseTo(350, 6);
        }
        if (pilot.id === "pushup") {
          expect(j.ankle.x).toBeCloseTo(40, 6);
          expect(j.ankle.y).toBeCloseTo(350, 6);
          expect(j.hand.x).toBeCloseTo(239, 6);
          expect(j.hand.y).toBeCloseTo(350, 6);
        }
      }
      expect(JSON.stringify(pilot)).toBe(before);
      expect(samplePose(pilot, 0)).toEqual(samplePose(pilot, 1));
    });
  it("curl conserva torso y brazo mientras flexiona el codo; remo conserva el tronco", () => {
    for (const id of ["curl", "row"]) {
      const p = pilots.find((p) => p.id === id)!;
      const a = samplePose(p, 0),
        b = samplePose(p, 0.45);
      expect(a.torso).toBe(b.torso);
      expect(a.x).toBe(b.x);
      expect(a.y).toBe(b.y);
    }
    const curl = pilots[0];
    expect(samplePose(curl, 0).upper).toBe(samplePose(curl, 0.45).upper);
    expect(samplePose(curl, 0).fore).not.toBe(samplePose(curl, 0.45).fore);
  });
  it("la mano de apoyo del remo alcanza el banco con ambos segmentos constantes", () => {
    const p = pilots[4];
    const shoulder = joints(samplePose(p, 0.5), p.id).shoulder;
    const start = { x: shoulder.x - 9, y: shoulder.y };
    const [upper, fore] = inverseArm(start, { x: 275, y: 241 });
    const hand = endpoint(endpoint(start, 44, upper), 42, fore);
    expect(hand.x).toBeCloseTo(275, 6);
    expect(hand.y).toBeCloseTo(241, 6);
  });
  it("genera piezas independientes, estilos de avatar, resaltado y perspectivas sin recursos remotos", () => {
    const pilot = pilots[0];
    const avatar = {
      ...initialAvatar,
      skin: "#bd8255",
      shirt: "#224477",
      hair: "#775533",
      accessory: true,
    };
    const svg = renderToStaticMarkup(
      createElement(ArticulatedBody, {
        pose: samplePose(pilot, 0.45),
        pilot,
        avatar,
        highlight: true,
        mirrored: true,
        arrows: true,
      }),
    );
    for (const part of [
      "head",
      "torso",
      "upper-arm",
      "forearm",
      "hand",
      "thigh",
      "lower-leg",
      "foot",
    ])
      expect(svg).toContain(`data-part="${part}"`);
    expect(svg).toContain("scale(-1 1)");
    expect(svg).toContain("#bd8255");
    expect(svg).toContain("#224477");
    expect(svg).toContain('data-equipment="dumbbell"');
    expect(svg).not.toContain("<image");
    expect(svg).not.toContain("https:");
    expect(svg).toContain("ilustración lateral");
  });
});


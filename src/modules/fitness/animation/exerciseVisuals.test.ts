import { describe, it, expect } from "vitest";
import { exerciseVisual } from "./exerciseVisuals";
import {
  MasterExercises,
  catalogCoverage,
  requireExerciseIds,
  compatibleMasterExercises,
} from "../data/masterExercises";
import { catalogPose, priorityVisualIds } from "./catalogPoses";
import { endpoint, inverseArm, joints } from "./pilots";
import { selectExercises } from "../engine/ExerciseSelectionEngine";
import { blankDraft } from "../domain/workspace";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DemoProvider } from "../../../shared/demo";
import CatalogIllustration from "./CatalogIllustration";
import { EquipmentAsset, type EquipmentAssetId } from "./CatalogEquipment";
describe("Catálogo maestro y recursos por ID", () => {
  it("renderiza las diez ilustraciones específicas y equipamiento local sin recursos remotos", () => {
    const poses = new Set(
      priorityVisualIds.map((id) => JSON.stringify(catalogPose(id))),
    );
    expect(poses.size).toBe(10);
    for (const id of priorityVisualIds) {
      const svg = renderToStaticMarkup(
        createElement(
          DemoProvider,
          null,
          createElement(CatalogIllustration, { id }),
        ),
      );
      expect(svg).toContain("<svg");
      expect(svg).not.toMatch(/NaN|Infinity|<image|https:/);
    }
    for (const id of [
      "dumbbell",
      "barbell",
      "plates",
      "bench",
      "pulley",
      "machine",
      "band",
      "mat",
      "support",
    ] as EquipmentAssetId[]) {
      expect(
        renderToStaticMarkup(createElement(EquipmentAsset, { id })),
      ).toContain(`data-equipment="${id}"`);
    }
  });
  it("conserva IDs históricos, variantes y referencias válidas", () => {
    expect(new Set(MasterExercises.map((e) => e.id)).size).toBe(
      MasterExercises.length,
    );
    for (const e of MasterExercises) {
      for (const id of [...e.alternatives, ...e.variants])
        expect(MasterExercises.some((e) => e.id === id)).toBe(true);
      expect(e.aliases.length).toBeGreaterThan(0);
    }
    expect(requireExerciseIds(["row", "press"]).map((e) => e.id)).toEqual([
      "row",
      "press",
    ]);
    expect(() => requireExerciseIds(["Remo inventado"])).toThrow("desconocido");
  });
  it("mide recursos existentes sin contar validación pendiente como aprobada", () => {
    expect(catalogCoverage()).toMatchObject({
      total: 24,
      illustrations: 14,
      animations: 6,
      validated: 0,
    });
    for (const id of priorityVisualIds)
      expect(exerciseVisual(id).illustration?.key).toBe(id);
    expect(exerciseVisual("unknown")).toMatchObject({
      illustration: null,
      animation: null,
      status: "pending",
    });
  });
  it("no excluye ejercicios compatibles sin animación ni selecciona isométricos como repeticiones", () => {
    expect(
      compatibleMasterExercises(["Mancuernas", "Banco"]).some(
        (e) => e.id === "raise" && !e.animation,
      ),
    ).toBe(true);
    expect(
      compatibleMasterExercises(["Peso corporal"]).some(
        (e) => e.id === "plank-forearms",
      ),
    ).toBe(false);
    const d = blankDraft();
    d.levels.Gimnasio = "Familiarizado";
    const selected = selectExercises(
      d,
      { ...d.availability[0], equipment: ["Mancuernas", "Banco"] },
      0,
    );
    expect(
      selected.every((e) => MasterExercises.some((m) => m.id === e.id)),
    ).toBe(true);
  });
  it("remo y press mantienen sus huesos y apoyos a lo largo del ciclo", () => {
    for (const id of ["row", "press"] as const) {
      expect(catalogPose(id, 0)).toEqual(catalogPose(id, 1));
      for (let i = 0; i <= 200; i++) {
        const p = catalogPose(id, i / 200),
          j = joints(p, id);
        const distance = (
          a: { x: number; y: number },
          b: { x: number; y: number },
        ) => Math.hypot(a.x - b.x, a.y - b.y);
        expect(distance(j.shoulder, j.elbow)).toBeCloseTo(44, 7);
        expect(distance(j.elbow, j.hand)).toBeCloseTo(42, 7);
        if (id === "row") {
          const s = { x: j.shoulder.x - 9, y: j.shoulder.y },
            [u, f] = inverseArm(s, { x: 275, y: 241 }),
            h = endpoint(endpoint(s, 44, u), 42, f);
          expect(h.x).toBeCloseTo(275, 7);
          expect(h.y).toBeCloseTo(241, 7);
        }
        if (id === "press") {
          expect(j.ankle.x).toBeCloseTo(295, 7);
          expect(j.ankle.y).toBeCloseTo(350, 7);
          expect(j.shoulder.y).toBe(270);
          expect(j.hand.x).toBeCloseTo(j.elbow.x, 7);
        }
      }
    }
  });
});

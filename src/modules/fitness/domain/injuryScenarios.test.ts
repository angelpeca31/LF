import { describe, it, expect } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { blankDraft } from "./workspace";
import {
  blankInjury,
  injuryOptions,
  injuryScenarios,
  injurySignals,
  injuryErrors,
  validInjuryContext,
} from "./injuryScenarios";
import { evaluateSafety } from "../engine/TrainingSafetyEngine";
import { assessmentInput } from "./assessmentInput";
import { observationTarget } from "./observationTarget";
import { InjuryFollowup } from "../components/InjuryFollowup";
import { initialFitness } from "../data/fixtures";
import { validateStoredState } from "../data/vault";
function draft() {
  const d = blankDraft();
  d.answers = {
    P01: 30,
    P25: "No",
    P26: "No",
    P27: "No",
    P28: "No",
    P29: "No",
    P30: "No",
    P31: "No",
    P32: "No",
  };
  return d;
}
describe("Escenarios de lesión declarada, sin inferencia diagnóstica", () => {
  it("mantiene oculto el seguimiento sin respuesta relevante y conserva compatibilidad anterior", () => {
    const d = draft();
    expect(
      renderToStaticMarkup(
        createElement(InjuryFollowup, { draft: d, onChange: () => {} }),
      ),
    ).toBe("");
    expect(injuryErrors(undefined)).toEqual([]);
  });
  it("ofrece opciones sin exigir elegir una lesión y muestra escenario posquirúrgico", () => {
    const d = draft();
    d.answers.P27 = "Sí";
    d.injuryContext = blankInjury();
    expect(injuryScenarios(d).some((s) => s.title.includes("cirugía"))).toBe(
      true,
    );
    expect(evaluateSafety(d).allowed).toBe(false);
    expect(injuryErrors(d.injuryContext)).toEqual([]);
  });
  it("distingue las preguntas para cada categoría declarada sin diagnosticar", () => {
    const d = draft();
    d.answers.P25 = "Sí";
    const questions = new Set<string>();
    for (const type of [
      "Muscular",
      "Tendón",
      "Ligamento / esguince",
      "Articulación",
      "Hueso / fractura",
      "Espalda / columna",
      "Nervio",
    ]) {
      d.injuryContext = { ...blankInjury(), reportedType: type };
      const scenario = injuryScenarios(d).find((s) =>
        s.title.startsWith("Tipo declarado"),
      )!;
      expect(scenario.detail).toContain("no un diagnóstico");
      questions.add(JSON.stringify(scenario.questions));
    }
    expect(questions.size).toBe(7);
  });
  it("personaliza por zona sin convertir la localización en diagnóstico", () => {
    const d = draft();
    d.answers.P26 = "Sí";
    for (const region of injuryOptions.regions) {
      d.injuryContext = { ...blankInjury(), regions: [region] };
      expect(injuryScenarios(d).some((s) => s.title.includes(region))).toBe(
        true,
      );
      expect(evaluateSafety(d).allowed).toBe(false);
    }
  });
  it("suspende ante cada señal urgente incluso si la respuesta principal es negativa", () => {
    for (const sign of [
      "Deformidad tras una lesión",
      "Extremidad fría o azulada tras una lesión",
      "Cambio nuevo de control de orina o evacuación / adormecimiento genital",
    ]) {
      const d = draft();
      d.injuryContext = { ...blankInjury(), signs: [sign] };
      expect(injurySignals(d).urgent).toBe(true);
      expect(evaluateSafety(d)).toMatchObject({
        status: "suspended",
        urgent: true,
        allowed: false,
      });
    }
  });
  it("diferencia valoración prioritaria de alarma sin dar permiso de entrenamiento", () => {
    const d = draft();
    d.injuryContext = {
      ...blankInjury(),
      function: "No puedo apoyar o usar la zona",
    };
    expect(injurySignals(d)).toMatchObject({ urgent: false, prompt: true });
    expect(evaluateSafety(d)).toMatchObject({
      status: "professional",
      allowed: false,
    });
  });
  it("no anula dolor o restricciones por elegir antecedente resuelto", () => {
    const d = draft();
    d.answers.P25 = "Antecedente resuelto, sin molestias actuales";
    d.injuryContext = {
      ...blankInjury(),
      course: "Antecedente resuelto",
      painWhen: "Sin dolor actual",
    };
    expect(evaluateSafety(d).allowed).toBe(true);
    d.injuryContext.painWhen = "En reposo";
    expect(evaluateSafety(d).allowed).toBe(false);
  });
  it("valida la estructura, incompatibilidades y respaldos anteriores/nuevos", () => {
    expect(validInjuryContext({})).toBe(false);
    expect(validInjuryContext(blankInjury())).toBe(true);
    expect(
      injuryErrors({
        ...blankInjury(),
        restrictions: ["Ninguna declarada", "Carga / levantar peso"],
      }),
    ).toHaveLength(1);
    const s = initialFitness();
    s.workspace!.draft.injuryContext = blankInjury();
    expect(() => validateStoredState(s, s.workspace!.ownerId)).not.toThrow();
    (
      s.workspace!.draft as unknown as { injuryContext: unknown }
    ).injuryContext = {};
    expect(() => validateStoredState(s, s.workspace!.ownerId)).toThrow(
      /lesión/,
    );
  });
  it("incluye las variables en vigencia de evaluación y conserva el enlace al campo", () => {
    const d = draft();
    const before = assessmentInput(d);
    d.injuryContext = {
      ...blankInjury(),
      restrictions: ["Impacto / correr o saltar"],
    };
    expect(assessmentInput(d)).not.toBe(before);
    expect(
      observationTarget("Lesión: revisa las opciones.", false)?.anchor,
    ).toBe("injury-context");
  });
});

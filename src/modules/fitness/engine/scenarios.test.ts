import { describe, it, expect } from "vitest";
import { blankDraft } from "../domain/workspace";
import { evaluateSafety } from "./TrainingSafetyEngine";
import { assessmentErrors } from "../domain/questions";
import { assessmentInput } from "../domain/assessmentInput";
import { initialFitness } from "../data/fixtures";
import { recordAssessment } from "./FitnessAssessmentService";
import { generatePlan } from "./TrainingPlanGenerator";
import { approvePlan, startPlanned } from "../domain/planActions";
import { validateStoredState } from "../data/vault";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SafetyReview } from "../components/SafetyReview";
function draft() {
  const d = blankDraft();
  d.answers = {
    P01: 30,
    P07: "Mantener la condición física",
    P15: ["Gimnasio"],
    P20: 30,
    P25: "No",
    P26: "No",
    P27: "No",
    P28: "No",
    P29: "No",
    P30: "No",
    P31: "No",
    P32: "No",
    P33: 7,
    P34: ["Lunes"],
    P35: 30,
    P36: "18:00",
    P39: "Casa",
    P40: ["Peso corporal"],
  };
  d.levels.Gimnasio = "Inicial";
  d.availability = d.availability.map((day) => ({ ...day, enabled: true }));
  return d;
}
describe("Escenarios de respuestas y uso de la evaluación", () => {
  it("solo muestra contexto adicional cuando hay una respuesta relevante y explica el uso", () => {
    const d = draft();
    const render = () =>
      renderToStaticMarkup(
        createElement(SafetyReview, { draft: d, onChange: () => {} }),
      );
    expect(render()).not.toContain("Contexto adicional");
    expect(render()).toContain("Cómo se utiliza tu información");
    d.answers.P25 = "Sí";
    expect(render()).toContain("Contexto adicional");
    expect(render()).toContain("no equivale a una autorización verificada");
  });
  it("acepta respaldos previos sin contexto y rechaza contexto mal formado", () => {
    const s = initialFitness();
    expect(() => validateStoredState(s, s.workspace!.ownerId)).not.toThrow();
    s.workspace!.draft.healthContext = {
      timing: {},
      professionalReview: "no",
      reviewDate: "",
      instructions: "",
      changedSinceReview: "no-se",
    };
    expect(() => validateStoredState(s, s.workspace!.ownerId)).not.toThrow();
    (
      s.workspace!.draft.healthContext as unknown as { timing: unknown }
    ).timing = null;
    expect(() => validateStoredState(s, s.workspace!.ownerId)).toThrow(
      /Contexto/,
    );
  });
  it("distingue dato ausente, incertidumbre, negativa a responder y opción no aplicable", () => {
    const d = draft();
    delete d.answers.P25;
    expect(evaluateSafety(d).missingIds).toContain("P25");
    d.answers.P25 = "No sé";
    expect(evaluateSafety(d).uncertainIds).toContain("P25");
    expect(assessmentErrors(d)).toEqual([]);
    d.answers.P25 = "Prefiero no responder";
    expect(evaluateSafety(d).allowed).toBe(false);
    expect(assessmentErrors(d)).toEqual([]);
    d.answers.P25 = "No";
    d.answers.P32 = "No aplica";
    expect(evaluateSafety(d).allowed).toBe(true);
  });
  it("rechaza valores de edad y opciones de salud inválidas sin tratarlas como sanas", () => {
    for (const age of [0, 121, NaN, Infinity, 24.5, "24"]) {
      const d = draft();
      d.answers.P01 = age;
      expect(evaluateSafety(d).allowed).toBe(false);
    }
    const d = draft();
    d.answers.P28 = "respuesta desconocida";
    expect(evaluateSafety(d).missingIds).toContain("P28");
  });
  it("distingue antecedente resuelto de lesión actual sin ocultar dolor simultáneo", () => {
    const d = draft();
    d.answers.P25 = "Antecedente resuelto, sin molestias actuales";
    expect(evaluateSafety(d).status).toBe("standard");
    d.answers.P26 = "Sí";
    expect(evaluateSafety(d).reportedIds).toContain("P26");
    expect(evaluateSafety(d).allowed).toBe(false);
  });
  it("conserva todos los motivos y prioriza la alarma actual", () => {
    const d = draft();
    d.answers.P25 = "Sí";
    d.answers.P26 = "No sé";
    delete d.answers.P29;
    const s = evaluateSafety(d);
    expect(s.status).toBe("professional");
    expect(s.reportedIds).toContain("P25");
    expect(s.uncertainIds).toContain("P26");
    expect(s.missingIds).toContain("P29");
    d.answers.P31 = "Sí, ahora";
    expect(evaluateSafety(d)).toMatchObject({
      status: "suspended",
      urgent: true,
      allowed: false,
    });
  });
  it("una revisión declarada no reemplaza autorización verificada ni borra restricciones", () => {
    const d = draft();
    d.answers.P30 = "Sí";
    d.healthContext = {
      timing: { P30: "antecedente" },
      professionalReview: "realizada",
      reviewDate: "2026-11-01",
      instructions: "Solo lo indicado por el profesional",
      changedSinceReview: "no",
    };
    expect(evaluateSafety(d).allowed).toBe(false);
    expect(evaluateSafety(d).reasons.join(" ")).toContain("no desbloquea");
    expect(() => generatePlan(d, "owner", "a", 1)).toThrow();
  });
  it("permite confirmar información incierta sin generar y conserva su copia", () => {
    const state = initialFitness();
    state.workspace!.draft = draft();
    state.workspace!.draft.answers.P26 = "No sé";
    const saved = recordAssessment(state);
    expect(saved.record.draft.answers.P26).toBe("No sé");
    expect(saved.state.workspace!.plans).toHaveLength(0);
  });
  it("valida contexto de valoración, calendario, horas, equipamiento y disciplinas", () => {
    const d = draft();
    d.availability[0].minutes = NaN;
    d.availability[1].time = "25:00";
    d.availability[2].extraMinutes = 50;
    d.availability[3].equipment = [];
    d.levels.Gimnasio = "";
    expect(assessmentErrors(d).length).toBeGreaterThanOrEqual(5);
    const c = draft();
    c.healthContext = {
      timing: {},
      professionalReview: "realizada",
      reviewDate: "",
      instructions: "",
      changedSinceReview: "no",
    };
    expect(assessmentErrors(c).join(" ")).toContain("fecha");
  });
  it("navegar no duplica evaluaciones ni invalida propuestas; cambiar datos sí", () => {
    const state = initialFitness();
    state.workspace!.draft = draft();
    const saved = recordAssessment(state);
    const plan = generatePlan(
      saved.record.draft,
      saved.record.ownerId,
      saved.record.id,
      1,
    );
    saved.state.workspace!.draft = {
      ...saved.state.workspace!.draft,
      step: 4,
      advanced: true,
      updatedAt: "otro-instante",
    };
    expect(assessmentInput(saved.record.draft)).toBe(
      assessmentInput(saved.state.workspace!.draft),
    );
    expect(
      recordAssessment(saved.state).state.workspace!.assessments,
    ).toHaveLength(1);
    expect(() => approvePlan(saved.state, plan)).not.toThrow();
    saved.state.workspace!.draft.answers.P20 = 20;
    expect(() => approvePlan(saved.state, plan)).toThrow(/cambió/);
  });
  it("un cambio de salud bloquea iniciar una sesión del plan sin modificar el historial", () => {
    const state = initialFitness();
    state.workspace!.draft = draft();
    const saved = recordAssessment(state);
    const plan = generatePlan(
      saved.record.draft,
      saved.record.ownerId,
      saved.record.id,
      1,
    );
    const approved = approvePlan(saved.state, plan);
    const snapshot = JSON.stringify(approved.sessions);
    approved.workspace!.draft.answers.P26 = "Sí";
    expect(() => startPlanned(approved, plan.sessions[0].id)).toThrow(/dolor/);
    expect(JSON.stringify(approved.sessions)).toBe(snapshot);
  });
});

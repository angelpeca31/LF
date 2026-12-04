import { describe, it, expect } from "vitest";
import { blankDraft } from "../domain/workspace";
import {
  questions,
  assessmentErrors,
  assessmentPath,
  assessmentQuestions,
  quickSteps,
} from "../domain/questions";
import { evaluateSafety } from "./TrainingSafetyEngine";
import { generatePlan } from "./TrainingPlanGenerator";
import { validatePlan } from "./TrainingPlanValidator";
import {
  progressionAdvice,
  conservativeAdjustment,
} from "./TrainingProgressionEngine";
import { recordAssessment } from "./FitnessAssessmentService";
import { initialFitness } from "../data/fixtures";
import { approvePlan, rescheduleSession } from "../domain/planActions";
import {
  encryptState,
  decryptState,
  deriveKey,
  newSalt,
  validateStoredState,
} from "../data/vault";
import { startSession } from "../domain/training";
export function completeDraft() {
  const draft = blankDraft();
  draft.answers = {
    P01: 30,
    P07: "Mantener la condición física",
    P12: "Menos de 3 meses",
    P13: "No",
    P15: ["Gimnasio"],
    P16: "Inicial",
    P19: "Moderada",
    P20: 30,
    P25: "No",
    P26: "No",
    P27: "No",
    P28: "No",
    P29: "No",
    P30: "No",
    P31: "No",
    P32: "No",
    P33: 3,
    P34: ["Lunes", "Miércoles", "Viernes"],
    P35: 45,
    P36: "18:00",
    P39: "Casa",
    P40: ["Peso corporal"],
    P62: "Previa aprobación",
  };
  draft.levels.Gimnasio = "Inicial";
  draft.availability = draft.availability.map((day) => ({
    ...day,
    enabled: [1, 3, 5].includes(day.day),
    minutes: 45,
  }));
  return draft;
}
describe("Evaluación y límites de seguridad", () => {
  it("el recorrido breve pide solo 14 preguntas, niveles y un calendario sin duplicados", () => {
    const draft = completeDraft();
    expect(assessmentPath(false)).toEqual([0, 2, 4, 6, 5, 10]);
    expect(quickSteps.flatMap((step) => step.ids)).toHaveLength(14);
    draft.step = 5;
    expect(assessmentQuestions(draft)).toEqual([]);
    for (const id of ["P12", "P13", "P16", "P19", "P62"])
      delete draft.answers[id];
    expect(assessmentErrors(draft)).toEqual([]);
    expect(() => generatePlan(draft, "owner", "a", 1)).not.toThrow();
    draft.step = 4;
    expect(assessmentQuestions(draft).map((q) => q.id)).toEqual([
      "P25",
      "P26",
      "P27",
      "P28",
      "P29",
      "P30",
      "P31",
      "P32",
    ]);
    delete draft.answers.P25;
    expect(evaluateSafety(draft).allowed).toBe(false);
    expect(assessmentPath(true)).toHaveLength(11);
  });
  it("mantiene 64 identificadores únicos y metadatos", () => {
    expect(questions).toHaveLength(64);
    expect(new Set(questions.map((item) => item.id)).size).toBe(64);
    expect(questions.at(-1)?.id).toBe("P64");
    expect(
      questions.every(
        (item) =>
          item.variable &&
          item.sensitivity &&
          item.options &&
          typeof item.required === "boolean",
      ),
    ).toBe(true);
  });
  it("caso 10: datos incompletos no autorizan generar", () => {
    expect(evaluateSafety(blankDraft()).allowed).toBe(false);
    expect(() =>
      generatePlan(blankDraft(), "owner", "assessment", 1, "2026-12-03"),
    ).toThrow();
  });
  it("caso 7: alarma actual suspende y orienta a atención urgente", () => {
    const draft = completeDraft();
    draft.answers.P31 = "Sí, ahora";
    expect(evaluateSafety(draft)).toMatchObject({
      status: "suspended",
      allowed: false,
      urgent: true,
    });
  });
  it("caso 6: restricción reportada necesita valoración", () => {
    const draft = completeDraft();
    draft.answers.P30 = "Sí";
    expect(evaluateSafety(draft).status).toBe("professional");
    expect(() => generatePlan(draft, "owner", "assessment", 1)).toThrow();
  });
  it("no genera para menores o respuestas desconocidas", () => {
    const draft = completeDraft();
    draft.answers.P01 = 17;
    expect(evaluateSafety(draft).allowed).toBe(false);
    draft.answers.P01 = 30;
    draft.answers.P28 = "No sé";
    expect(evaluateSafety(draft).status).toBe("missing");
    expect(evaluateSafety(draft).reasons.join(" ")).toContain("P28");
    expect(evaluateSafety(draft).reasons.join(" ")).toContain("está guardada");
  });
  it("una lesión prevalece sobre la incertidumbre y no se presenta como un campo vacío", () => {
    const draft = completeDraft();
    draft.answers.P25 = "Sí";
    draft.answers.P26 = "No sé";
    expect(evaluateSafety(draft)).toMatchObject({
      status: "professional",
      allowed: false,
    });
    expect(evaluateSafety(draft).reasons.join(" ")).toContain("valoración");
    expect(() => generatePlan(draft, "owner", "assessment", 1)).toThrow();
  });
  it("rechaza valores imposibles y opciones ajenas al esquema", () => {
    const draft = completeDraft();
    draft.answers.P01 = -1;
    draft.answers.P07 = "invalido";
    expect(assessmentErrors(draft).length).toBeGreaterThan(0);
  });
});
describe("Generación local y versiones", () => {
  it("caso 1: casa sin equipo respeta equipamiento y tiempo", () => {
    const draft = completeDraft();
    const plan = generatePlan(draft, "owner", "assessment", 1, "2026-12-03");
    expect(plan.sessions.length).toBeGreaterThan(0);
    expect(plan.approved).toBe(false);
    expect(() => validatePlan(plan, draft)).not.toThrow();
    expect(
      plan.sessions.every(
        (item) =>
          item.minutes <= 45 && item.exercises.every((row) => row.load === 0),
      ),
    ).toBe(true);
  });
  it("caso 2: hipertrofia intermedia usa esfuerzo, no kg inventados", () => {
    const draft = completeDraft();
    draft.answers.P07 = "Ganar masa muscular";
    draft.levels.Gimnasio = "Familiarizado";
    draft.availability.forEach(
      (day) => (day.equipment = ["Mancuernas", "Banco", "Peso corporal"]),
    );
    const plan = generatePlan(draft, "owner", "assessment", 1, "2026-12-03");
    expect(
      plan.sessions
        .flatMap((item) => item.exercises)
        .some((item) => item.load === null),
    ).toBe(true);
    expect(
      plan.sessions
        .flatMap((item) => item.exercises)
        .every((item) => item.rir >= 2 && item.rpe <= 8),
    ).toBe(true);
  });
  it("caso 3: medio maratón no se reemplaza por un plan genérico", () => {
    const draft = completeDraft();
    draft.answers.P07 = "Preparar una competencia";
    draft.answers.P15 = ["Running"];
    draft.levels.Running = "Avanzado";
    expect(() => generatePlan(draft, "owner", "assessment", 1)).toThrow(
      /competitiva/,
    );
  });
  it("caso 4: híbrido alterna modalidades dentro de un plan", () => {
    const draft = completeDraft();
    draft.answers.P15 = ["Gimnasio", "Running"];
    draft.levels.Running = "Inicial";
    const plan = generatePlan(draft, "owner", "assessment", 1, "2026-12-03");
    expect(new Set(plan.sessions.map((item) => item.modality)).size).toBe(2);
    expect(new Set(plan.sessions.map((item) => item.date)).size).toBe(
      plan.sessions.length,
    );
  });
  it("caso 5: solo dos días no produce sesiones adicionales", () => {
    const draft = completeDraft();
    draft.availability.forEach(
      (day) => (day.enabled = [1, 5].includes(day.day)),
    );
    const plan = generatePlan(draft, "owner", "assessment", 1, "2026-12-03");
    expect(plan.sessions).toHaveLength(8);
  });
  it("el validador rechaza ejercicios inventados y sesiones demasiado largas", () => {
    const draft = completeDraft();
    const plan = generatePlan(draft, "owner", "assessment", 1, "2026-12-03");
    plan.sessions[0].exercises[0].exerciseId = "inexistente";
    expect(() => validatePlan(plan, draft)).toThrow();
    plan.sessions[0].exercises[0].exerciseId = "squat";
    plan.sessions[0].minutes = 99;
    expect(() => validatePlan(plan, draft)).toThrow();
  });
  it("no duplica el plan al aprobarlo dos veces y conserva versión previa", () => {
    let state = initialFitness();
    const draft = completeDraft();
    state.workspace!.draft = draft;
    state.workspace!.assessments = [
      {
        id: "a",
        ownerId: state.workspace!.ownerId,
        createdAt: new Date().toISOString(),
        draft,
      },
    ];
    const plan = generatePlan(
      draft,
      state.workspace!.ownerId,
      "a",
      1,
      "2026-12-03",
    );
    state = approvePlan(state, plan);
    expect(() => approvePlan(state, plan)).toThrow(/duplicado/);
    expect(state.workspace!.plans[0].approved).toBe(true);
  });
  it("caso 9: generar otra propuesta no modifica el plan anterior", () => {
    const draft = completeDraft();
    const old = generatePlan(draft, "owner", "a", 1, "2026-12-03");
    const snapshot = JSON.stringify(old);
    draft.answers.P07 = "Mejorar resistencia muscular";
    const next = generatePlan(draft, "owner", "b", 2, "2026-12-03");
    expect(next.version).toBe(2);
    expect(JSON.stringify(old)).toBe(snapshot);
  });
  it("dolor y fatiga nunca producen incrementos automáticos", () => {
    expect(progressionAdvice([]).rule).toBe("insufficient-data");
    expect(
      progressionAdvice([
        {
          id: "f",
          sessionId: "s",
          date: "2026-12-03",
          rpe: 6,
          fatigue: 3,
          pain: true,
          technique: "Controlada",
          recovered: "Sí",
          notes: "",
        },
      ]),
    ).toMatchObject({ rule: "pain-stop", increase: false });
  });
  it("reprogramar detecta choque con consulta u otro evento", () => {
    let state = initialFitness();
    const draft = completeDraft();
    state.workspace!.draft = draft;
    state.workspace!.assessments = [
      {
        id: "a",
        ownerId: state.workspace!.ownerId,
        createdAt: "2026-12-03",
        draft,
      },
    ];
    const plan = generatePlan(draft, state.workspace!.ownerId, "a", 1);
    state = approvePlan(state, plan);
    const session = state.workspace!.plans[0].sessions[0];
    expect(() =>
      rescheduleSession(state, session.id, session.date, "17:30", [
        { date: session.date, time: "17:30", minutes: 30 },
      ]),
    ).toThrow(/conflicto/);
  });
});
describe("Caso 8: recuperación cifrada y aislamiento de perfiles", () => {
  it("conserva compatibilidad con contenedores anteriores y pausa el cronómetro al recuperar", async () => {
    const state = startSession(initialFitness(), "body");
    state.sessions[0].timerStartedAt = 1000;
    state.sessions[0].updatedAt = new Date(4000).toISOString();
    state.sessions[0].elapsedMs = 500;
    const salt = newSalt();
    const key = await deriveKey("frase-anterior-de-prueba", salt, 310000);
    const envelope = await encryptState(state, key, salt, 310000);
    delete envelope.iterations;
    const restored = await decryptState(envelope, "frase-anterior-de-prueba");
    expect(restored.iterations).toBe(310000);
    expect(restored.state.sessions[0]).toMatchObject({
      paused: true,
      elapsedMs: 3500,
    });
  });
  it("recupera sesión interrumpida sin revelar el texto almacenado", async () => {
    const state = startSession(initialFitness(), "body");
    state.workspace!.draft.answers.P25 = "Sí";
    const salt = newSalt();
    const key = await deriveKey("frase-de-prueba-unica", salt);
    const envelope = await encryptState(state, key, salt);
    expect(JSON.stringify(envelope)).not.toContain("P25");
    expect(JSON.stringify(envelope)).not.toContain("Peso corporal");
    const recovered = await decryptState(envelope, "frase-de-prueba-unica");
    expect(recovered.state.sessions[0]).toEqual(state.sessions[0]);
    expect(recovered.state.workspace!.draft.answers.P25).toBe("Sí");
  });
  it("rechaza frase incorrecta o cambio de propietario", async () => {
    const state = initialFitness();
    const salt = newSalt();
    const key = await deriveKey("otra-frase-prueba-privada", salt);
    const envelope = await encryptState(state, key, salt);
    await expect(
      decryptState(envelope, "clave-diferente-de-prueba"),
    ).rejects.toThrow();
    await expect(
      decryptState(
        { ...envelope, ownerId: "otra-persona" },
        "otra-frase-prueba-privada",
      ),
    ).rejects.toThrow();
  });
  it("valida estructura y propiedad antes de restaurar", () => {
    const state = initialFitness();
    expect(() => validateStoredState({ sessions: [] }, "a")).toThrow();
    expect(() => validateStoredState(state, "otro")).toThrow();
    expect(() =>
      validateStoredState(state, state.workspace!.ownerId),
    ).not.toThrow();
  });
});

describe("Evaluaciones y propuestas conservadoras", () => {
  it("guarda una copia independiente e impide duplicar el mismo borrador", () => {
    const state = initialFitness();
    state.workspace!.draft = completeDraft();
    const saved = recordAssessment(state);
    expect(
      recordAssessment(saved.state).state.workspace!.assessments,
    ).toHaveLength(1);
    saved.state.workspace!.draft.answers.P01 = 40;
    expect(saved.record.draft.answers.P01).toBe(30);
    expect(
      recordAssessment(saved.state).state.workspace!.assessments,
    ).toHaveLength(2);
  });
  it("reduce esfuerzo futuro sin alterar la versión aprobada ni imponer cargas", () => {
    let state = initialFitness();
    state.workspace!.draft = completeDraft();
    const saved = recordAssessment(state);
    state = approvePlan(
      saved.state,
      generatePlan(
        saved.record.draft,
        saved.record.ownerId,
        saved.record.id,
        1,
      ),
    );
    state.workspace!.feedback.push({
      id: "f",
      sessionId: "s",
      date: "2026-12-03",
      rpe: 8,
      fatigue: 8,
      pain: false,
      technique: "Controlada",
      recovered: "No",
      notes: "",
    });
    const before = JSON.stringify(state.workspace!.plans);
    const proposal = conservativeAdjustment(state);
    expect(proposal.approved).toBe(false);
    expect(proposal.version).toBe(2);
    expect(
      proposal.sessions
        .flatMap((s) => s.exercises)
        .every((e) => e.rpe <= 5 && e.sets >= 1),
    ).toBe(true);
    expect(JSON.stringify(state.workspace!.plans)).toBe(before);
    state.workspace!.feedback[0].pain = true;
    expect(() => conservativeAdjustment(state)).toThrow();
  });
});

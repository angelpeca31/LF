import { describe, it, expect } from "vitest";
import { initialFitness } from "../data/fixtures";
import { startSession, sessionProgress, type Session } from "./training";
import {
  completeActiveSet,
  saveSetDraft,
  setDraft,
  pauseRest,
  resumeRest,
  startRest,
  expireRest,
  previousExercise,
  previousSetLabel,
  replaceActiveExercise,
} from "./activeTraining";
import {
  validateStoredState,
  deriveKey,
  newSalt,
  encryptState,
  decryptState,
} from "../data/vault";
const setup = () =>
  startSession(initialFitness(), "full", "2026-12-04", "test-active");
describe("Registro compacto y descanso recuperable", () => {
  it("recupera notas, borradores y descanso en un perfil cifrado", async () => {
    let state = setup();
    const row = state.sessions[0].exercises[0];
    state = saveSetDraft(state, "test-active", row.id, 0, {
      reps: "9",
      note: "Nota de prueba",
    });
    state.sessions[0] = pauseRest(
      startRest(state.sessions[0], 45, 1000),
      11000,
    );
    const salt = newSalt(),
      key = await deriveKey("prueba-local-sin-datos-reales", salt),
      envelope = await encryptState(state, key, salt);
    const restored = (
      await decryptState(envelope, "prueba-local-sin-datos-reales")
    ).state;
    expect(restored.sessions[0].restTimer?.remainingMs).toBe(35000);
    expect(setDraft(restored.sessions[0].exercises[0], 0)).toMatchObject({
      reps: "9",
      note: "Nota de prueba",
      rpe: "",
      rir: "",
    });
  });
  it("conserva borradores incompletos al serializar sin convertir esfuerzo ausente en cero", () => {
    const s = setup(),
      id = s.sessions[0].exercises[0].id;
    const draft = saveSetDraft(s, "test-active", id, 0, {
      reps: "",
      rpe: "",
      rir: "",
      note: "Prueba de recuperación",
    });
    const restored = validateStoredState(JSON.parse(JSON.stringify(draft)));
    expect(setDraft(restored.sessions[0].exercises[0], 0)).toMatchObject({
      reps: "",
      rpe: "",
      rir: "",
      note: "Prueba de recuperación",
    });
    expect(restored.sessions[0].exercises[0].sets[0].reps).toBe(10);
    expect(() => completeActiveSet(restored, "test-active", id, 0)).toThrow(
      "Completa",
    );
  });
  it("completa una sola serie, conserva dosis/objetivos y deja esfuerzo vacío", () => {
    let s = setup();
    const original = s.routines,
      id = s.sessions[0].exercises[0].id;
    s = saveSetDraft(s, "test-active", id, 0, { reps: "8", weight: "0" });
    const next = completeActiveSet(s, "test-active", id, 0, 1000),
      e = next.sessions[0].exercises[0];
    expect(e.sets[0]).toMatchObject({
      done: true,
      reps: 8,
      weight: 0,
      loadKnown: true,
    });
    expect(e.sets[0].rpe).toBeUndefined();
    expect(e.sets[0].rir).toBeUndefined();
    expect(e.targets?.[0]).toEqual({ reps: 10, weight: 0 });
    expect(e.rest).toBe(60);
    expect(e.sets).toHaveLength(2);
    expect(next.routines).toBe(original);
    expect(completeActiveSet(next, "test-active", id, 0, 9000)).toBe(next);
    expect(sessionProgress(next.sessions[0]).done).toBe(1);
  });
  it("no completa entradas inválidas ni una sesión pausada", () => {
    let s = setup();
    const id = s.sessions[0].exercises[0].id;
    s = saveSetDraft(s, "test-active", id, 0, { rpe: "11" });
    expect(() => completeActiveSet(s, "test-active", id, 0)).toThrow("RPE");
    s.sessions[0].paused = true;
    expect(() => saveSetDraft(s, "test-active", id, 0, { reps: "9" })).toThrow(
      "Reanuda",
    );
    expect(() => completeActiveSet(s, "test-active", id, 0)).toThrow("Reanuda");
  });
  it("inicia opcionalmente el descanso prescrito sin reiniciarlo por doble finalización", () => {
    let s = setup();
    const id = s.sessions[0].exercises[0].id;
    s.sessions[0].restTimer = { duration: 20, autoStart: true };
    s = completeActiveSet(s, "test-active", id, 0, 1000);
    expect(s.sessions[0].restUntil).toBe(61000);
    expect(s.sessions[0].exercises[0].rest).toBe(60);
    expect(
      completeActiveSet(s, "test-active", id, 0, 3000).sessions[0].restUntil,
    ).toBe(61000);
  });
  it("pausa, recupera, ajusta, reinicia y vence una única vez por fecha absoluta", () => {
    let s = setup();
    s.sessions[0] = startRest(s.sessions[0], 60, 1000);
    const paused = pauseRest(s.sessions[0], 11000);
    expect(paused.restTimer?.remainingMs).toBe(50000);
    expect(paused.restUntil).toBeUndefined();
    const restored = JSON.parse(JSON.stringify(paused)) as Session;
    s.sessions[0] = resumeRest(restored, 20000);
    expect(s.sessions[0].restUntil).toBe(70000);
    expect(expireRest(s, "test-active", 61000, 80000)).toBe(s);
    expect(expireRest(s, "test-active", 70000, 69000)).toBe(s);
    s = expireRest(s, "test-active", 70000, 80000);
    expect(s.sessions[0].restTimer?.endedAt).toBe(70000);
    expect(expireRest(s, "test-active", 70000, 90000)).toBe(s);
    expect(startRest(s.sessions[0], 30, 90000).restUntil).toBe(120000);
    expect(startRest(s.sessions[0], 0).restUntil).toBeUndefined();
  });
  it("consulta solo sesiones completadas y cargas conocidas sin inventar esfuerzo", () => {
    const s = setup(),
      current = s.sessions[0];
    expect(previousExercise(s.sessions, current, "squat")).toBeUndefined();
    const older = structuredClone(current);
    older.id = "old";
    older.date = "2026-12-01";
    older.status = "completed";
    older.exercises[0].sets[0] = {
      reps: 7,
      weight: 5,
      done: true,
      loadKnown: false,
    };
    const newer = structuredClone(older);
    newer.id = "new";
    newer.date = "2026-12-03";
    newer.exercises[0].sets[0] = { reps: 9, weight: 6, done: true };
    expect(
      previousExercise([newer, current, older], current, "squat")?.date,
    ).toBe("2026-12-03");
    expect(previousSetLabel(newer.exercises[0].sets[0])).toBe("9 reps · 6 kg");
    expect(previousSetLabel(older.exercises[0].sets[0])).toContain(
      "sin registrar",
    );
  });
  it("sustituye solo alternativas admitidas sin alterar carga, series o descanso", () => {
    let s = setup();
    s.workspace!.draft.availability.forEach((day) => {
      day.equipment = ["Peso corporal", "Mancuernas"];
    });
    const row = s.sessions[0].exercises[0];
    s = saveSetDraft(s, "test-active", row.id, 0, { reps: "9" });
    const next = replaceActiveExercise(s, "test-active", row.id, "bridge");
    const e = next.sessions[0].exercises[0];
    expect(e.exerciseId).toBe("bridge");
    expect(e.sets).toBe(s.sessions[0].exercises[0].sets);
    expect(e.rest).toBe(60);
    expect(e.setDrafts).toBeUndefined();
    expect(next.routines).toBe(s.routines);
  });
});

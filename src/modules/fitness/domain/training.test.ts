import { describe, expect, it } from "vitest";
import { initialFitness } from "../data/fixtures";
import {
  startSession,
  updateSet,
  finishSession,
  sessionProgress,
  saveRoutine,
  deleteRoutine,
  dailyTraining,
  trainingStats,
  exerciseProgress,
  validatePreferences,
  validateRoutine,
  sessionVolume,
  weekday,
} from "./training";
import type { FitnessState } from "./training";
function started() {
  return startSession(initialFitness(), "body", "2026-12-03", "session");
}
function completed(): FitnessState {
  let state = started();
  for (const exercise of state.sessions[0].exercises)
    for (let index = 0; index < exercise.sets.length; index++)
      state = updateSet(state, "session", exercise.id, index, { done: true });
  return finishSession(state, "session", 30);
}
describe("Rutinas y preferencias", () => {
  it("rechaza series, cargas y ejercicios duplicados inválidos", () => {
    for (const patch of [
      { sets: 0 },
      { sets: 11 },
      { reps: 0 },
      { weight: -1 },
      { weight: 0.1 },
      { rest: 301 },
    ]) {
      const routine = structuredClone(initialFitness().routines[0]);
      Object.assign(routine.exercises[0], patch);
      expect(() => validateRoutine(routine)).toThrow();
    }
    const routine = initialFitness().routines[0];
    routine.exercises.push({ ...routine.exercises[0], id: "other" });
    expect(() => validateRoutine(routine)).toThrow(/repitas/);
  });
  it("valida días, duración, hora y rutina elegida", () => {
    const state = initialFitness();
    for (const patch of [
      { days: [] },
      { days: [1, 1] },
      { days: [8] },
      { minutes: 0 },
      { time: "25:00" },
      { routineId: "missing" },
    ])
      expect(() =>
        validatePreferences({ ...state.preferences, ...patch }, state.routines),
      ).toThrow();
    expect(() =>
      validatePreferences(state.preferences, state.routines),
    ).not.toThrow();
  });
  it("conserva el historial de la sesión al editar una rutina", () => {
    const state = started();
    const routine = structuredClone(state.routines[1]);
    routine.name = "Editada";
    routine.exercises[0].weight = 20;
    const next = saveRoutine(state, routine);
    expect(next.sessions[0].routineName).toBe("Peso corporal · ejemplo");
    expect(next.sessions[0].exercises[0].sets[0].weight).toBe(0);
  });
  it("impide eliminar la rutina del plan o de una sesión activa", () => {
    const state = started();
    expect(() => deleteRoutine(state, "full")).toThrow(/plan semanal/);
    expect(() => deleteRoutine(state, "body")).toThrow(/activa/);
  });
  it("permite eliminar otra rutina y conserva las sesiones completadas", () => {
    const state = completed();
    expect(deleteRoutine(state, "body").sessions).toEqual(state.sessions);
  });
});
describe("Registro de sesiones", () => {
  it("inicia con copias de las series y progreso cero", () => {
    const state = started();
    expect(sessionProgress(state.sessions[0])).toEqual({ done: 0, total: 4 });
    expect(state.sessions[0].exercises[0].sets[0]).not.toBe(
      state.sessions[0].exercises[0].sets[1],
    );
  });
  it("impide iniciar dos sesiones o una rutina inexistente", () => {
    expect(() => startSession(started(), "full")).toThrow(/en curso/);
    expect(() => startSession(initialFitness(), "missing")).toThrow(
      /no existe/,
    );
  });
  it("actualiza una sola serie sin mutar el estado anterior", () => {
    const previous = started();
    const next = updateSet(previous, "session", "bridge-row", 0, {
      reps: 15,
      weight: 10,
      done: true,
    });
    expect(next.sessions[0].exercises[0].sets[0]).toEqual({
      reps: 15,
      weight: 10,
      done: true,
    });
    expect(previous.sessions[0].exercises[0].sets[0].done).toBe(false);
    expect(next.sessions[0].exercises[0].sets[1].done).toBe(false);
  });
  it("rechaza series o sesiones inexistentes y cargas inválidas", () => {
    const state = started();
    expect(() =>
      updateSet(state, "none", "bridge-row", 0, { done: true }),
    ).toThrow();
    expect(() =>
      updateSet(state, "session", "bridge-row", 10, { done: true }),
    ).toThrow();
    expect(() =>
      updateSet(state, "session", "bridge-row", 0, { weight: 501 }),
    ).toThrow();
  });
  it("no completa sesiones con series pendientes", () =>
    expect(() => finishSession(started(), "session", 30)).toThrow(
      /todas las series/,
    ));
  it("valida duración y no permite volver a editar o finalizar historial", () => {
    let state = completed();
    expect(() => finishSession(state, "session", 20)).toThrow();
    expect(() =>
      updateSet(state, "session", "bridge-row", 0, { done: false }),
    ).toThrow();
    state = {
      ...state,
      sessions: state.sessions.map((item) => ({ ...item, status: "active" })),
    };
    for (const value of [0, 601, 1.5])
      expect(() => finishSession(state, "session", value)).toThrow(/duración/);
  });
  it("suma volumen solo de series completadas y carga externa", () => {
    const state = updateSet(started(), "session", "bridge-row", 0, {
      reps: 12,
      weight: 5,
      done: true,
    });
    expect(sessionVolume(state.sessions[0])).toBe(60);
    expect(trainingStats(state)).toEqual({ count: 0, minutes: 0, volume: 0 });
  });
  it("registra minutos y cumplimiento diario al finalizar, sin duplicar", () => {
    const state = completed();
    expect(trainingStats(state)).toEqual({ count: 1, minutes: 30, volume: 0 });
    expect(dailyTraining(state, "2026-12-03").completed).toBe(1);
    expect(dailyTraining(state, "2026-12-04").completed).toBe(0);
  });
  it("desmarcar una serie vuelve a impedir finalizar", () => {
    let state = completed();
    state = {
      ...state,
      sessions: state.sessions.map((item) => ({ ...item, status: "active" })),
    };
    state = updateSet(state, "session", "bridge-row", 0, { done: false });
    expect(() => finishSession(state, "session", 30)).toThrow(/todas/);
    expect(sessionProgress(state.sessions[0]).done).toBe(3);
  });
});
describe("Calendario e historial", () => {
  it("muestra la rutina realizada aunque sea distinta de la programada", () => {
    const state = completed();
    expect(dailyTraining(state, "2026-12-03").recordedRoutineName).toBe(
      "Peso corporal · ejemplo",
    );
    expect(dailyTraining(state, "2026-12-03").routine?.name).toBe(
      "Cuerpo completo · ejemplo",
    );
  });
  it("resuelve lunes y domingo sin depender de la zona horaria del host", () => {
    expect(weekday("2026-11-30")).toBe(1);
    expect(weekday("2026-12-06")).toBe(7);
  });
  it("no fija un objetivo de entrenamiento para descanso sin sesión", () => {
    const state = initialFitness();
    state.preferences.days = [1];
    expect(dailyTraining(state, "2026-12-03")).toMatchObject({
      scheduled: false,
      target: 0,
      completed: 0,
    });
  });
  it("completar fuera del plan cuenta como una sesión del día", () => {
    const state = completed();
    state.preferences.days = [1];
    expect(dailyTraining(state, "2026-12-03")).toMatchObject({
      scheduled: false,
      target: 1,
      completed: 1,
    });
  });
  it("compara registros del mismo ejercicio, excluyendo sesiones en curso", () => {
    const state = completed();
    const next = startSession(state, "body", "2026-12-03", "second");
    expect(exerciseProgress(next, "bridge")).toHaveLength(1);
    expect(exerciseProgress(next, "squat")).toEqual([]);
  });
  it("eliminar una sesión revierte estadísticas y cumplimiento", () => {
    const state = completed();
    state.sessions = [];
    expect(trainingStats(state).count).toBe(0);
    expect(dailyTraining(state, "2026-12-03").completed).toBe(0);
  });
});

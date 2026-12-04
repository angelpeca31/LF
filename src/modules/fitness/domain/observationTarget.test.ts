import { describe, it, expect } from "vitest";
import { questionTarget, observationTarget } from "./observationTarget";
describe("Destino de las observaciones", () => {
  it("abre edad desde salud o resumen y respeta la posición breve del objetivo", () => {
    expect(observationTarget("P01: completa una edad válida.", false)).toEqual({
      stage: 0,
      anchor: "question-P01",
      advanced: false,
    });
    expect(questionTarget("P07", false)?.stage).toBe(0);
    expect(questionTarget("P07", true)?.stage).toBe(1);
  });
  it("dirige a preguntas de salud y activa ampliado solo para un campo complementario", () => {
    expect(questionTarget("P25", false)).toEqual({
      stage: 4,
      anchor: "question-P25",
      advanced: false,
    });
    expect(questionTarget("P51", false)).toEqual({
      stage: 8,
      anchor: "question-P51",
      advanced: true,
    });
  });
  it("localiza calendario, día concreto, nivel y campos de valoración", () => {
    expect(questionTarget("P35", false)?.anchor).toBe("assessment-calendar");
    expect(observationTarget("Día 3: revisa hora", false)?.anchor).toBe(
      "availability-3",
    );
    expect(
      observationTarget("Nivel en Gimnasio: selecciona tu experiencia.", false)
        ?.anchor,
    ).toBe("level-Gimnasio");
    expect(
      observationTarget("Fecha de valoración: indica fecha.", false)?.anchor,
    ).toBe("health-review-date");
    expect(
      observationTarget(
        "Indicaciones de valoración: indica lo recibido.",
        false,
      )?.anchor,
    ).toBe("health-review-instructions");
  });
  it("no inventa un destino para información general o identificadores desconocidos", () => {
    expect(
      observationTarget("Sin alertas actuales declaradas.", false),
    ).toBeNull();
    expect(questionTarget("P99", false)).toBeNull();
  });
});

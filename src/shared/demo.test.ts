import { describe, expect, it } from "vitest";
import { durationMinutes, formatDuration } from "./demo";
describe("Duración de descanso", () => {
  it("calcula el cruce de medianoche", () =>
    expect(durationMinutes("22:45", "06:30")).toBe(465));
  it("calcula un descanso en el mismo día", () =>
    expect(durationMinutes("13:10", "14:00")).toBe(50));
  it("no interpreta horas iguales como un día completo", () =>
    expect(durationMinutes("08:00", "08:00")).toBe(0));
  it("expresa las duraciones sin decimales de horas", () =>
    expect(formatDuration(465)).toBe("7 h 45 min"));
});

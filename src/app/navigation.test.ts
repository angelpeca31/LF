import { describe, expect, it } from "vitest";
import { renderToString } from "react-dom/server";
import { createElement } from "react";
import { MemoryRouter } from "react-router";
import { App } from "./App";
import { navigation } from "./navigation";
describe("Navegación inicial", () => {
  it("mantiene Mi personaje fuera de la navegación principal", () => {
    expect(
      navigation.some((item) => String(item.path) === "/mi-personaje"),
    ).toBe(false);
  });
  for (const path of [
    ...navigation.map((item) => item.path),
    "/salud/sueno",
    "/mi-personaje",
  ]) {
    it(`resuelve ${path} sin mostrar un error de ruta`, () => {
      const html = renderToString(
        createElement(
          MemoryRouter,
          { initialEntries: [path] },
          createElement(App),
        ),
      );
      expect(html).toContain('id="module-title"');
      expect(html).not.toContain("Página no encontrada");
      expect(html).toMatch(
        /Vista de demostración|Sin datos personales ni servicios conectados|Modo temporal/,
      );
    });
  }
  it("ofrece recuperación ante una ruta desconocida", () => {
    const html = renderToString(
      createElement(
        MemoryRouter,
        { initialEntries: ["/inexistente"] },
        createElement(App),
      ),
    );
    expect(html).toContain("Página no encontrada");
    expect(html).toContain("Volver al inicio");
  });
});

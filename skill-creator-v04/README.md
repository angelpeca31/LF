# Skill Creator Portable v1.0
## Especificación de cierre de Fase 1 · v0.4

Fecha: 15 de noviembre de 2026. Base de diseño para implementar la Fase 2.

**Alcance acordado.** Windows, macOS y Linux. Adaptadores locales para Codex, Claude Code, Cursor y OpenCode. Núcleo determinista y funciones semánticas mediante un proveedor opcional, según [ADR-001](docs/decisions/ADR-001.md).

**Decisiones incorporadas en v0.4.** Contratos JSON internos versión 1, evaluación declarativa, CLI con planificación de escrituras sensibles y primera implementación con CPython 3.12–3.14 y PyYAML 6.0.3. La licencia propuesta para el código del proyecto es MIT, sujeta a ratificación del titular antes de distribuirlo bajo esa licencia. Cada Skill conserva su propia licencia cuando se declara. El alcance de IA incluye un proveedor simulado y una interfaz inyectable; la selección de integraciones comerciales queda para una decisión posterior.

- [Contratos y arquitectura](docs/architecture/contracts.md)
- [Interfaz de proveedor](docs/architecture/provider-interface.md)
- [CLI y destinos](docs/product/cli-contract.md)
- [Formato de evaluaciones](docs/testing/evaluations.md)
- [Matriz de aceptación](docs/testing/acceptance-matrix.md)

## Secuencia de implementación

1. Crear paquete y CLI con biblioteca estándar, parser de frontmatter con PyYAML fijado y pruebas con `unittest`. Probar CPython 3.12, 3.13 y 3.14 en los tres sistemas. La instalación del paquete puede usar artefactos locales previamente obtenidos. El núcleo funciona sin red ni credenciales después de instalarlo.
2. Implementar generación, importación, validación, evaluaciones JSON y exportación reproducible.
3. Implementar planes de refinamiento e instalación, detección y verificación de adaptadores y pruebas de concurrencia y recuperación.
4. Integrar el proveedor simulado y comprobar consentimiento, respuestas inválidas y fallos aislados.
5. Registrar la versión del agente y el sistema operativo de cada prueba de descubrimiento real. La matriz de aceptación define las evidencias para publicar compatibilidad.

Referencias: [Agent Skills](https://agentskills.io/specification), [PyYAML 6.0.3](https://pypi.org/project/PyYAML/6.0.3/), [licencia MIT](https://opensource.org/license/mit).


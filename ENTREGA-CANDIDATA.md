# Skill Creator Portable 0.3.2 — entrega candidata

Preparada el 10 de diciembre de 2026. Versión del paquete: 0.3.2. Candidata para evaluación; no declara compatibilidad nativa completa con los cuatro agentes.

## Instalación

Extraer el ZIP en una carpeta nueva. Requiere Python 3.12–3.14. En PowerShell, desde la carpeta extraída:

```powershell
python -m venv .venv
.venv/Scripts/python -m pip install ./packages/skill_creator_portable-0.3.2-py3-none-any.whl
.venv/Scripts/python -m skill_creator --help
.venv/Scripts/python -m pip check
```

En macOS y Linux, utilizar `.venv/bin/python`. La instalación necesita obtener PyYAML 6.0.3 si no está disponible; el ZIP no incluye esa dependencia. Después de instalarla, el núcleo determinista funciona sin red ni credenciales. También puede instalarse desde las fuentes con `python -m pip install .`.

El ZIP incluye fuentes, pruebas, ejemplos, documentación y el wheel del proyecto. No incluye entornos virtuales, credenciales, archivos Git ni ejecutables de agentes. `MANIFEST-SHA256.json` contiene las huellas de los archivos incluidos salvo el propio manifiesto. El `.sha256` externo permite comprobar el ZIP.

## Validación registrada

- CI del código `5a9d4e2c367357a0096b0ff286fba8f5515bf538`: nueve combinaciones aprobadas de Windows, Ubuntu y macOS 15 Intel con Python 3.12–3.14, en modo fuente y paquete instalado. [Ejecución 48392258631](https://github.com/angelpeca31/LF/actions/runs/48392258631).
- Cada combinación ejecutó 74 pruebas: 67 aprobadas y 7 omitidas en modo fuente; 69 aprobadas y 5 omitidas en modo instalado. Las integraciones nativas opcionales no se ejecutan en esa CI.
- Codex CLI 0.174.0-alpha.17 en Windows: descubrimiento y ejecución de Skill sintética aprobados, dos pruebas en 7.818 segundos.
- OpenCode 2.4.4 en Windows: registro, carga y ejecución de Skill sintética aprobados, dos pruebas en 12.755 segundos. Modelo: `opencode/deepseek-v4.1-flash-free`.
- Claude Code 2.1.335: registro aprobado; ejecución con modelo bloqueada por acceso de la cuenta.
- Cursor: prueba nativa pendiente por descarga del instalador bloqueada.

La revisión de los cambios de pruebas entre `8352cba` y `5a9d4e2`, incluyendo sus llamadas a creación e instalación, no encontró defectos verificables. No constituye una auditoría completa del núcleo ni de los agentes externos.

## Prueba local

```powershell
.venv/Scripts/python -m unittest discover -s tests -v
```

Las pruebas con agentes o modelos requieren activación explícita y pueden consumir uso de servicios externos. Consultar [el informe nativo](skill-creator-v04/docs/testing/native-results-v0.3.2.md).

## Pendientes

El [piloto manual](skill-creator-v04/docs/testing/pilot-codex-v0.3.2.md) registra dos casos básicos observados en capturas, instalación en LifeOS y el resultado real aportado por el usuario. Las 115 pruebas de Fitness y su compilación corresponden a LifeOS; no se incluyen en el conteo de pruebas de Skill Creator ni se han repetido aquí.

Confirmar carga y ejecución en Claude Code y Cursor. La compatibilidad nativa verificada de Codex y OpenCode se limita a Windows. La interfaz opcional de proveedores incluye un simulador; la integración comercial sigue fuera de esta entrega. La licencia MIT es una propuesta pendiente de ratificación del titular; esta candidata no declara una licencia MIT definitiva. La rama no se ha fusionado a `main`.

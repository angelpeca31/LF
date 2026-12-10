# Piloto manual de code-review en Codex

Fecha: 10 de diciembre de 2026. Evidencia: capturas aportadas por el usuario en este chat.

## Instalación

La candidata se extrajo en `piloto-0.3.2/skill-creator-portable-0.3.2`. Se creó su entorno virtual, se instaló el wheel 0.3.2 con PyYAML 6.0.3 y `pip check` aprobó. Como el comando `python` del usuario apuntaba al alias de Microsoft Store, se utilizó el Python disponible en el runtime de Codex. Este entorno puede necesitar reparación si cambia la ubicación de ese runtime.

El usuario importó `claude-upload/code-review` en `piloto-skills`, validó la Skill y generó un plan para Codex de alcance proyecto, sin conflictos. Aplicó el plan y obtuvo `changed: true`. El listado del producto devolvió `code-review` con estado `passed` en `.agents/skills` del piloto.

## Casos observados

| Caso | Contrato | Respuesta observada | Resultado |
| --- | --- | --- | --- |
| `sum(values) / (len(values) - 1)` | Lista no vacía de números pequeños | Hallazgo alto por divisor incorrecto, con resultados positivos y negativos y división por cero para un elemento | Aprobado |
| `sum(values) / len(values)` | Mismo contrato | Sin hallazgos; revisó positivos, negativos, cero y un elemento sin exigir validación de lista vacía | Aprobado |

Las capturas muestran invocación de Code Review y respuestas coherentes con ambos casos. No muestran la ruta de la Skill cargada ni el registro completo de herramientas: por sí solas no distinguen la copia del proyecto de una instalación de usuario del mismo nombre. La comprobación automatizada de Codex con marcador exclusivo, documentada en el informe nativo, aporta evidencia separada de carga desde un proyecto temporal.

Estos dos casos validan el comportamiento básico observado; no acreditan una revisión completa de LifeOS.

## Instalación en LifeOS

El usuario seleccionó LifeOS como destino real. Se localizó en `C:/Users/acanc/OneDrive/Documentos/ChatGPT/Life OS` y se leyeron sus instrucciones `AGENTS.md`. No existía una copia local de `code-review`. Se generó `lifeos-install-plan.json` fuera del destino, sin conflictos, y se aplicó con la CLI instalada de la candidata en modo aislado (`-I`).

El resultado fue `changed: true`; el listado del producto devolvió la Skill con estado `passed` y sin incidencias en `Life OS/.agents/skills/code-review`. Solo se instaló esa Skill; no se ejecutó una revisión del código de LifeOS ni se publicaron o fusionaron cambios. El listado del producto acredita la instalación y validación de archivos; la carga de esta copia en un chat de LifeOS queda por observar.

Para usarla, abrir un chat de Codex con LifeOS como proyecto y solicitar una revisión de alcance concreto, por ejemplo:

```text
Usa $code-review para revisar los cambios locales del módulo Fitness.
Lee primero AGENTS.md. No modifiques archivos ni conectes servicios externos.
Reporta solo defectos verificables con ubicación, impacto y evidencia.
Si el alcance no contiene cambios, indícalo; no amplíes la revisión a otros módulos.
```

## Resultado en proyecto real, informado por el usuario

La captura posterior mostró una revisión limitada a Fitness que informó ausencia de cambios locales, sin inventar hallazgos ni ampliar el alcance. La respuesta declaró haber leído las instrucciones del proyecto y la Skill. Esto acredita el comportamiento observado, pero no revela por sí solo la ruta de la copia cargada.

El usuario aportó después el resultado de una revisión de un commit de Fitness: dos defectos reportados, uno en la conservación del dolor al finalizar una sesión y otro en la separación de recuperación al reprogramar sesiones de fuerza. Posteriormente informó que ambos seguían presentes, que las pruebas de regresión reprodujeron los fallos antes de corregirlos y que quedaron corregidos. Resultado comunicado: 115 pruebas de Fitness aprobadas y compilación correcta, con aviso de Vite por tamaño de algunos paquetes; documentación actualizada, sin publicación, fusión ni conexiones externas.

Esta última validación es evidencia aportada por el usuario. No se inspeccionaron aquí los diffs de corrección ni se repitieron esas 115 pruebas. No se presenta como verificación independiente de LifeOS ni como parte de la batería de Skill Creator. El piloto aporta evidencia de utilidad en un proyecto real y no cierra la compatibilidad pendiente de Claude Code y Cursor.

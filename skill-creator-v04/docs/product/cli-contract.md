# CLI v1

| Comando | Comportamiento |
| --- | --- |
| `init PATH` | Crea un espacio de trabajo nuevo. |
| `create NAME --spec FILE --out DIR` | Genera `DIR/NAME` a partir de la especificación. El nombre debe coincidir. Resuelve recursos desde la carpeta de FILE. |
| `import PATH --out DIR` | Importa un directorio Skill validado en `DIR/NAME`. |
| `validate PATH` | Devuelve el informe de validación de una Skill. |
| `evaluate PATH --cases FILE` | Ejecuta la suite JSON contra la Skill. |
| `refine PATH` | Emite propuestas para revisión con la huella de origen. |
| `refine PATH --apply-plan FILE` | Aplica el diff validado al mismo árbol si su huella coincide. La opción expresa aprobación para ese plan. |
| `export PATH --format zip --out FILE` | Empaqueta una Skill validada como ZIP. |
| `install PATH --agent AGENT --scope SCOPE [--project-root DIR]` | Muestra un plan, incluido el destino y sus conflictos. |
| `install PATH --agent AGENT --scope SCOPE [--project-root DIR] --apply-plan FILE` | Instala si el plan todavía coincide con los argumentos, el contenido y el destino. |
| `list --agent AGENT --scope SCOPE [--project-root DIR]` | Enumera Skills válidas en la raíz seleccionada. |

Los comandos que crean destinos rechazan colisiones. `refine --apply-plan` acepta cambios en archivos regulares existentes, verifica todos los hunks y prepara la publicación antes de tocar el árbol. La confirmación se expresa mediante `--apply-plan` tanto en terminal como en automatización. La instalación sobre un destino idéntico devuelve éxito sin escrituras. Un destino diferente devuelve conflicto y conserva el contenido existente.

`--help` muestra la ayuda. `--json` escribe un único objeto en stdout con `schema_version`, `command`, `status`, `result` y `issues`. Códigos de salida: `0` éxito o plan generado, `1` fallo operativo o conflicto de destino, `2` argumentos o entrada inválidos, `3` validación fallida, `4` evaluación con aserciones fallidas, `5` evaluación incompleta con casos bloqueados u omitidos y sin fallos. Los errores de validación de la Skill preceden a evaluar, exportar o instalar.

| Agente | Proyecto | Usuario |
| --- | --- | --- |
| Codex | `.agents/skills` | `HOME/.agents/skills` |
| Claude Code | `.claude/skills` | `HOME/.claude/skills` |
| Cursor | `.cursor/skills` | `HOME/.cursor/skills` |
| OpenCode | `.opencode/skills` | `HOME/.config/opencode/skills` |

Cada destino termina en `/NAME`. La raíz de proyecto es `--project-root` o el directorio de trabajo. `HOME` representa el directorio personal resuelto por el sistema. La tabla define los destinos estándar seleccionados para v1. La compatibilidad con raíces personalizadas y el descubrimiento efectivo se verifican con los agentes antes de declarar compatibilidad.

Fuentes: [Codex](https://developers.openai.com/api/reference/cli), [Claude Code](https://code.claude.com/docs/en/skills), [Cursor](https://prod.cursor.com/docs/skills), [OpenCode](https://opencode.ai/docs/skills).


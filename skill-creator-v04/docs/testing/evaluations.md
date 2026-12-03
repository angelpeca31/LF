# Evaluaciones declarativas v1

Una suite es un objeto JSON UTF-8 con `schema_version` igual a 1 y una lista `cases` no vacía. Cada caso contiene `id` único, `scenario`, `input` (cadenas), `requires_ai` (booleano) y `assertions`. Los casos deterministas requieren al menos una aserción. Los semánticos llevan `assertions` vacío y una `rubric` no vacía.

| Operador | Campos | Criterio |
| --- | --- | --- |
| `file_exists` | `path` | Existe un archivo regular dentro de la raíz. |
| `text_contains` | `path`, `value` | El archivo UTF-8 contiene la cadena literal sensible a mayúsculas. |
| `frontmatter_equals` | `field`, `value` | El campo escalar de SKILL.md coincide en tipo y valor con el escalar JSON. |

Las aserciones deterministas comprueban el artefacto estático. `input` documenta el estímulo del caso y se entrega al proveedor en los casos semánticos. Los resultados preservan el orden de entrada y contienen `case_id`, `status`, `evaluator`, `evidence` y `notes` opcional. Una aserción incumplida produce `failed`. La evidencia identifica el operador, campo o ruta y resultado sin copiar el contenido íntegro. Una lectura inválida produce `not_run` con el motivo. La suite inválida se rechaza completa antes de ejecutar casos.

```json
{
  "schema_version": 1,
  "cases": [
    {
      "id": "metadata-01",
      "scenario": "El nombre publicado coincide con el esperado",
      "input": "Generar la Skill de revisión",
      "requires_ai": false,
      "assertions": [
        {"op": "file_exists", "path": "SKILL.md"},
        {"op": "frontmatter_equals", "field": "name", "value": "code-review"}
      ]
    }
  ]
}
```


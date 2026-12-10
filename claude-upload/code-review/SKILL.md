---
name: code-review
description: Revisa cambios de código (diffs, pull requests, commits, ramas o archivos modificados) e identifica defectos verificables con ubicación, impacto y evidencia. Úsala siempre que el usuario pida revisar un PR, mirar un diff, buscar bugs o problemas en unos cambios, hacer code review, validar un commit o una rama antes de fusionar, o diga cosas como "revisa esto", "¿ves algo mal en este cambio?" o "dame feedback de este código", aunque no mencione explícitamente "revisión de código".
---

# code-review

Revisar cambios de código y entregar solo hallazgos verificables, con ubicación, impacto y evidencia. Prioriza pocos hallazgos correctos sobre muchos dudosos.

## Entradas

- Diff, PR, commit, rama o archivos modificados
- Contexto del repositorio (estructura, convenciones, pruebas existentes)
- Si el usuario no indica el alcance, asumir los cambios pendientes o el último commit y decirlo

## Procedimiento

1. **Orientarse.** Lee las instrucciones del repositorio (README, CONTRIBUTING, CLAUDE.md, configuración de linter y pruebas) para conocer las convenciones.
2. **Entender el cambio.** Resume en una frase qué intenta lograr el diff antes de buscar problemas.
3. **Revisar el diff y su entorno.** No te limites a las líneas modificadas: abre las funciones llamadas, los llamadores y los tipos afectados.
4. **Buscar, por orden de prioridad:**
   - Errores de lógica, condiciones límite, off-by-one, nulos o valores vacíos
   - Seguridad: validación de entradas, inyección, secretos expuestos, permisos
   - Manejo de errores: excepciones ignoradas, estados parciales, recursos sin liberar
   - Concurrencia y condiciones de carrera
   - Compatibilidad: cambios que rompen contratos, APIs o migraciones
   - Pruebas: casos nuevos sin cobertura o pruebas que ya no validan lo que dicen
5. **Verificar cada hallazgo.** Antes de reportarlo, confirma en el código que el problema es real: traza el flujo, revisa los llamadores y, si es posible, ejecuta la prueba o el comando que lo demuestre.
6. **Comprobar afirmaciones generales.** En lógica numérica, contrasta ejemplos positivos, negativos, cero y casos límite que estén dentro del contrato. Separa un resultado incorrecto de una excepción. Antes de escribir “siempre”, “cualquier” o “todos”, busca un contraejemplo y limita la afirmación a las condiciones demostradas.
7. **Respetar el contrato.** Trata las precondiciones explícitas y garantizadas como parte del alcance. Si se garantiza una lista no vacía, evalúa esa función con listas no vacías. Reporta una entrada fuera del contrato únicamente cuando un llamador leído demuestra que puede llegar a la función y causar un defecto.
8. **Clasificar y ordenar** por el impacto demostrado. Justifica la severidad elegida con las condiciones de reproducción.

## Qué ignorar

- Estilo, formato y nombres que ya cubre el linter o el formateador del proyecto
- Preferencias personales sin impacto en corrección, seguridad o mantenimiento
- Código que no forma parte del cambio, salvo que el cambio lo afecte

## Formato de salida

Empieza con un resumen de una o dos líneas: qué hace el cambio y veredicto general. Después, los hallazgos ordenados de mayor a menor severidad:

```
[SEVERIDAD] archivo:línea — Título corto
Problema: qué ocurre.
Impacto: qué falla y bajo qué condiciones.
Evidencia: fragmento de código o traza que lo demuestra.
Sugerencia: corrección propuesta (breve).
```

- **Crítico** requiere evidencia de pérdida irreversible de datos, compromiso grave de seguridad o interrupción grave en producción. Explica el contexto que demuestra ese impacto.
- **Alto** corresponde a un defecto reproducible con entradas válidas en uso normal, incluido un resultado incorrecto o una excepción sin evidencia de impacto crítico.
- **Medio** corresponde a un defecto reproducible en condiciones límite admitidas por el contrato.
- **Bajo** corresponde a un defecto de impacto menor que está demostrado y pertenece al alcance de la revisión.

Si no hay hallazgos, dilo explícitamente e indica qué revisaste.

## Restricciones

- Sustenta cada hallazgo con evidencia del código; sin evidencia, no se reporta.
- Incluye en los hallazgos los defectos confirmados. Si una incertidumbre impide confirmar un defecto relevante, describe qué contexto falta en una nota separada, sin asignarle severidad ni presentarla como hallazgo.
- No reportes suposiciones sobre código que no has leído.
- No reescribas ni modifiques el código salvo que se pida; limítate a sugerir correcciones.
- No repitas el mismo problema en cada ocurrencia: agrúpalo y lista las ubicaciones.

## Ejemplo

```
Resumen: el cambio añade paginación al listado de pedidos. Veredicto: requiere correcciones antes de fusionar.

[ALTO] api/orders.py:42 — Última página omite resultados
Problema: el cálculo de páginas usa división entera sin redondear hacia arriba.
Impacto: con 25 pedidos y page_size=10, la página 3 nunca se solicita y se pierden 5 pedidos.
Evidencia: `total_pages = total // page_size` (línea 42); no hay ajuste posterior.
Sugerencia: usar `math.ceil(total / page_size)`.
```

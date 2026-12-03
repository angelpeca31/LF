# Matriz de aceptación de Fase 2

| ID | Escenario | Resultado esperado |
|---|---|---|
| AC-01 | Generar Skill desde especificación válida sin internet | Crea `SKILL.md` válido |
| AC-02 | Falta `name` o `description` | Error con campo identificado |
| AC-03 | YAML malicioso | Rechazo seguro, sin ejecución |
| AC-04 | Recurso `../outside` | Rechazo por salida de raíz |
| AC-05 | Importar script | No se ejecuta |
| AC-06 | Evaluar regla determinista válida | Resultado `passed` con evidencia |
| AC-07 | Solicitar evaluación semántica sin proveedor | `blocked` o `not_run` |
| AC-08 | Fallo de proveedor opcional | `validate` y `export` continúan disponibles |
| AC-09 | Refinamiento propuesto | No modifica archivos sin aprobación |
| AC-10 | Instalar sobre destino existente | El plan muestra el conflicto. Al aplicarlo, un destino diferente se conserva y el comando devuelve 1 |
| AC-11 | Exportar Skill | Conserva archivos permitidos y rutas relativas |
| AC-12 | CI Windows, macOS, Linux | Pruebas de núcleo pasan en los tres SO |
| AC-13 | Adaptadores Codex, Claude, Cursor, OpenCode | Destinos correctos según alcance, comprobados en entorno de pruebas |
| AC-14 | Proveedor con envío de datos | Requiere consentimiento explícito |

## Casos añadidos en v0.4

| ID | Escenario | Resultado esperado |
|---|---|---|
| AC-15 | JSON con versión desconocida, campos duplicados u operador inválido | Código 2 antes de ejecutar casos |
| AC-16 | Intento de instalar con plan obsoleto o enlace en la ruta | Código 1 y destino intacto |
| AC-17 | Dos instalaciones simultáneas al mismo destino | Una publica y la otra solo devuelve éxito si el contenido es idéntico |
| AC-18 | Dos exportaciones del mismo árbol | Mismos bytes del ZIP |
| AC-19 | CLI en modo JSON con casos incompletos y sin fallos | Un objeto JSON en stdout y código 5 |
| AC-20 | Error de escritura durante un refinamiento | La recuperación restaura el árbol original y el comando informa el error |
| AC-21 | Agente local con Skill instalada en entorno temporal | Descubre el nombre y permite cargar sus instrucciones |

AC-01 a AC-20 se ejecutan con directorios temporales y sin credenciales. En AC-14 se usa un transporte espía. Para AC-21 se registra agente, versión, sistema operativo, alcance y evidencia de descubrimiento. La compatibilidad publicada cubre únicamente las combinaciones verificadas. El [informe de pruebas v0.2.1](results-v0.2.1.md) registra los resultados locales y las comprobaciones pendientes de la Fase 2.

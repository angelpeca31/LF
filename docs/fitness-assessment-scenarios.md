# Evaluación Fitness: escenarios, variables y uso de información

## Resultado del análisis

El formulario tenía respuestas de salud binarias que desembocaban en un aviso genérico, sin separar incertidumbre, datos ausentes y motivos simultáneos. No había un camino claro para confirmar la evaluación sin intentar generar. Además, la vigencia de una propuesta dependía de updatedAt: navegar podía invalidarla y un cambio real con el mismo sello podía pasar inadvertido. El inicio de una sesión del plan no volvía a revisar la seguridad actual.

Se conserva el recorrido breve de cinco pasos. El contexto nuevo es condicional, sin convertirlo en un cuestionario médico largo ni añadir datos personales identificativos.

## Variables y uso real

| Variables                               | Uso implementado                                                                                                       | Límite                                                                            |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Edad P01                                | Entera, válida y población adulta compatible                                                                           | Sin protocolos de menores                                                         |
| P25–P32                                 | Motivos individuales, ausentes, incertidumbre, respuesta omitida voluntariamente, alerta actual y revisión profesional | Filtro de alcance del software, no diagnóstico ni clasificación clínica de riesgo |
| Antecedente resuelto explícito P25      | Se diferencia de lesión actual; dolor P26 y restricciones P30 se siguen comprobando                                    | No convierte otras respuestas positivas en negativas                              |
| No aplica P32                           | Respuesta explícita distinta de vacío y desconocido                                                                    | Solo disponible en esta pregunta                                                  |
| healthContext.timing por pregunta       | Actual/recurrente, antecedente o desconocido; explica el motivo y queda en la copia evaluada                           | No anula la respuesta original ni autoriza ejercicio                              |
| healthContext.professionalReview        | No declarada, pendiente o realizada                                                                                    | Autoinforme; nunca se presenta como autorización verificada                       |
| healthContext.reviewDate e instructions | Fecha e indicaciones mínimas si se declara revisión realizada; máximo 500 caracteres                                   | Se guardan y muestran; no se transforman automáticamente en protocolo clínico     |
| healthContext.changedSinceReview        | Cambios nuevos, sin cambios declarados o desconocido                                                                   | Un cambio declarado obliga a aclarar; no se reutiliza ciegamente la evaluación    |
| P07, P15, niveles por actividad, P20    | Objetivo, modalidades, experiencia y duración cómoda para reglas iniciales                                             | Competiciones/deportes sin protocolo siguen fuera del generador                   |
| Calendario por día                      | Hora válida, duración, tiempo de otras actividades, equipo y días únicos; no cruzar medianoche                         | No admite planificación nocturna que abarque dos fechas                           |
| P39/P40 y equipo diario                 | Compatibilidad de ejercicios                                                                                           | No presupone material no declarado                                                |
| Prioridades/evitaciones opcionales      | Selección cuando están presentes                                                                                       | No sustituyen restricciones de seguridad                                          |
| step, advanced, updatedAt               | Solo presentación y borrador                                                                                           | Se excluyen de la comparación de contenido evaluado                               |
| Contenido de evaluación                 | Comparación canónica de respuestas, niveles, calendario, métricas, zonas y contexto                                    | No es hash criptográfico; es comparación determinista local                       |

Los campos que solo se almacenan se identifican como tales; no se afirma que cada una de las 64 preguntas alimente una regla. El bloque “Cómo se utiliza tu información” explica las categorías dentro del formulario.

## Matriz de escenarios

| Llenado                                         | Resultado                                                                     |
| ----------------------------------------------- | ----------------------------------------------------------------------------- |
| Falta una respuesta o edad inválida             | Identifica campo concreto y pide completarlo                                  |
| No sé                                           | Guarda incertidumbre, no asume ausencia de restricción                        |
| Prefiero no responder                           | Respeta la elección; no habilita generación basada en un dato desconocido     |
| P25 antecedente resuelto, resto sin alertas     | Puede preparar una propuesta conservadora; no sustituye autorización médica   |
| Antecedente resuelto + dolor actual             | Prevalece dolor; revisión necesaria                                           |
| Lesión/condición/restricción positiva           | Indica cada motivo y permite añadir contexto y confirmar sin generar          |
| Varios motivos + campos pendientes              | Conserva y muestra todos, no oculta unos detrás de otros                      |
| Alarma actual P31                               | Suspensión prioritaria y orientación a atención urgente si corresponde        |
| Alarma anterior                                 | Revisión profesional; no se convierte a No por antigüedad declarada           |
| Valoración realizada declarada                  | Conserva fecha/indicaciones; no desbloquea por una casilla de autodeclaración |
| Navegación sin editar datos                     | No duplica evaluación ni invalida propuesta                                   |
| Cambio real de respuesta con el mismo updatedAt | Invalida la propuesta por contenido, sin alterar versiones previas            |
| Salud cambia tras aprobar un plan               | Se vuelve a evaluar al iniciar una sesión generada; no se reescribe historial |
| Tiempo/equipo/calendario incompatibles          | Rechazo explícito antes de generación                                         |

## Guardado y privacidad

“Guardar evaluación sin generar” confirma una copia cuando la estructura esencial es válida, incluso con respuestas inciertas o restricciones. El borrador se conserva al navegar. La confirmación en modo temporal no añade persistencia en disco; se requiere el perfil cifrado opcional para recuperar tras cerrar. No se envía información a terceros. No se solicitan diagnósticos, documentos, nombres del profesional ni datos identificativos. Los respaldos anteriores sin healthContext siguen siendo compatibles; los contextos mal formados se rechazan al importar.

## Reglas clínicas y alcance

Se contrastó el diseño con el [proceso oficial PAR-Q+/ePARmed-X+](https://eparmedx.com/) y el [cuestionario de evaluación previa de Exercise is Medicine](https://www.exerciseismedicine.org/wp-content/uploads/2021/04/EIM-exercise-preparticipation-screening.pdf). Esas fuentes utilizan seguimiento y contexto; una respuesta Sí no equivale por sí sola a un diagnóstico o prohibición universal. LifeOS no reproduce ni afirma implementar un instrumento clínico validado. Mantiene un bloqueo del generador cuando no dispone de protocolos revisados o información suficiente. Declarar una valoración profesional no crea una validación documental ni un protocolo que no existe.

## Archivos y comprobaciones

- Nuevos: domain/assessmentInput.ts, components/SafetyReview.tsx, engine/scenarios.test.ts.
- Actualizados: modelo del borrador, preguntas, motor de seguridad, confirmación de evaluación, aprobación/inicio del plan, formulario, validación del respaldo y estilos.
- Sin nuevas dependencias, migraciones destructivas, servicios externos ni cambios sobre sesiones completadas.
- Pruebas nuevas: estados ausentes/desconocidos/omitidos, edad y opciones inválidas, antecedente/dolor, motivos simultáneos, alarma prioritaria, autodeclaración profesional, guardar sin generar, calendario/equipo/niveles, navegación y cambios reales, inicio tras cambio de salud y respaldo compatible/mal formado. Prueba de renderizado de contexto condicional y explicación del uso.
- Interfaz comprobada: nuevas opciones y mensajes por campo en el paso Salud. No se editaron respuestas de salud personales para verificar el comportamiento; los escenarios usan datos sintéticos de pruebas.
- Ejecutar: pnpm test y pnpm build; interfaz en http://127.0.0.1:5173/fitness?view=evaluacion.

Validación final: 113 pruebas en 8 archivos, TypeScript estricto y compilación de producción correctos. La verificación automatizada del contexto condicional incluye su renderizado; la comprobación manual del paso de salud confirmó opciones, motivos por pregunta y explicación de uso.

## Navegación desde observaciones

Cada motivo de salud o error relacionado con un campo incluye Ir al campo. El destino abre el paso correcto (incluido un campo complementario en modo ampliado cuando corresponde), desplaza el formulario y enfoca el control; el grupo se resalta con focus-within. Al validar Continuar/Guardar se enfoca automáticamente el primer dato inválido. Se incluyen destinos para preguntas, calendario y día, nivel por actividad, fecha e indicaciones de valoración. La información general sin campo asociado conserva su texto. No se modifican respuestas al navegar. Comprobado en navegador: aviso de edad desde el resumen a P01, enlace de error de objetivo a las tarjetas y enfoque automático de P01 al continuar vacío. Suite de 117 pruebas y compilación de producción correctas.

## Escenarios de lesión

P25/P26/P27/P30 incorporan contexto opcional de zona, tipo declarado, evolución, función, signos, cirugía y restricciones. Se preparan preguntas distintas por categoría y se conservan los filtros de seguridad; no se infieren diagnósticos ni se prescriben rutinas terapéuticas. Ver [fitness-injury-scenarios.md](fitness-injury-scenarios.md).

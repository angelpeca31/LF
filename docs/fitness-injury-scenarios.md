# Opciones de revisión para lesiones en Fitness

## Alcance implementado

P25 (lesión), P26 (dolor), P27 (cirugía) y P30 (restricciones) activan un seguimiento opcional cuando se responde Sí o No sé. El contexto registrado se conserva aunque se cambie la respuesta principal, para que una contradicción no elimine silenciosamente una señal. El usuario puede corregir o desmarcar ese contexto. Prefiero no responder no exige revelar más información.

El sistema organiza escenarios a partir de información declarada. No deduce tendinopatías, esguinces, fracturas, lesiones de columna ni otras enfermedades a partir de una zona dolorosa. Las categorías deben elegirse solo si se conocen por una valoración profesional; Sin diagnóstico / no sé es una opción válida.

## Variables

| Campo opcional | Opciones / función |
| --- | --- |
| Zona | Cuello, hombro, brazo/codo, muñeca/mano, espalda, cadera, rodilla, tobillo/pie y otra zona; selección múltiple |
| Lado | Izquierdo, derecho, ambos o no aplica/no sé |
| Tipo declarado | Muscular, tendón, ligamento/esguince, articulación, hueso/fractura, espalda/columna, nervio, otra/varias o sin diagnóstico |
| Evolución | Inicio reciente tras golpe/esfuerzo, gradual, recurrente, antecedente resuelto o desconocido |
| Dolor | Sin dolor actual, con movimientos, reposo, ambos o desconocido |
| Función | Uso habitual, limitación parcial, incapacidad de apoyar/usar o desconocido |
| Signos observados | Hinchazón, inestabilidad, bloqueo, hormigueo, debilidad nueva/progresiva, deformidad, extremidad fría/azulada tras lesión y cambios de esfínteres/sensibilidad genital |
| Situación quirúrgica | Pendiente, recuperación, reincorporación indicada, no corresponde o desconocido; se muestra al declarar cirugía o si ya había un valor |
| Restricciones | Carga, impacto, apoyo, recorrido, empujar/tirar, rotaciones, ninguna declarada o aún no claras |

No se solicitan informes, nombres, tratamiento farmacológico ni identificación del profesional. Todos los campos son opcionales y se guardan dentro de la evaluación y el perfil cifrado si está habilitado. El modo temporal sigue siendo temporal.

## Escenarios y respuestas del sistema

- Muscular: preguntas sobre gestos/esfuerzos limitados y criterios de retorno.
- Tendón: preguntas sobre cargas repetidas y respuesta durante/después de actividad.
- Ligamento/esguince: permiso de apoyo, cambios de dirección, impacto y estabilización indicada.
- Articulación: recorrido permitido y necesidad de reevaluar bloqueo/hinchazón/inestabilidad.
- Hueso/fractura: permiso de apoyo/carga y criterios antes de retomar fuerza/impacto.
- Espalda/columna y nervio: posiciones permitidas y comunicación de cambios de fuerza, sensibilidad o control de esfínteres.
- Cirugía: el procedimiento, la fase e indicaciones del equipo tratante determinan las restricciones; no se asignan plazos universales.
- Antecedente resuelto: se pide revisar la coherencia con la respuesta principal, sin cambiarla automáticamente ni borrar otros motivos.

Estas son preguntas para aclarar un caso, no indicaciones terapéuticas o rutinas de rehabilitación. Los permisos de carga, tiempos de recuperación, series, ejercicios y progresiones requieren protocolos específicos revisados; no se desbloquean por elegir una categoría o declarar un alta.

## Prioridad de revisión

La deformidad tras una lesión, una extremidad fría/azulada y cambios nuevos de control de orina/evacuación o sensibilidad genital activan suspensión y un mensaje de atención médica urgente. La incapacidad de apoyar/usar la zona y debilidad nueva/progresiva activan valoración prioritaria. Dolor en reposo y otras limitaciones actuales mantienen revisión profesional. Estas señales no constituyen una lista exhaustiva de urgencias ni diagnostican su causa.

Se vuelven a comprobar antes de generación/aprobación y al inicio de una sesión generada, incluso si la respuesta principal se dejó en No. El contexto de lesión forma parte de la comparación de contenido para detectar propuestas desactualizadas. Los motivos Lesión incluyen Ir al campo y llevan al bloque de seguimiento. No se reescriben sesiones completadas ni planes anteriores.

## Referencias consultadas

- [NHS: esguinces y distensiones](https://www.nhs.uk/conditions/sprains-and-strains/): distinción de tejidos y señales de lesión que requieren atención, incluida incapacidad de apoyo, deformidad y alteraciones circulatorias/sensitivas.
- [NHS: dolor de espalda](https://www.nhs.uk/conditions/back-pain/): causas diversas y señales neurológicas que necesitan atención urgente. La localización por sí sola no identifica una causa.
- [NHS: recuperación tras cirugía](https://www.nhs.uk/tests-and-treatments/having-surgery/recovery/): seguir indicaciones del equipo tratante y preguntar por ejercicios permitidos.
- [PAR-Q+/ePARmed-X+ oficial](https://eparmedx.com/): referencia de seguimiento profesional; LifeOS no se presenta como este instrumento ni lo copia.

No se copian tratamientos, pautas farmacológicas ni teléfonos extranjeros. Los enlaces son fuentes informativas; rellenar el formulario no transmite información a ellas.

## Cambios y validación

Nuevos: domain/injuryScenarios.ts, components/InjuryFollowup.tsx y domain/injuryScenarios.test.ts. Actualizados: modelo de evaluación, comparación de contenido, observaciones, seguridad, validación de evaluación y respaldos y estilos. Sin nuevas dependencias ni migración destructiva; respaldos previos sin este campo siguen funcionando. El importador rechaza contextos mal formados o valores desconocidos.

126 pruebas en 10 archivos, incluidas 9 pruebas nuevas: ocultación condicional, siete grupos de preguntas distintos, nueve zonas, recuperación quirúrgica, señales urgentes, prioridad por incapacidad de apoyo, contradicciones entre antecedente/dolor, validación de estructura/respaldo y enlaces/vigencia. TypeScript y compilación de producción correctos. Los escenarios clínicos se verifican como reglas de software con datos sintéticos; no son validación clínica de un instrumento.

Abrir http://127.0.0.1:5173/fitness?view=evaluacion → Tu seguridad. El seguimiento aparece solo cuando corresponde. Comandos: pnpm test y pnpm build.

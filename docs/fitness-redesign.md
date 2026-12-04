# Rediseño Fitness — registro de fases

## Fase 1 — diagnóstico y arquitectura

Punto de restauración: `42131ec`, rama `codex/fitness-redesign`. El repositorio estaba sin commits; se creó una referencia con los archivos existentes del proyecto antes de modificarlos. No se fusiona con master.

Stack conservado: React 19, TypeScript 5.9, Vite 7, Tailwind 4, Router 7, Recharts 3, Vitest 4. No existe base de datos, autenticación, cuentas remotas, IA ni permisos de servidor. No se pueden afirmar migraciones SQL o aislamiento multiusuario de servidor.

Reutilizados: Avatar por capas, Icon, Panel, Dialog, Progress, formularios y registro por serie. FitnessProvider y el dominio actual se amplían sin duplicar las sesiones. Inicio y Agenda ya consumen el resumen diario. Salud, Sueño y Alimentación solo tienen datos ilustrativos; no se importarán como biometría real.

Nueva separación: evaluación declarativa, biblioteca centralizada, seguridad preliminar, reglas, selección, calendario, generador/validador, progresión y analítica. Sesiones e historial existentes conservan sus identificadores y copias. El almacenamiento local será optativo y cifrado; ningún dato médico se enviará a terceros. Las conexiones futuras se describen mediante contratos sin simular proveedores.

## Fuentes verificadas el 3 de diciembre de 2026

- [CDC: actividad en adultos](https://www.cdc.gov/physical-activity-basics/guidelines/adults.html): referencia poblacional de actividad semanal; no se convierte automáticamente en una dosis inicial individual.
- [ACSM 2026](https://acsm.org/resistance-training-guidelines-update-2026/), [publicación](https://pmc.ncbi.nlm.nih.gov/articles/PMC12965823/): entrenamiento de resistencia en adultos sanos. Sustituye usar exclusivamente la guía de 2009. No impone fallo muscular; cargas y volumen individualizados. Las plantillas de software no equivalen a revisión de un entrenador o protocolo clínico.
- [ACSM 2015: evaluación previa](https://doi.org/10.1249/MSS.0000000000000664): actividad habitual, signos/síntomas, enfermedades conocidas e intensidad deseada. Sus decisiones no se reproducen como un diagnóstico automatizado.
- [PAR-Q+ oficial](https://eparmedx.com/), [proceso y vigencia](https://eparmedx.com/faqs/): LifeOS enlaza el proceso original; no copia ni se presenta como su instrumento validado.
- [ACE: biblioteca](https://www.acefitness.org/resources/everyone/exercise-library/equipment/): contraste de clasificación y equipamiento. Ilustraciones propias SVG; sin descargar imágenes o animaciones ajenas.

Los rangos de repeticiones del encargo son parámetros configurables de plantillas para adultos, no límites médicos universales. Las cifras no constituyen evidencia de autorización clínica. Se bloqueará la generación ante datos esenciales ausentes, síntomas de alarma o poblaciones/restricciones sin protocolos revisados.

## Entrega y alcance común de las fases 2–8

Implementación local revisable en `codex/fitness-redesign`. No se incorpora a la rama principal. La entrega cubre un flujo local de evaluación, propuesta, aprobación, ejecución y seguimiento; no se considera una plataforma clínica, una sincronización remota ni un entrenador deportivo completo.

Los apartados siguientes completan los 14 entregables solicitados: cada fase identifica cambios, archivos, reutilización, entidades, comprobaciones, defectos y pendientes. Las decisiones sobre base de datos, dependencias, ejecución y límites transversales se comparten para todas las fases.

### Fase 2 — panel y navegación interna

- Cambios: siete secciones (Resumen, Mi plan, Entrenamiento de hoy, Biblioteca, Progreso, Evaluación y Configuración). Resumen con avatar, objetivos y actividad registrada. Tema oscuro limitado a Fitness. Se conserva el editor manual previo en `view=rutinas`.
- Creados: `FitnessHub.tsx`, `LegacyFitness.tsx`, `redesign.css`, `components/GoalCards.tsx`. Modificados: `routes.tsx`, componentes compartidos `Dashboard.tsx` y prueba de navegación.
- Reutilizados: Avatar, Icon, Panel, Progress, Dialog y navegación principal. Entidades: Workspace y selección de sección por query string.
- Verificación: navegación de las siete secciones, tema claro/oscuro y viewport 390×844 en navegador. Sin desbordamiento horizontal en la evaluación probada.
- Defectos corregidos: contraste del encabezado en oscuro; aclaración de estado temporal frente a perfil cifrado. Pendientes: auditoría exhaustiva con lectores de pantalla y más dispositivos.

### Fase 3 — evaluación

- Cambios: 64 preguntas P01–P64 con metadatos, diez pasos y resumen; nivel esencial/ampliado; campos condicionales y niveles independientes por disciplina. Mapa corporal frontal/posterior con alternativa textual; prioridad muscular; calendario por día y perfiles de instalaciones. Sin respuestas de salud favorables preseleccionadas.
- Creados: `domain/questions.ts`, `domain/workspace.ts`, `components/FitnessAssessment.tsx`, `BodySelector.tsx`, `FacilityProfiles.tsx`, `engine/FitnessAssessmentService.ts`. Modificados: proveedor y fixtures.
- Reutilizados: formularios y mensajes accesibles del proyecto. Entidades: AssessmentDraft, AssessmentRecord, Availability y perfiles de instalaciones. Las evaluaciones confirmadas son copias, no referencias mutables al borrador.
- Verificación: 64 IDs únicos, validación de datos esenciales, respuestas incompletas y copias independientes. Recorrido real del formulario con datos ficticios de QA hasta propuesta aprobada.
- Defectos corregidos: disponibilidad desincronizada con respuestas resumidas; ausencia de nivel por disciplina; conservación de una evaluación incluso si el generador rechaza un objetivo especializado.
- Pendientes: importación consentida de biometría real. Salud/Sueño actuales son ilustrativos y no se toman como evidencia clínica.

### Fase 4 — biblioteca

- Cambios: 21 ejercicios/actividades estructurados, instrucciones, errores, equipo, patrones, músculos, alternativas, regresiones y progresiones; búsqueda y filtros. SVG propios esquemáticos.
- Creados: `data/exerciseLibrary.ts`, `components/ExerciseLibrary.tsx`, `ExerciseIllustration.tsx`. Modificado: catálogo del dominio existente para conservar IDs anteriores.
- Reutilizados: paleta y avatar del proyecto. Entidad: ExerciseDefinition, con fuentes, fecha y estado de revisión técnica documental.
- Verificación: filtros y fichas en navegador; selección por equipamiento en pruebas del generador. Defectos corregidos: curl y elevaciones laterales estaban clasificados como patrones verticales de tracción/empuje; se corrigieron y añadieron opciones compatibles.
- Pendientes: biblioteca ampliada, revisión por entrenador/clinician según población y animaciones biomecánicas validadas. Los esquemas SVG no se presentan como demostraciones técnicas certificadas.

### Fase 5 — motor local

- Cambios: motores separados de seguridad, reglas, selección, calendario, generación y validación. Propuestas de 28 días con revisión explícita, carga desconocida sin kg inventados, conflictos de agenda, tiempo disponible y equipamiento. Versión `lifeos-local-2.0`.
- Creados: `engine/TrainingSafetyEngine.ts`, `TrainingRulesEngine.ts`, `ExerciseSelectionEngine.ts`, `TrainingScheduleEngine.ts`, `TrainingPlanGenerator.ts`, `TrainingPlanValidator.ts`, `TrainingAIProvider.ts`, `domain/planActions.ts`.
- Reutilizados: rutinas, ejercicios, calendario y funciones puras existentes. Entidades: TrainingPlan, PlannedSession y PlannedExercise. La aprobación conserva versiones previas y registra parámetros antes/después.
- Verificación: diez perfiles de aceptación y rechazo de planes incompatibles. El caso de medio maratón verifica bloqueo explícito por protocolo especializado pendiente; no verifica un plan de carrera completo.
- Defectos corregidos: eventos sin ID no participaban en detección de choques; solapamiento de trabajo de fuerza; asignación de grupos/equipo; minutos incompatibles.
- Decisión: fallback determinista utilizable sin IA. Solo existe contrato de proveedor y comprobación de envoltura; cualquier proveedor futuro deberá superar también validación completa del dominio. No se invoca una API ni se afirma tolerancia probada a un proveedor real.
- Pendientes: periodización para competición, potencia, pruebas deportivas, medios maratones y poblaciones especiales. Se bloquean esos casos hasta disponer de protocolos revisados.

### Fase 6 — sesión activa

- Cambios: cronómetro, pausa/reanudación, descanso, series reales, esfuerzo objetivo separado del registrado, notas, sustitución compatible antes de registrar series y omisión con motivo. Dolor reportado bloquea nueva generación. Cardio manual con duración, distancia, pulso opcional y esfuerzo.
- Creados: `components/CardioRecorder.tsx`. Modificados: `ActiveSession.tsx`, `domain/training.ts`, `data/FitnessProvider.tsx`.
- Reutilizados: editor, historial y motor por series previo. Entidades: LoggedSet, TrainingSession, Feedback y CardioLog. Se conserva la copia de la rutina al iniciar.
- Verificación: iniciar, pausar, reanudar, registrar y finalizar una sesión completa en navegador; recuperación cifrada de cronómetro interrumpido en prueba automatizada. Sin conexión se inició una rutina y se registró una serie con el servidor detenido.
- Defectos corregidos: valor desconocido presentado como carga real; uso de respuestas favorables de técnica por defecto; nota de demostración incorrecta en diálogos de datos locales.
- Pendientes: GPS, sensores, navegación guiada ejercicio a ejercicio y finalización parcial diferenciada. Omitir no cuenta como haber completado una serie; una sesión sin series restantes no se finaliza como entrenamiento completo. El temporizador de descanso usa tiempo transcurrido de reloj, también durante la pausa.

### Fase 7 — progreso y adaptación

- Cambios: intervalos 7/30/90/183/365 días y fechas propias; sesiones, minutos y volumen externo reales, series por músculo, marcas registradas y gráficas por ejercicio. Feedback de recuperación; consejos y propuesta conservadora por fatiga con aprobación. Sin estimar 1RM, calorías ni porcentaje de recuperación.
- Creados: `TrainingAnalyticsService.ts`, `TrainingProgressionEngine.ts`, `components/TrainingAnalytics.tsx`, `MetricChart.tsx`. Modificado: PlanView con historial de ajustes/versiones.
- Reutilizados: registros existentes y tarjetas. Entidades: Adjustment y Feedback. Cambiar objetivo o reprogramar conserva las sesiones realizadas.
- Verificación: ausencia de progreso inventado sin registros, sesión finalizada visible en estadísticas, propuesta no aprobada sin mutar versión previa, dolor impide propuesta de incremento.
- Defectos corregidos: comparación de esfuerzo objetivo como si fuera reportado; falta de copia de evaluación y trazabilidad de parámetros.
- Pendientes: progresión deportiva avanzada y aumentos automáticos de kg. P62 conserva la preferencia del usuario, pero no activa automatismos en esta versión.

### Fase 8 — persistencia, integración y offline

- Cambios: perfiles locales opcionales cifrados AES-GCM-256 con PBKDF2-SHA256, sal aleatoria y nonce por escritura. Nuevos perfiles: 600.000 iteraciones; lector compatible con contenedores anteriores de 310.000. Frase de mínimo 12 caracteres; clave solo en memoria. Exportar/importar respaldo cifrado sin sobrescribir otro perfil. Guardado en cola, aviso antes de salir con cambios pendientes y errores visibles.
- Creados: `data/vault.ts`, `components/FitnessSettings.tsx`, `OfflineStatus.tsx`, `ActivitySummary.tsx`, `TrainingCalendarSummary.tsx`, `public/fitness-sw.js`, `src/vite-env.d.ts`. Modificados: proveedor, `main.tsx`, Inicio, Agenda, Alimentación y Mi personaje.
- Reutilizados: contextos compartidos; los enlaces a Alimentación son optativos y solo resumen actividad. Los eventos de plan se derivan y no duplican eventos persistidos. Mi personaje muestra actividad registrada sin transformar anatomía.
- Entidades: contenedor cifrado schema2, ownerId local, consentimientos y metadatos de integración. No se crea base de datos ni se migra SQL. No existe autenticación de servidor o aislamiento entre cuentas remotas; un perfil local desbloqueado queda accesible al código de la aplicación en ese origen.
- Verificación: cifrado/descifrado, contraseña incorrecta, alteración del propietario, estructura, compatibilidad y pausa al recuperar. En navegador de producción se detuvo Vite preview, se recargó desde caché, se abrió biblioteca e inició sesión/registró serie. La creación/desbloqueo de una contraseña personal en UI no se automatizó; recuperación persistente verificada a nivel de servicio, no extremo a extremo con credenciales del usuario.
- Defecto detectado/corregido: `Vary: Origin` impedía encontrar módulos en caché sin red; las búsquedas locales de estáticos ignoran Vary. Cachea interfaz y assets, no respuestas médicas ni una copia descifrada del perfil.
- Pendientes: backend, autenticación, sincronización y resolución de conflictos entre dispositivos, permisos de servidor, IA real, Garmin/Apple Health/Health Connect y comunidad conectada. No se simulan conexiones. El service worker requiere primera carga correcta de producción y disponibilidad del almacenamiento del navegador.

## Validación consolidada

- 91 pruebas automatizadas en 6 archivos: dominio previo de Finanzas/Fitness, navegación y motores nuevos. Todas pasan.
- TypeScript estricto y compilación de producción completados correctamente: 719 módulos; chunks principales de 439,27 kB y 459,89 kB (sin comprimir). `git diff --check` sin errores de espacios.
- Pruebas manuales de interfaz: evaluación, aprobación, entrenamiento completo, estadísticas, cambio de tema, consentimiento con Alimentación y vista móvil.
- Prueba offline real descrita en fase 8. No equivale a una prueba de sincronización: no existe servidor de datos.
- No se añadieron dependencias de ejecución para el rediseño. Se conservan las versiones y adaptación Rollup WASM del checkpoint.
- No se publicaron datos, no se contrató servicio y no se fusionó a master.

## Ejecutar y verificar

Desde la raíz del repositorio: `pnpm dev`, abrir `http://127.0.0.1:5173/fitness`. `pnpm test` ejecuta la suite; `pnpm build` compila. Si npm no está en PATH, sus equivalentes locales son `node node_modules/vitest/vitest.mjs run`, `node node_modules/typescript/bin/tsc -b` y `node node_modules/vite/bin/vite.js build`.

1. Evaluación: completar datos propios, disponibilidad y seguridad. Sin ellos, debe bloquear propuesta. Una alarma debe suspenderla y mostrar orientación de valoración; no diagnostica.
2. Plan: revisar y aprobar expresamente; solo entonces aparece como activo. Iniciar la sesión correspondiente al día actual, registrar series y feedback.
3. Configuración: opcionalmente crear perfil con una frase propia. Sin ese paso el estado es temporal. Conservar la frase y exportar respaldo: no hay recuperación de contraseña. Bloquear, abrir y comprobar el historial.
4. Offline: compilar y ejecutar `pnpm preview`; esperar mensaje de disponibilidad offline, detener únicamente preview y recargar. El modo desarrollo no registra service worker.
5. Para revisar cambios: `git diff` frente al checkpoint `42131ec`; los archivos nuevos también aparecen en `git status`. La implementación no está fusionada a master.

## Riesgos y límites explícitos

La validación local de síntomas es un filtro conservador de software, no autorización médica. La biblioteca tiene revisión documental técnica, no revisión clínica. Las normas de rutina cubren un subconjunto de adultos sin restricciones declaradas; no todos los deportes del cuestionario. Un usuario puede seguir usando el editor manual, claramente separado de la generación. No se ajusta una dieta ni se usan datos ilustrativos de Salud como si fueran mediciones reales.

El cifrado protege el contenido guardado y los respaldos mientras el perfil está bloqueado. No sustituye seguridad del equipo, revisión de dependencias, protección contra XSS ni cuentas/roles de servidor. ownerId es una identidad local; el archivo contiene ese UUID y metadatos de cifrado visibles. El navegador puede borrar su almacenamiento: exportar respaldo es necesario para conservar datos fuera de ese dispositivo. No se asegura sincronización, alta disponibilidad ni revisión clínica por esta entrega.


## Simplificación de la evaluación (3 de diciembre de 2026)

El recorrido inicial pasa a cinco pasos: objetivo/edad, actividades/capacidad y nivel por disciplina, seguridad, lugar/equipo y calendario. Pide 14 preguntas directas, más niveles condicionales y disponibilidad semanal. Las ocho respuestas de salud se conservan explícitas; no se combinan en una respuesta que pudiera ocultar una alerta. Los campos P33–P36 se derivan de un solo calendario. P12, P13, P16, P19 y P62 dejan de ser requisitos del generador porque duplicaban experiencia o no intervienen en sus reglas actuales. Los 64 IDs y las respuestas anteriores permanecen disponibles en personalización adicional; no hay migración destructiva.

Interfaz: pasos seleccionables, tarjetas de respuesta, transiciones compatibles con movimiento reducido, foco en el encabezado al avanzar y resumen con accesos para editar. Lugar/equipo del flujo breve se aplican a todos los días al editarlos; personalización adicional permite variantes diarias. La generación sigue validando todos los requisitos aunque se salte entre pasos.

Pruebas: 93 pasan, incluida generación con el conjunto reducido, calendario sin preguntas duplicadas, conservación de filtros de seguridad y recorrido ampliado. Navegador: avance de objetivo a experiencia con respuestas previas conservadas; resumen y tarjetas comprobados. La evaluación sigue siendo un cuestionario propio sin validación clínica.

## Vista ilustrada de rutinas

El diálogo de sesión incorpora SessionPreview: resumen de duración y fases, selector horizontal por ejercicio, navegación anterior/siguiente, SVG por movimiento, series/repeticiones, descanso, esfuerzo objetivo, instrucciones y detalles desplegables de seguridad/alternativas. Se reutilizan biblioteca y parámetros del plan, sin cambiar rutinas ni registrar cumplimiento al explorar. Las ilustraciones son esquemas propios, no animaciones clínicas o biomecánicas validadas. Se diferenciaron poses de puente, flexión en pared/suelo, bird-dog, remo, retracción escapular, curl, elevaciones, press vertical, jalón, zancada, gemelos y bicicleta; otros mantienen esquemas por patrón. Dialog admite una clase opcional para ampliar solo esta vista. Verificados selección de ejercicio, parámetros e instrucciones en navegador.

## Modelo articulado piloto

Se añade un laboratorio independiente con cinco animaciones SVG (curl, sentadilla, flexiones, press de hombros y remo). No sustituye automáticamente la biblioteca y no cambia planes/registros. Arquitectura, pruebas, revisión técnica pendiente y aprobación en [fitness-animation-pilots.md](fitness-animation-pilots.md).

## Evaluación por escenarios

Se separan datos ausentes, incertidumbre, negativa a responder, antecedentes y motivos actuales. Se añade contexto condicional y confirmación sin generación. La vigencia se compara por contenido, no por navegación/updatedAt, y se revisa seguridad al iniciar una sesión del plan. Matriz de variables, usos, pruebas y límites en [fitness-assessment-scenarios.md](fitness-assessment-scenarios.md).

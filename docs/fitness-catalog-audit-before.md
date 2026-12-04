# Auditoría previa — catálogo maestro Fitness

4 de diciembre de 2026. Corte previo a cambios de implementación de esta etapa.

## Cobertura encontrada

21 ejercicios únicos en `data/exerciseLibrary.ts`. 4 recursos estáticos específicos (fotograma del SVG compartido) y 4 secuencias reproducibles: squat, wall-push, scapula, bridge. Cobertura estática real: **4/21 = 19,05 %**. Cobertura de animación disponible: **4/21 = 19,05 %**. Animaciones con aprobación técnica profesional registrada: **0/21 = 0 %**. Los cuatro movimientos están pendientes de revisión; disponibilidad no significa validación.

17 ejercicios sin recurso visual específico: row, press, lunge, curl, raise, pushup, band-row, bird-dog, calf, walk, run, cycle, swim, mobility, rotation, overhead-press, pulldown. En esos casos se renderiza un icono neutro de documento e instrucciones, no una ilustración del ejercicio.

`illustration: own-svg` en las 21 fichas no refleja esa cobertura real. `animation: null` en las mismas fichas tampoco refleja los cuatro recursos existentes. Nombres alternativos son actualmente IDs, varios errores/cuidados se generan mediante textos generales y no hay un registro de revisión que pruebe la fecha `reviewedOn`. Debe separarse disponibilidad de recurso, revisión de contenido y validación profesional.

## Generación e identificadores

No hay IA remota ni nombres inventados por un modelo en este checkout. `TrainingPlanGenerator` declara `source: local-rules`; `ExerciseSelectionEngine` consulta `compatibleExercises` y selecciona IDs existentes por patrón, nivel, equipo y preferencias. `TrainingSafetyEngine` conserva el bloqueo por riesgos/restricciones fuera de su alcance; `TrainingPlanValidator` rechaza IDs desconocidos. No hay filtro por disponibilidad de animación, y no debe añadirse.

IDs históricos a preservar: `row` (remo unilateral con mancuerna y apoyo de mano), `press` (press de pecho con mancuernas en banco plano), `overhead-press` (press de hombros sentado con mancuernas), `lunge` (zancada sin carga), `raise` (elevación lateral con mancuernas), `calf` (elevación de talones sin carga). No se reasignarán a variantes con barra, polea u otra postura. El catálogo identifica `Banco` para press y overhead-press; row indica superficie de apoyo en instrucciones, pero no exige banco.

De los diez ejercicios priorizados, faltan tres fichas: peso muerto rumano, plancha abdominal y extensión de tríceps. Deben introducirse como variantes explícitas y nuevos IDs, sin sustituir IDs de rutinas existentes.

## Recursos y consumidores

`exerciseVisuals.ts` solo vincula cuatro IDs a `sessionMotions`. `ExerciseVisual` y `ExerciseTechnique` son el acceso común de biblioteca, detalle de rutina, entrenamiento activo y galería. `ExerciseIllustration` y `ExerciseAnimationLab` son adaptadores, sin arte independiente. Núcleo reutilizable: `ArticulatedBody`, `WallPushBody`, `ExerciseAvatar`, `ExerciseAnimationPlayer`; no existe LifeOSAvatarCore con ese nombre. Equipamiento local existente: Dumbbell, Bench, Mat y pared; faltan recursos independientes para barra/discos, polea, máquina y banda.

## Orden de implementación aprobado por el pedido

1. Conservar este corte y consolidar metadatos/variantes/estados en catálogo maestro, con adaptador compatible.
2. Cubrir los diez ejercicios prioritarios con ilustraciones de sus variantes exactas; iniciar animaciones específicas por remo y press de pecho, siempre en revisión.
3. Vincular selección/validación a IDs maestros, sin modificar dosis ni sesiones históricas y sin filtrar por arte.
4. Carga diferida de recursos locales y comprobación de caché offline de chunks instalados.
5. Medir de nuevo cobertura sobre el total real y mantener un plan hasta 100 fichas, sin contar propuestas como implementadas.

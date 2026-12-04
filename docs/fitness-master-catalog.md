# Catálogo maestro — primera etapa

4 de diciembre de 2026. Auditoría previa conservada en [fitness-catalog-audit-before.md](fitness-catalog-audit-before.md). Revisión visual: http://127.0.0.1:5173/fitness?view=demostraciones. Biblioteca: http://127.0.0.1:5173/fitness?view=biblioteca.

## Cobertura real

| Medida                                    | Antes (21 fichas) | Después (24 fichas) |
| ----------------------------------------- | ----------------- | ------------------- |
| Ilustraciones específicas disponibles     | 4 · 19,05 %       | 14 · 58,33 %        |
| Animaciones disponibles                   | 4 · 19,05 %       | 6 · 25,00 %         |
| Validación técnica profesional registrada | 0 · 0 %           | 0 · 0 %             |
| Sin recurso específico                    | 17                | 10                  |

Las ilustraciones de los cuatro movimientos anteriores son posturas estáticas de sus SVG, no cuatro archivos adicionales. No se cuentan equipamiento, iconos neutros, variantes propuestas ni fases de una animación como ejercicios cubiertos. La cobertura se calcula desde `catalogCoverage()` sobre los registros realmente instalados.

Nuevas ilustraciones: `row` (remo unilateral con mancuerna y mano apoyada), `press` (dos mancuernas en banco plano), `curl` (de pie con dos mancuernas), `overhead-press` (sentado con dos mancuernas), `rdl-dumbbell` (rumano bilateral con mancuernas), `lunge` (zancada adelante sin carga), `raise` (elevaciones laterales con mancuernas), `plank-forearms` (plancha sobre antebrazos y puntas), `triceps-kickback` (patada unilateral con mancuerna y apoyo), `calf` (elevación bilateral de talones con apoyo de equilibrio).

Nuevas animaciones: **remo y press de pecho**, con secuencias y apoyos independientes. Conservan el reproductor, el reloj RAF, pausa, velocidades, recorrido, bucle, modos y movimiento reducido. No se ha reutilizado el curl como remo ni el press vertical como press de pecho. Las otras ocho incorporaciones son ilustraciones estáticas, no animaciones anunciadas como disponibles.

Sin recurso específico todavía: `pushup`, `band-row`, `bird-dog`, `walk`, `run`, `cycle`, `swim`, `mobility`, `rotation`, `pulldown`. Se muestran icono deportivo neutro e instrucciones. Su disponibilidad deportiva no se condiciona a tener animación.

## Arquitectura e integración

`masterExercises.ts` es la fuente pública: ID estable, nombre, alias, familia/variante/postura, categoría, músculos, equipo, nivel, patrón, instrucciones, seguridad, errores, alternativas, variantes relacionadas, recursos locales, perspectiva y estado de revisión. `exerciseDefinitions.ts` conserva las 21 definiciones anteriores como datos de base; no es una segunda biblioteca pública. `exerciseLibrary.ts` es un adaptador compatible hacia el maestro. `exerciseCatalog` ya se deriva del mismo registro, sin repetir ocho nombres en el dominio de entrenamiento.

Los tres IDs nuevos no sustituyen registros anteriores. `row`, `press`, `lunge`, `raise`, `overhead-press` y `calf` conservan su identidad. Las relaciones de variante se agrupan por familia; remo con banda y mancuerna no comparten recurso, y flexión en pared/suelo tampoco.

Se separan dos ejes: disponibilidad (`pending`, `illustration-available`, `animation-available`) y revisión (`pending`, `in-review`, `technically-validated`). Existen los cinco estados solicitados sin confundir «se puede reproducir» con «está validado». Ningún registro tiene revisor/fecha profesional inventados; la antigua fecha genérica se sustituyó por «Pendiente». La interfaz final utiliza «Instrucciones disponibles», «Ilustración educativa» y «Demostración en revisión», sin «Recurso provisional».

`ExerciseVisual`/`ExerciseTechnique` resuelven por ID y cargan recursos mediante `React.lazy`/`Suspense`. Las vistas previas se cargan al entrar en el área visible y no ejecutan animación. `StaticExerciseResource` y `CatalogIllustration` reutilizan `ArticulatedBody`, `WallPushBody`, el avatar actual y el equipamiento, sin dibujos por sección. `exercisePlayback` permite que el mismo `ExerciseAnimationPlayer` utilice las cuatro secuencias anteriores y las dos nuevas. `nativePoseRenderer` mantiene las actualizaciones de atributos SVG, sin estado React por fotograma.

Equipamiento independiente local en `CatalogEquipment`: mancuerna, barra, discos, banco, polea, máquina, banda, colchoneta y superficie de apoyo. Crear la pieza no implica haber implementado ni validado todos sus ejercicios posibles. No se añade dependencia, servicio externo o motor.

El generador real sigue siendo `local-rules`, sin IA externa. `ExerciseSelectionEngine` consulta `compatibleMasterExercises` y el validador resuelve el adaptador maestro. `requireExerciseIds` rechaza texto libre/IDs desconocidos para una futura integración. Se conservan los filtros de equipo, experiencia, preferencias y seguridad. No se modifica la pauta de series, reps, cargas, descansos, RPE ni RIR, ni se regeneran planes existentes. La plancha isométrica es `manual-only` porque el motor actual prescribe repeticiones dinámicas; no se convierte automáticamente una duración en repeticiones. Su exclusión de generación se debe al modelo de dosis, no a gráficos.

## Verificación y límites

Pruebas: IDs únicos; referencias entre variantes/alternativas; cobertura; selección con ejercicios sin animación; rechazo de nombres arbitrarios; 10 poses distintas renderizadas sin recursos remotos; nueve piezas de equipamiento; longitudes constantes de brazos en las dos secuencias; muñeca de apoyo fija en el remo; pies y hombros estables y antebrazo vertical en el press; continuidad de inicio/cierre. Se conservan las pruebas previas de sesiones, guardado cifrado y generación.

Referencias educativas consultadas: [biblioteca ACE](https://www.acefitness.org/resources/everyone/exercise-library/), [remo unilateral ACE](https://www.acefitness.org/resources/everyone/exercise-library/126/single-arm-row/), [biblioteca NASM](https://www.nasm.org/resource-center/exercise-library). La consulta de una referencia y las comprobaciones geométricas no equivalen a aprobación profesional. Las ilustraciones son proyecciones estilizadas, no una evaluación anatómica individual.

Los chunks diferidos se guardan por el service worker existente cuando se solicitan bajo su control. El funcionamiento offline corresponde a recursos ya instalados mediante una visita online; no se promete que una variante nunca descargada aparezca sin conexión. No se guardan registros personales dentro de la caché de recursos.

## Plan hasta 100 ejercicios de fuerza y movilidad

Los cuatro ejercicios cardiovasculares históricos se conservan aparte. Objetivo: 100 de las ocho familias solicitadas, más esos cuatro registros existentes (104 registros totales al completar todas las etapas). La clasificación asigna una familia editorial principal por ficha para no contar dos veces ejercicios multiarticulares.

| Familia                       | Implementadas ahora | Objetivo | Nuevas fichas pendientes |
| ----------------------------- | ------------------: | -------: | -----------------------: |
| Pecho                         |                   3 |       12 |                        9 |
| Espalda                       |                   4 |       14 |                       10 |
| Hombros                       |                   2 |       12 |                       10 |
| Brazos                        |                   2 |       16 |                       14 |
| Piernas                       |                   3 |       16 |                       13 |
| Glúteos / bisagra             |                   2 |       10 |                        8 |
| Abdomen                       |                   2 |       10 |                        8 |
| Movilidad                     |                   2 |       10 |                        8 |
| **Total de fuerza/movilidad** |              **20** |  **100** |                   **80** |

1. Aprobar visual y técnicamente estas diez ilustraciones y los dos movimientos; corregir antes de escalar.
2. Cubrir los diez huecos actuales empezando por flexiones, remo con banda, bird-dog y jalón. Añadir animaciones a las ocho ilustraciones prioritarias aún estáticas.
3. Incorporar lotes de 10–15 variantes explícitas: press inclinado con mancuernas frente a barra; remos en polea frente a banda; press sentado frente a de pie; curls por agarre; rumano frente a peso muerto desde suelo; zancada adelante frente a atrás; plancha de antebrazos frente a manos. Cada variante recibe ID, equipo, pauta compatible, recursos propios y revisión.
4. Ampliar por familia hasta el objetivo con pruebas de selección, límites y equipos en cada lote. No introducir 80 nombres vacíos ni marcarlos como cobertura actual.

Cierre: TypeScript y 166 pruebas de integración/dominio en 16 archivos aprobados. Compilación con chunks separados para recurso estático, avatar y reproductor; bundle principal de aproximadamente 496 kB, sin el aviso anterior del umbral de 500 kB. Recarga de producción, reproducción de remo y visualización de curl verificadas con el servidor de vista previa detenido, recuperando los chunks ya instalados. No se midió una nueva tasa de FPS ni se afirma validación profesional por esas comprobaciones.

# Reproductor de ejercicios — cuatro pilotos y optimización

Fecha: 4 de diciembre de 2026. Abrir http://127.0.0.1:5173/fitness?view=demostraciones o el detalle de la rutina actual. Pilotos: sentadilla, flexión en pared, retracción escapular sin carga y puente de glúteos. Alcance limitado a presentación y reproducción; sin cambios en generación, parámetros, entidades de entrenamiento ni registros.

## Arquitectura y componentes reutilizables

| Componente              | Función                                                                                                                                                                  |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| ExerciseAnimationPlayer | Estado local de controles y ciclo requestAnimationFrame, sin estado global por fotograma.                                                                                |
| ExerciseAvatar          | Reutiliza piel, cabello, peinado, camiseta y accesorio del avatar; memoizado. Malla SVG articulada con contornos rellenos, rostro, calzado, sombras y uniones continuas. |
| ExerciseEquipment       | Recursos SVG locales de pared, esterilla y banco reutilizado.                                                                                                            |
| MuscleHighlight         | Distingue principales (violeta) y secundarios (ámbar). Superposición ilustrativa, no activación medida.                                                                  |
| AnimationControls       | Reproducir/pausar, repetir, barra temporal, 0,5×/1×/1,5×/2× y posiciones inicial/final.                                                                                  |
| ExerciseTechniqueGuide  | Indicaciones por fase, leyenda muscular, error/corrección y referencia documental.                                                                                       |
| sessionMotions          | Contrato independiente para cada uno de los cuatro movimientos, curvas, apoyos, encuadre fijo por ejercicio y errores específicos.                                       |
| nativePoseRenderer      | Enlaza nodos SVG una vez y solo actualiza transforms/atributos que cambian. No busca nodos en cada fotograma.                                                            |
| playbackClock           | Progreso basado en deltaTime real; aplica velocidad sin reiniciar fase.                                                                                                  |
| AnimationProbe          | Diagnóstico optativo mediante ?perf=1: cadencia de callbacks, periodos, coste JS y Profiler de React en desarrollo.                                                      |

SessionPreview conserva sus dos columnas. Únicamente los cuatro IDs del piloto muestran el reproductor en la columna izquierda. La derecha sigue leyendo exactamente series, repeticiones, kg, descanso, RPE y RIR del plan. Otros ejercicios conservan su presentación anterior; no se aplica un movimiento genérico como sustitución.

La jerarquía gráfica incluye pelvis/torso, caderas, muslos, rodillas, piernas, tobillos/pies, hombros, brazos, codos, antebrazos/muñecas/manos y cabeza/cuello. Las longitudes se mantienen fijas. El desplazamiento escapular es pequeño e independiente del tronco. El modelo sigue siendo una proyección lateral estilizada; no reconstruye anatomía individual ni movimiento 3D.

## Diagnóstico antes de modificar el motor

Se inspeccionó y midió la primera versión integrada. Usaba requestAnimationFrame, por lo que cambiar un temporizador no era la solución principal. No usaba setInterval ni estado global por fotograma. Los problemas identificados fueron:

- Ciclos de 6 o 7 segundos, con una meseta estática entre aproximadamente el 42 % y 58 % del ciclo para varias secuencias: lentitud perceptible.
- setProgress por fotograma, que provocaba reconciliación de React del reproductor y del SVG entero, aunque el padre externo no necesitaba actualizarse.
- Una curva compartida para varios ejercicios y un encuadre de cuerpo completo que dejaba demasiado vacío, especialmente en el puente.
- Reiniciar el efecto RAF al cambiar velocidad reiniciaba su referencia temporal. La posición no debía volver a cero, pero podía perderse el intervalo de transición.

La línea base se recogió con ventanas de 8 segundos, velocidad 1× y vista de escritorio del navegador integrado. Los resultados son muestras de ese entorno; no un benchmark aislado de GPU/CPU.

## Cambios de reproducción y continuidad

Se actualizan los grupos SVG con referencias cacheadas y escrituras de atributos solo cuando cambia el valor. El avatar memoizado no se reconstruye por cada avance. Los controles/texto de progreso se sincronizan aproximadamente cuatro veces por segundo; la pose y el deslizador avanzan con RAF. El estado global del usuario no participa.

El reloj usa el delta real de RAF. Pausar/reanudar conserva la fase; al ocultar pestaña se suspende y no se suma el tiempo ausente como movimiento. Al salir del área visible se cancela el bucle hasta volver. Se cancelan RAF y observadores al desmontar/cambiar ejercicio. Los cambios de velocidad actualizan una referencia inmediata y no reinician el reloj.

| Piloto               | Ciclo normal | Curva y coordinación                                                | Apoyos                                                             |
| -------------------- | ------------ | ------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Sentadilla           | 3,8 s        | Coseno por fases, descenso 52 %, ascenso 48 %; sin meseta           | Pie calculado en cada pose, no interpolado libremente              |
| Flexión en pared     | 3,2 s        | Cúbica suave de ida y vuelta; cuerpo alineado                       | FK de piernas + IK de ambos brazos para pared                      |
| Retracción escapular | 3,4 s        | Entrada quíntica, pausa breve propia del gesto y retorno sinusoidal | Tronco y piernas estables; hombros se desplazan sin elevarse       |
| Puente de glúteos    | 3,6 s        | Coseno periódico continuo, sin meseta genérica                      | Hombros y pies anclados, IK de piernas, pelvis y torso coordinados |

La escala y el encuadre son constantes durante todo el ciclo de cada ejercicio. No hay zoom pulsante. Cada uno tiene un viewBox propio para ampliar el personaje y eliminar vacío. La velocidad de demostración no modifica el tempo prescrito ni la dosis del plan.

En modo Errores se comparan la referencia del piloto y un ejemplo a evitar: talones elevados en sentadilla, flexión de tronco en pared, encogimiento de hombros en retracción y exageración del arco lumbar en puente. No se titula la referencia como una ejecución clínicamente certificada. Esas ilustraciones requieren revisión profesional antes de presentarse como guía validada.

## Mediciones reales

Muestras guardadas en docs/measurements/fitness-animation-before.json, fitness-animation-after-dev.json y fitness-animation-production.json. FPS significa cadencia de callbacks/actualizaciones RAF, no una medición de fotogramas físicamente presentados por GPU. CPU del proceso y GPU no se aislaron; no se inventa un porcentaje de consumo.

### Desarrollo: antes y después

| Ejercicio        | FPS antes | FPS después | Actualizaciones React antes/después (8 s) | Tiempo React acumulado antes/después |
| ---------------- | --------: | ----------: | ----------------------------------------: | -----------------------------------: |
| Sentadilla       |     57,76 |       40,29 |                                  463 / 31 |                     1548,8 / 16,8 ms |
| Flexión en pared |     48,05 |       33,24 |                                  385 / 30 |                     1742,5 / 20,4 ms |
| Retracción       |     56,14 |       38,09 |                                  449 / 31 |                     1452,2 / 20,2 ms |
| Puente           |     22,68 |       51,02 |                                  182 / 31 |                     1193,1 / 27,5 ms |

La reducción de trabajo React está medida, pero no equivale a una mejora garantizada de FPS: tres muestras de escritorio quedaron por debajo de su línea base. Hubo variación entre ejecuciones; por ejemplo, otras muestras nativas de sentadilla dieron 29–32 FPS. No se atribuye esa variación a una causa de hardware sin perfilado adicional. El encuadre y el área rasterizada también cambiaron. La estabilidad a 60 FPS en escritorio queda pendiente de perfilado en dispositivo objetivo.

### Producción: escritorio y viewport móvil 390×844

| Ejercicio        | FPS escritorio | Intervalo medio escritorio | FPS vista móvil | Intervalo medio móvil | Coste JS medio móvil | Ciclo medido móvil |
| ---------------- | -------------: | -------------------------: | --------------: | --------------------: | -------------------: | -----------------: |
| Sentadilla       |          40,04 |                   24,97 ms |           60,00 |              16,67 ms |             0,165 ms |            3,808 s |
| Flexión en pared |          36,10 |                   27,70 ms |           60,00 |              16,67 ms |             0,159 ms |            3,208 s |
| Retracción       |          49,40 |                   20,24 ms |           60,00 |              16,67 ms |             0,128 ms |            3,408 s |
| Puente           |          56,51 |                   17,70 ms |           60,00 |              16,67 ms |             0,151 ms |            3,608 s |

En esa prueba móvil, p95 de intervalo fue aproximadamente 16,8 ms para los cuatro. La velocidad 2× del puente produjo un ciclo de 1,804 s; su muestra dio 51,14 FPS. Los resultados no prueban 60 FPS constantes en todos los dispositivos. Es un viewport emulado en el ordenador, no un teléfono físico. Profiler de React está desactivado en producción: sus ceros en el JSON no significan cero renderizados.

El coste JS mide cálculo y aplicación de pose, no rasterización, layout completo, pintura ni consumo total de CPU. El tiempo React es renderizado instrumentado en desarrollo; no tiempo total de presentación de un fotograma. Se conserva esta distinción para evitar conclusiones falsas.

## Verificación funcional y accesibilidad

- 142 pruebas automatizadas: invariantes de huesos/apoyos, 201 muestras por ejercicio, alineación del puente, curvas distintas, continuidad de límites, reloj equivalente a 30/60/120 Hz, cambio inmediato de velocidad, repetición/finalización y cacheado de nodos/escrituras.
- Revisión visual de los cuatro ejercicios y de los modos Técnica/Músculos/Errores. Tarjeta integrada comprobada con sus parámetros existentes visibles en la columna derecha.
- Cambio real de velocidad en navegador: la barra pasó de fase 0,577 a 0,691; no volvió a cero.
- Tras detener el servidor de previsualización, la compilación recargó desde caché, reprodujo la sentadilla y mostró el puente/comparación. Solo SVG, estilos y código locales; el enlace de referencia necesita conexión si se abre.
- Vista móvil de 390 px: página de 375 px, sin desbordamiento horizontal en la comprobación. Controles por teclado, nombres accesibles, foco visible y sin reproducción automática.
- prefers-reduced-motion desactiva reproducción continua y conserva fotogramas/slider. Se prueba la lógica y los controles estáticos; no se cambió la preferencia del sistema operativo del usuario para probarla.
- No se modificó el motor de generación, parámetros, entidades de entrenamiento, historial ni almacenamiento. No hay nuevas dependencias, servicios pagados ni despliegue.

## Referencias y revisión técnica pendiente

- [ACE: sentadilla](https://www.acefitness.org/resources/everyone/exercise-library/135/bodyweight-squat/).
- [NHS: flexión en pared](https://www.nhs.uk/live-well/exercise/strength-exercises/).
- [University of Guam: movilidad y retracción escapular](https://www.uog.edu/_resources/files/schools-and-colleges/school-of-nursing-and-health-sciences/NCH_Tip_sheet_booklet_Mobility_DIGITAL.pdf).
- [Cleveland Clinic: puente de glúteos](https://health.clevelandclinic.org/glute-bridges).

Se contrastaron las indicaciones y posiciones con estas referencias. Eso no certifica los fotogramas ni constituye revisión clínica. Antes de ampliar: aprobar la dirección visual, revisar con profesional las posturas/recorridos y corregir observaciones; medir de nuevo en el escritorio y móviles físicos objetivo. No se extiende este motor a otras secuencias en esta entrega.

## Reproducir las comprobaciones

pnpm test y pnpm build. pnpm preview sirve la compilación para probar offline tras la primera carga. La ruta ?view=demostraciones permite revisar sin generar un plan. Añadir &perf=1 muestra diagnóstico y Medir 8 s; esa instrumentación no aparece en el uso normal. Mantener ventana y personaje visibles, velocidad 1× y repetir mediciones sin carga externa para comparar. No comparar resultados de dev y producción como si fueran el mismo entorno.

Refinamiento posterior limitado a flexión en pared: [modelo continuo y comparación tecnológica](fitness-wall-push-refinement.md). El diagnóstico de rendimiento ahora se limita al modo desarrollo.

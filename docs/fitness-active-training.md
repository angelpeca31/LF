# Entrenamiento activo — gráficos compartidos y registro compacto

4 de diciembre de 2026. Implementación en `ActiveSession`, compartida por Entrenamiento de hoy y el editor de rutinas existentes. Vista: http://127.0.0.1:5173/fitness?view=hoy. Hace falta una sesión en curso; las pruebas visuales se hicieron con una rutina de ejemplo en una pestaña aislada, sin completar sesiones ni crear historial real.

## Inventario gráfico y unificación

| Antes                                                                                               | Resultado                                                                                                                                                                                                                                                                                                  |
| --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ExerciseIllustration`: catálogo de figuras por segmentos para sesión y algunos detalles de rutina. | Eliminados esos dibujos. El nombre se conserva como adaptador hacia `ExerciseVisual`, sin arte propio.                                                                                                                                                                                                     |
| `ExerciseLibrary`: avatar genérico idéntico para todos los ejercicios.                              | Vista estática y técnica resueltas por ID con el mismo recurso compartido.                                                                                                                                                                                                                                 |
| `SessionPreview`: seleccionaba movimientos mediante comprobación local y fallback separado.         | Usa `ExerciseTechnique`, sin tabla de selección propia.                                                                                                                                                                                                                                                    |
| `ExercisePilotReview`: reproductor directo para cuatro pilotos.                                     | Usa el mismo acceso compartido.                                                                                                                                                                                                                                                                            |
| `ExerciseAnimationLab`: otro reproductor experimental y cinco secuencias antiguas.                  | La ruta histórica redirige mediante un adaptador a la galería común. No mantiene un segundo reproductor activo ni publica ejercicios adicionales. Las definiciones matemáticas antiguas en `pilots.ts` permanecen por compatibilidad y pruebas del renderizador; no se usan como demostraciones aprobadas. |
| `ArticulatedBody`, `WallPushBody`, `ExerciseAvatar` y `ExerciseAnimationPlayer`.                    | Se reutilizan sin copiar el cuerpo ni los movimientos. `LifeOSAvatarCore` no existe en este checkout; `ArticulatedBody` es el núcleo gráfico disponible.                                                                                                                                                   |

`exerciseVisuals.ts` es el único punto que resuelve el identificador de ejercicio al movimiento de `sessionMotions`. `ExerciseVisual` muestra una postura estática del mismo SVG y `ExerciseTechnique` abre su reproductor e instrucciones. No se capturan imágenes duplicadas ni se crean representaciones por sección. Cambiar el recurso de `wall-push`, por ejemplo, actualiza biblioteca, detalle de rutina, sesión activa y demostraciones.

Ninguna animación de este checkout tiene aún aprobación técnica profesional registrada. Los cuatro pilotos se identifican como provisionales. Para los demás IDs se muestra un recurso neutral con el mensaje «Recurso provisional · sin animación» e instrucciones; no se usa el movimiento de otro ejercicio. La actualización anatómica continua sigue limitada a la flexión en pared de la fase anterior.

## Tarjeta y registro

Nombre, músculos, recurso estático seleccionable, series/repeticiones objetivo, descanso prescrito y barra de cumplimiento se agrupan en una cabecera compacta. La técnica se abre en un `dialog` sin cambiar la ruta ni desmontar la sesión. El cierre elimina el reproductor; las vistas previas no ejecutan RAF.

La tabla incluye serie, repeticiones, kg externos, RPE, RIR y estado. Notas por serie y observaciones generales se despliegan bajo demanda. Los campos numéricos de una serie completada son de solo lectura hasta desmarcarla. El esfuerzo sin registrar permanece `undefined`; se muestra vacío y no se deduce del esfuerzo objetivo. Las entradas parciales, incluso campos vacíos, se guardan como borrador al escribir y se validan al completar.

El historial consulta exclusivamente sesiones completadas. Muestra la fecha anterior y valores reales por serie; una carga desconocida se identifica como tal. No se inventan RPE, RIR, sesiones o tendencias. Si no hay antecedentes, se muestra el estado vacío.

`completeActiveSet` actualiza la serie por ID/índice. Si ya estaba completada, retorna el mismo estado: no agrega filas ni reinicia el descanso automático. `targets` conserva una instantánea de la dosis previa a escribir resultados, sin modificar el plan o rutina originales.

Técnica, sustitución, molestia, omisión, historial y descanso son controles compactos. La sustitución sigue las alternativas/equipo admitidos por la función existente, se ofrece antes de completar series y conserva series, cargas y descansos. El diálogo avisa que se limpiará el borrador del ejercicio sustituido y pide revisar la adecuación de la dosis. Las notas generales se conservan. El acceso a molestias permanece en la barra fija y también funciona con la sesión pausada; permite elegir el ejercicio y registrar/suspenderlo. No rellena esfuerzo o fatiga con ceros ficticios.

## Descanso y recuperación

Se reutiliza `Session.restUntil` como fecha absoluta y se añade configuración opcional de duración, pausa restante, inicio automático y aviso de finalización. Inicio automático desactivado por defecto; al activarlo, completar una serie inicia el descanso prescrito de ese ejercicio. Ajustar el temporizador manualmente no altera `exercise.rest`.

Incluye cuenta regresiva, iniciar, pausar/reanudar, reiniciar y ajustar segundos (0–1800). Cero no inicia una cuenta. El reloj de descanso es independiente de la pausa del cronómetro de sesión. El aviso es interno a LifeOS, sin permisos de notificaciones del sistema. Se muestra también dentro del diálogo de técnica si el descanso termina mientras está abierto.

`SessionRestNotifier` está montado en el proveedor, por lo que continúa al cambiar de sección. Al volver de una pestaña oculta comprueba la fecha real. La expiración verifica que la fecha aún corresponde al temporizador actual para que un callback anterior no finalice un descanso reiniciado. No requiere una actualización global cada segundo.

`FitnessContext` se separó del proveedor para evitar la dependencia circular proveedor → temporizador → proveedor y estabilizar la integración durante las actualizaciones de desarrollo.

El guardado cifrado existente conserva los nuevos campos sin migración destructiva. Solo se agregan campos opcionales: `Session.restTimer`, `SessionExercise.notes`, `setDrafts` y `targets`. Los perfiles antiguos siguen siendo válidos. En modo temporal se conserva el estado al navegar dentro de la app; recuperar tras recargar/cerrar requiere perfil cifrado, como antes. No se añaden datos de salud sin cifrar a localStorage.

## Verificación

- Pruebas de borradores incompletos, errores numéricos, pausa, idempotencia, dosis inalteradas, reloj absoluto, reinicio, expiración única, sustitución y consulta de historial real.
- Prueba de cifrado/descifrado con notas, borrador y descanso pausado.
- Resolución por ID y fallback sin asignar animaciones genéricas.
- Inspección en escritorio y viewport 390×844: documento de 375 px sin desbordamiento horizontal, tabla accesible y temporizador compacto. Es prueba de tamaño en navegador de escritorio, no en teléfono físico.
- En sesión de ejemplo: cambio de repeticiones, abrir/cerrar técnica, nota por serie, completar una serie con RPE/RIR vacíos, descanso automático, navegar a otra sección y volver sin perder el registro, aviso fuera de la sesión y acceso a molestias con la sesión pausada.
- Lista sin reproductores (`0`); diálogo de técnica con un reproductor (`1`). Biblioteca y sesión usan el mismo SVG de flexión en pared.

No se modifica el motor de generación, el esquema de planes, las rutinas originales ni las sesiones históricas. No se contratan servicios, añaden dependencias o extiende el refinamiento anatómico a otros ejercicios.

Cierre de verificación: TypeScript, 155 pruebas en 15 archivos y compilación de producción aprobados. Vite mantiene un aviso de tamaño del bundle principal: 507,13 kB minificado (159,81 kB gzip), por encima de su umbral orientativo de 500 kB. No se elevó el umbral ni se añadió un motor externo. Queda como mejora posterior separar la carga del módulo.

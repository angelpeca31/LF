# Pilotos de animación Fitness — arquitectura y revisión

Fecha: 3 de diciembre de 2026. Rama: codex/fitness-redesign. Estado: prototipos para aprobación visual; revisión técnica profesional pendiente. No se amplía al resto del catálogo ni se sustituyen las demostraciones existentes antes de la aprobación solicitada.

## Abrir

`pnpm dev` → http://127.0.0.1:5173/fitness?view=pilotos. Accesos en Biblioteca y en el detalle de rutina. No hace falta completar una evaluación ni iniciar una sesión para revisarlos.

## Arquitectura implementada

| Capa                   | Archivo en src/modules/fitness/animation | Responsabilidad                                                                                                                           |
| ---------------------- | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Contrato de movimiento | pilots.ts                                | Cinco IDs permitidos; fotogramas, duración, indicaciones, fuente y estado pendiente. No importa ni modifica el dominio de planes.         |
| Cinemática             | pilots.ts                                | Interpolación suave de ángulos, segmentos de longitud fija, cálculo de articulaciones, anclaje de apoyos y cinemática inversa del brazo.  |
| Personaje              | ArticulatedBody.tsx                      | SVG por capas: cabeza, torso, brazos, antebrazos, manos, muslos, piernas y pies. Contornos rellenos, ropa deportiva, facciones y sombras. |
| Equipamiento           | Equipment.tsx                            | Mancuerna, banco y esterilla reutilizables, locales e independientes del cuerpo.                                                          |
| Reproductor            | ExerciseAnimationLab.tsx                 | Reproducir/pausar, reiniciar, 0,5×/1×/1,5×, línea de tiempo, posiciones clave, dos perspectivas laterales, flechas y resaltado.           |
| Presentación           | animation.css                            | Escenario pastel, disposición móvil y estados de foco.                                                                                    |
| Pruebas                | animation.test.ts                        | Invariantes geométricos, poses distintas, apoyos, composición del SVG y ausencia de recursos gráficos remotos.                            |

El adaptador de apariencia recibe AvatarStyle desde el contexto actual: piel, cabello, peinado, camiseta y accesorio. No inventa nuevas características corporales ni cambia el avatar guardado. El cuerpo 2D tiene proporciones gráficas fijas; no reconstruye la anatomía ni las medidas reales del usuario.

Las rotaciones se sitúan en hombros, codos, caderas, rodillas y tobillos. Las manos siguen a los antebrazos; las mancuernas siguen al agarre. Las longitudes de torso y extremidades se mantienen constantes en todos los fotogramas. Cada ejercicio define su secuencia propia. No hay fallback que asigne una animación genérica a otro ejercicio.

Las perspectivas izquierda/derecha son proyecciones laterales reflejadas; no se ofrece una falsa vista frontal de un movimiento sagital. Una futura vista frontal requiere poses y controles de alineación específicos.

## Los cinco pilotos y qué se revisó

| Piloto              | Movimiento específico implementado                             | Comprobación de software / visual                                                                   | Revisión técnica pendiente                                                                                               |
| ------------------- | -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Curl con mancuernas | Flexión de codo con brazo y torso estables                     | Segmentos constantes y sin balanceo del tronco; pose final vista en escritorio                      | Supinación/agarre y ajuste de muñeca en la proyección lateral                                                            |
| Sentadilla          | Flexión de caderas y rodillas, inclinación del tronco, retorno | Anclaje del pie recalculado en cada muestra; pose final revisada                                    | Recorrido y relación tibia/tronco; una vista lateral no certifica alineación frontal de rodillas                         |
| Flexiones de pecho  | Cuerpo alineado, descenso y retorno con manos/pies anclados    | 101 muestras sin deslizamiento de apoyos y segmentos constantes; pose final revisada                | Apoyo de los dedos del pie, orientación de manos y codos, escápulas y cuello; no inferir corrección solo de la geometría |
| Press de hombros    | Elevación de brazos y extensión del codo sin mover el torso    | Pose final revisada; manos y mancuernas sin salir del escenario                                     | Plano escapular, rotación humeral y agarre; no se simulan esas dimensiones en 3D                                         |
| Remo con mancuerna  | Tracción unilateral, tronco fijo y mano libre sobre banco      | Una prueba detectó apoyo fuera del alcance y se corrigió a un punto alcanzable; pose final revisada | Posición de apoyo, recorrido escapular y ausencia de rotación axial vistos por entrenador                                |

No se declara ningún piloto técnicamente certificado. Las indicaciones se contrastan con referencias públicas; esa revisión documental no valida los fotogramas como demostración deportiva. La aprobación visual del usuario autoriza el siguiente paso de diseño, no sustituye la revisión de un profesional cualificado.

## Referencias

- [Mayo Clinic: curl de bíceps](https://www.mayoclinic.org/healthy-lifestyle/fitness/multimedia/biceps-curl/vid-20084675): codo próximo al cuerpo, muñeca estable, movimiento controlado.
- [ACE: sentadilla](https://www.acefitness.org/resources/everyone/exercise-library/135/bodyweight-squat/): desplazamiento de caderas, apoyo estable y control de rodillas/tronco.
- [ACE: flexiones](https://www.acefitness.org/resources/pros/expert-articles/7265/perfecting-the-push-up-for-all-levels/): estabilidad del cuerpo y progresión de la flexión.
- [ACE: remo unilateral](https://www.acefitness.org/resources/everyone/exercise-library/126/single-arm-row/): referencia documental para remo con banco/mancuerna.
- [ACE: catálogo de ejercicios](https://www.acefitness.org/resources/everyone/exercise-library/): clasificación y referencia general del press; revisión específica de ese piloto aún pendiente.

No se copiaron imágenes ni videos de esas fuentes. Los SVG son código propio y funcionan sin consultar esas páginas. El enlace de referencia solo sale a Internet si el usuario lo abre.

## Compatibilidad y rendimiento

- 102 pruebas pasan en 7 archivos, incluidas 9 pruebas nuevas. TypeScript y build de producción correctos (725 módulos; bundle principal 461,78 kB sin comprimir). Cada piloto se muestrea en 101 posiciones; se comprueban longitudes y límites del escenario. No se modifica el objeto de definición al interpolar.
- Una sola secuencia activa y un único requestAnimationFrame; se cancela al pausar/desmontar. Al quedar fuera del viewport no avanza, y al ocultar la pestaña se pausa. Sin reproducción automática, incluida preferencia de movimiento reducido; el usuario puede revisar solo fotogramas estáticos.
- Revisión de los cinco pilotos en escritorio. Controles de reproducción/pausa, velocidad 0,5×, perspectiva lateral izquierda y resaltado probados en navegador.
- Vista de 390×844: los cinco pilotos se seleccionaron y se llevaron a la posición final, con página de 375 px frente a viewport de 390 px y SVG de 309,33 px; sin desbordamiento horizontal. Escenario con 68 elementos SVG en el remo. Pendiente matriz de dispositivos físicos. No hay medición de FPS en teléfonos físicos; no se promete 60 FPS universal.
- Todos los recursos de ejecución son locales y entran en el bundle y caché de interfaz de producción existente. No hay vídeo, CDN, descarga ni conexión a una cuenta. La recuperación offline requiere la primera carga de producción y el caché disponible, como el resto de Fitness.

## Integración y aprobación

Se añaden únicamente la vista de laboratorio, enlaces y recursos de presentación. No hay cambios en planes, sesiones, cargas, reglas de generación, evaluaciones ni almacenamiento. La biblioteca conserva sus ilustraciones actuales hasta aprobación. No hay dependencia nueva ni base de datos nueva.

Para revisar: elegir los cinco pilotos, alternar preparación/posición final/retorno, mover la línea temporal, probar ambos laterales y revisar personalización del avatar. Tras aprobación visual, resolver las observaciones técnicas con profesional, registrar revisor/fecha/versión y solo entonces decidir la sustitución de esos cinco recursos. Cualquier ampliación a otro ejercicio requiere una nueva secuencia y revisión propia.


## Reproductor de cuatro ejercicios y rendimiento

El panel izquierdo usa ExerciseAnimationPlayer en sentadilla, flexión en pared, retracción escapular y puente. Modos Técnica/Músculos/Errores, reproducción local, 0,5–2×, repetición y posiciones. Motor SVG nativo con curvas específicas y ciclos de 3,2–3,8 s; aprobación técnica pendiente. Ver [arquitectura, pruebas y mediciones sin ocultar variaciones de FPS](fitness-exercise-player.md).

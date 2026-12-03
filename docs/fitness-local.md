# Fitness local

Fase autorizada el 3 de diciembre de 2026. Todo el estado es de demostración y reside en memoria. No se añadieron dependencias, IA, servicios externos o dispositivos deportivos.

## Funciones

- Preferencias: objetivo (Fuerza, Constancia o Condición física), nivel, equipo, días, duración prevista y horario. Seleccionar la rutina del plan semanal. Al menos un día debe permanecer elegido.
- Rutinas de ejemplo de cuerpo completo y peso corporal. Crear, editar y eliminar rutinas. Catálogo de ocho ejercicios; cada rutina usa ejercicios distintos y entre 1 y 10 series por ejercicio.
- Repeticiones de 1 a 100, carga externa de 0 a 500 kg en pasos de 0.5 kg y descanso de 0 a 300 segundos. Son límites técnicos de entrada, no recomendaciones deportivas.
- Una sesión activa a la vez. Cada inicio toma una copia de nombre, ejercicios, series y descanso. Editar la plantilla después no modifica esa copia ni el historial.
- Registrar repeticiones y carga del ejemplo al completar cada serie. Una serie completada queda de solo lectura hasta desmarcarla.
- Finalizar requiere completar todas las series y registrar una duración de 1 a 600 minutos. No se mide tiempo automáticamente; el descanso tampoco tiene temporizador.
- Descartar una sesión en curso pide confirmación y no cambia el historial. Eliminar historial pide confirmación y recalcula los resultados.
- No se puede eliminar la rutina asignada al plan semanal ni la de una sesión activa. Eliminar otras rutinas conserva sus sesiones completadas.

## Progreso y calendario

Inicio y Agenda usan el mismo estado del día en America/Mexico_City. Los días del plan tienen objetivo de una sesión. En descanso no se dibuja una barra de incumplimiento; si se entrena fuera del plan, cuenta como sesión del día. Varias sesiones completadas se registran, pero el objetivo diario sigue siendo una.

El nombre mostrado para una sesión activa o completada es el de su copia registrada, incluso si difiere de la rutina programada. La planificación semanal sigue mostrando la plantilla elegida. Las citas médicas y el entrenamiento pueden coexistir en Inicio.

Estadísticas: cantidad de sesiones completadas, duración ingresada y volumen externo (suma de repeticiones × kg externos de series completadas). No se cuenta el peso corporal ni se estiman calorías o fuerza. Una carga de 0 kg significa ausencia de carga externa. El volumen no es una medida universal de progreso.

El historial se filtra por rutina. El progreso por ejercicio muestra fecha, carga máxima registrada y repeticiones totales; a partir de dos sesiones se compara primera y última carga máxima. Las sesiones se ordenan por fecha y orden de registro. No se inventan tendencias ni se incluyen sesiones incompletas.

## Arquitectura y verificación

- `domain/training.ts`: reglas puras de preferencias, rutinas, sesiones, calendario y estadísticas.
- `data/fixtures.ts`: rutinas y preferencias iniciales, sin sesiones completadas ficticias precargadas.
- `data/FitnessProvider.tsx`: estado compartido en memoria entre rutas.
- `components/`: formularios, sesión activa y resumen reutilizado por Agenda.
- `routes.tsx` y `fitness.css`: composición y diseño adaptable.

Pruebas de dominio: validaciones de cargas/días, copias de rutinas, bloqueo de sesiones duplicadas e incompletas, edición por serie, duración, eliminación, volumen, calendario y distinción entre rutina realizada y programada. Se mantienen las pruebas de navegación y los módulos existentes.

Recorrido verificado en navegador: objetivo cambiado a Fuerza, duración prevista de 45 minutos y horario 19:00; edición de rutina; inicio con dos series; registro de 14 repeticiones × 7.5 kg y otra serie sin carga; bloqueo al desmarcar y finalización con 32 minutos. Resultado: 1 sesión, 32 minutos y 105 kg·rep; cumplimiento reflejado en Inicio y Agenda. También se comprobó crear una rutina y descartar otra sesión sin eliminar el historial.

Revisión de escritorio 1440 × 1000 y móvil 390 × 844, sin desbordamiento horizontal del documento. Los formularios tienen etiquetas, validación nativa, mensajes de error y confirmaciones en diálogos. No constituye auditoría integral de accesibilidad o validación deportiva.

Pendientes para fases futuras: biblioteca ampliada con instrucciones técnicas, distribución de distintas rutinas por día, calendario con fechas concretas, temporizadores, persistencia segura, respaldos e integraciones autorizadas. Las preferencias actuales no generan un programa personalizado.

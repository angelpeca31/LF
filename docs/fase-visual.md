# Primera implementación visual

Autorizada por el usuario el 3 de diciembre de 2026. Alcance: Inicio, Salud/Sueño, Alimentación, componentes SVG y primeras capas de avatar; adaptación móvil y accesibilidad básica.

## Diseño y componentes

Tarjetas blancas, sombras pastel, lavanda, iconos SVG personalizados, encabezados compartidos, anillos y barras de progreso. Inter 400/500/600 alojada en el bundle mediante @fontsource/inter 5.3.0, con licencia SIL OFL incluida en su dependencia. No se usan capturas como fondos.

`src/shared/components/Avatar.tsx` separa piernas, cuerpo, ropa, rostro, cabello y accesorios. Mi personaje permite cuatro tonos de piel, cuatro colores de cabello, cuatro colores de ropa, dos peinados y lentes. Su estilo se comparte con los dashboards. Las ilustraciones son vectoriales originales simplificadas, no reproducciones exactas de los personajes adjuntos. Complexión, rostro y ojos adicionales pendientes.

`Dashboard.tsx` centraliza paneles, acciones, diálogos nativos modales, progresos, anillos e ilustraciones de comidas. `Icon.tsx` centraliza la iconografía. `dashboard.css` define el layout adaptable. `DemoProvider` mantiene los estados de sesión y los comparte entre rutas. No escribe en localStorage, bases de datos o redes.

## Interacciones implementadas

- Marcar comidas recalcula calorías y macros desde las comidas seleccionadas y actualiza Inicio. Denominador de tres comidas; 2,200 kcal es referencia ilustrativa, no recomendación personalizada.
- Objetivo nutricional seleccionable, preferencias de demostración y lista de compras con casillas. Elegir vegetariano no transforma el menú; se indica expresamente.
- Plan semanal navegable que reutiliza el mismo menú de ejemplo. No se anuncia generación con IA ni personalización real.
- Agregar y quitar una cita ficticia actualiza Salud y el evento de ejemplo de Inicio. Registros de documentos vacíos; no hay carga de recetas o estudios.
- Registro de síntoma fijo de ejemplo, sin texto libre, y visualización opcional de seguimiento menstrual sin registrar ciclos.
- Calendario mensual navegable, con columnas lunes a domingo y alineación por fecha. Diciembre de 2026 contiene una enfermedad ficticia de muestra, independiente del día actual.
- Registrar horario y cambiar objetivo recalcula duración, progreso y promedio de las siete noches. No calcula eficiencia ni calidad. Historial disponible como tabla textual y gráficos Recharts.
- Personalización del avatar en vivo desde el menú del perfil, con restablecimiento.

## Verificación

- Compilación TypeScript/Vite correcta. Gráficos separados en chunk propio; archivos JS principales inferiores a 500 kB sin comprimir.
- 16 pruebas de Vitest: rutas y recuperación, exclusión de Mi personaje de navegación principal, identificación de demo/estados vacíos y cálculo de sueño con cruce de medianoche.
- Revisión real en navegador: escritorio 1440 × 1000, vista intermedia del navegador y móvil 390 × 844. Sin desbordamiento horizontal del documento en Inicio, Sueño y Alimentación comprobados.
- Comprobadas comidas de 2/3 a 3/3 y consumo de 1,200 a 1,720 kcal; lista de compras; creación de cita ficticia; edición de 22:45 a 23:00 con duración de 7 h 30 min; avatar con ropa morada y lentes reflejado en Inicio.
- Sin errores o advertencias de consola en la lectura de Alimentación durante la revisión.
- Foco visible, etiquetas en controles, botones con estado, enlace para saltar al contenido, diálogos nativos con Escape y foco modal, respeto a movimiento reducido y descripciones textuales de gráficos.

No constituye auditoría completa WCAG, prueba con lectores de pantalla o validación clínica. No se han conectado servicios, autenticación o persistencia. Antes de producción se requiere diseño de seguridad, pruebas de integración y revisión exhaustiva de accesibilidad. Los módulos restantes y personalización avanzada siguen fuera del alcance implementado.

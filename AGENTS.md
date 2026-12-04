# LifeOS: instrucciones permanentes

- Proyecto independiente de Base44. Stack: React, TypeScript, Vite, Tailwind CSS, React Router, Recharts, SVG y Vitest.
- Fase autorizada: rediseño progresivo de Fitness conforme a docs/fitness-redesign.md: evaluación, biblioteca, motor local verificable, planificación versionada, ejecución, progreso y recuperación local protegida. Conservar historial y módulos existentes. No contratar servicios, publicar, conectar APIs de pago ni fusionar la rama codex/fitness-redesign con master sin autorización.
- Referencias visuales oficiales: `referencias/`; conservarlas. Recrear con componentes funcionales, nunca con capturas como fondos.
- Idioma de interfaz y documentación: español. Diseño responsivo, accesible, minimalista y de tarjetas blancas con sombras pastel. Consultar `docs/diseno.md`.
- Cada módulo mantiene rutas, componentes, dominio y datos propios. Componentes comunes en `src/shared`; integraciones externas en `src/integrations`.
- No conectar bases de datos, IA, dispositivos ni servicios externos; no publicar ni contratar servicios durante esta fase.
- No usar información personal real ni presentar estadísticas ficticias como reales. Mostrar estados vacíos explícitos.
- No almacenar secretos en frontend. Confidencial no puede almacenar contraseñas ni información sensible hasta validar su arquitectura.
- Mi personaje solo se accede desde el menú del avatar. Sueño pertenece a Salud. No añadir indicadores de disciplina o energía.
- Antes de entregar cambios ejecutar compilación y pruebas pertinentes. No modificar archivos ajenos al proyecto.
- Mantener README y documentación coherentes con el estado real. No añadir dependencias sin necesidad.

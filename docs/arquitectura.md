# Arquitectura

SPA React con TypeScript estricto y Vite. React Router resuelve rutas independientes. Tailwind v4 usa el plugin oficial de Vite. Vitest verifica resolución de rutas, estados de navegación y cálculo de duración del sueño. Recharts implementa los gráficos de Sueño y se distribuye en un chunk separado.

Flujo previsto: rutas → componentes → dominio → interfaces de repositorios → adaptadores de datos. No importar adaptadores externos desde componentes. Las carpetas vacías solo reservan límites; todavía no implementan repositorios ni servicios. La fase visual comparte datos ficticios y estado efímero con DemoProvider en `src/shared/demo.tsx`; no hay persistencia. Las reglas de negocio definitivas se desarrollarán en el dominio de cada módulo cuando se autorice su implementación.

`app` compone módulos; `shared` no depende de módulos. `integrations/backend`, `ai` y `mobile` reservan Supabase, motores API y Capacitor sin instalarlos ni conectarlos. No hay persistencia o solicitudes de datos en ejecución.

Finanzas local dispone de un dominio puro en `modules/finance/domain/ledger.ts`, fixtures y proveedor de memoria propios, y formularios independientes. Inicio consulta sus selectores de saldos; Inicio y Agenda reutilizan su componente de recordatorios. No se mezclan los movimientos con el estado de Salud/Alimentación. Las reglas y límites se documentan en `finanzas-local.md`.

Fitness usa su dominio independiente `modules/fitness/domain/training.ts` y un proveedor propio en memoria. Inicio consume el resumen diario y Agenda el componente TrainingAgenda. Las sesiones guardan copias de la rutina y se mantienen independientes de sus futuras ediciones. Detalles en `fitness-local.md`.

Rutas: `/`, `/salud`, `/salud/sueno`, `/finanzas`, `/fitness`, `/alimentacion`, `/agenda`, `/comunidad`, `/confidencial`, `/mi-personaje`; cualquier otra muestra recuperación al inicio.

Preparación móvil: viewport, layout adaptable y separación de dominio. Capacitor y almacenamiento móvil requieren diseño posterior. Seguridad futura: modelo de amenazas, autenticación, autorización, políticas por usuario, minimización de datos y validación antes de manejar información privada. No colocar claves privilegiadas en variables VITE_*.

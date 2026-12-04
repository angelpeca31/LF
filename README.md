# LifeOS

Aplicación modular de gestión personal, desarrollada desde cero. Inicialización, primera fase visual y módulos locales de Finanzas y Fitness completados.

## Estado de la fase visual

- Inicio con avatar SVG de cuerpo completo, hábitos, saldos ilustrativos con referencias válidas y agenda compacta.
- Salud con biometría ficticia, cita de ejemplo, registros vacíos, calendario navegable y seguimiento menstrual opcional sin captura de datos.
- Sueño con horarios editables, objetivo de descanso, historial y gráficos Recharts. La duración se calcula del horario, sin inferir calidad médica.
- Alimentación con menús ilustrados en SVG, comidas que actualizan calorías/macros y el resumen de Inicio, objetivo, plan semanal de ejemplo y lista de compras interactiva.
- Mi personaje accesible desde el menú del perfil: piel, cabello, vestimenta, peinado y lentes. Primer conjunto de capas; complexión, formas del rostro y ojos pendientes.
- Inter incluida localmente mediante `@fontsource/inter` (licencia SIL OFL incluida en el paquete). Iconos SVG propios, sin solicitudes a servicios de fuentes o iconos.
- Los módulos ilustrativos y Finanzas mantienen estado temporal. Fitness permite optar por un perfil local cifrado y respaldos; sin activarlo también es temporal. No hay servicios externos conectados.

Comunidad y Confidencial mantienen sus vistas de estructura. La navegación superior conserva Alimentación, Finanzas y Salud según lo solicitado. El detalle de verificación está en [fase visual](docs/fase-visual.md).

## Fitness

Siete secciones con evaluación breve de cinco pasos (14 preguntas, niveles y calendario; 64 campos disponibles en modo ampliado), biblioteca de 21 ejercicios/actividades, motor local conservador de propuestas, aprobación y versionado, sesiones de fuerza/cardio y estadísticas de registros reales. Conserva el editor manual anterior. Perfil local cifrado opcional con respaldo exportable; interfaz offline disponible en producción tras la primera carga.

No incluye IA conectada, dispositivos, sincronización remota, protocolos clínicos ni preparación deportiva especializada. Los casos no compatibles se bloquean. Consultar el [registro técnico y validación del rediseño](docs/fitness-redesign.md).

## Finanzas local

Crear y editar cuentas ficticias de débito, crédito y ahorro; registrar, editar y eliminar ingresos, gastos y transferencias; filtrar movimientos por mes, tipo, categoría y cuenta. Presupuestos mensuales con excedentes visibles, metas asociadas a cuentas de ahorro, reporte de gastos por categoría y recordatorios de corte/pago en Finanzas, Inicio y Agenda.

Los saldos de Inicio ahora se calculan desde este módulo. Los gastos con crédito se contabilizan al comprar; pagar la tarjeta es una transferencia que reduce débito y deuda, sin duplicar gastos. Todos los importes se calculan en centavos enteros. La fecha de referencia usa America/Mexico_City.

La sección Mis bancos agrupa cuentas por banco y muestra únicamente bancos habilitados con saldo a favor o deuda. La administración permite habilitar bancos, agregar bancos de demostración y editar todas las cuentas, incluidas las que están en cero. Ocultar un banco no lo excluye de los totales financieros. Los nombres iniciales de bancos son ficticios.

El estado vive solo en memoria: navegar conserva los cambios; recargar restaura las cuentas y movimientos de demostración. No hay números bancarios, conexiones bancarias, pagos reales, intereses, estados de cuenta ni cálculo del pago mínimo. Consultar [reglas y verificación de Finanzas](docs/finanzas-local.md).

## Requisitos y ejecución

Node.js 22.12+ (validado con 24.22.3), npm y Git. Instalación estándar:

```powershell
npm install
npm run dev
npm run build
npm test
```

En el entorno inicial npm no estaba en PATH. Se instaló una copia local mediante pnpm, disponible con:

```powershell
node node_modules/npm/bin/npm-cli.js --version
node node_modules/npm/bin/npm-cli.js run dev
node node_modules/npm/bin/npm-cli.js run build
node node_modules/npm/bin/npm-cli.js test
```

También se puede usar `pnpm install --frozen-lockfile` y `pnpm dev`. `pnpm-lock.yaml` fija la instalación verificada. No mezclar gestores para actualizar dependencias. `npm install` resuelve los rangos de package.json si se elige migrar a npm.

Este equipo bloqueó el binario nativo de Rollup mediante Control de aplicaciones. `pnpm-workspace.yaml` selecciona la variante oficial `@rollup/wasm-node` y permite únicamente el script de instalación de esbuild. Para reproducir esta configuración, utilizar pnpm y el lockfile; una migración a npm deberá trasladar también el override. No se modificó la política de Windows.

Servidor exclusivamente local: http://127.0.0.1:5173. Detener con Ctrl+C. Para abrir rutas directamente en un alojamiento futuro se necesitará fallback SPA a index.html.

## Estructura

```text
src/
  app/                 # Shell, rutas y pruebas de navegación
  modules/
    home/ health/ finance/ fitness/ nutrition/
    agenda/ community/ confidential/ character/
      routes.tsx
      components/      # UI del módulo
      domain/          # Reglas y tipos; libro financiero y pruebas
      data/            # Datos ficticios y estado financiero en memoria
  shared/components/   # Componentes reutilizables
  shared/styles/       # Tokens y estilos comunes
  integrations/        # Reservas para backend, IA y móvil
docs/                  # Requisitos, arquitectura y diseño
referencias/           # Copias intactas de las referencias oficiales
```

Las vistas visuales usan datos ficticios identificados; los módulos restantes son estructuras sin datos personales. No hay persistencia, autenticación, IA ni conexiones externas. No es una aplicación lista para producción.

Documentación: [requisitos](docs/requisitos.md), [arquitectura](docs/arquitectura.md), [diseño](docs/diseno.md), [referencias](docs/referencias.md).

El [laboratorio de cinco pilotos articulados](docs/fitness-animation-pilots.md) está en `/fitness?view=pilotos`, pendiente de aprobación visual y revisión técnica antes de extenderlo a la biblioteca.

La evaluación incorpora [escenarios de respuestas y trazabilidad de uso](docs/fitness-assessment-scenarios.md), contexto de salud condicional y confirmación sin generación de plan.

La revisión de los [cuatro ejercicios de la rutina y su motor optimizado](docs/fitness-exercise-player.md) está disponible en `/fitness?view=demostraciones` y en el panel izquierdo del detalle de rutina. Incluye mediciones de rendimiento y límites de validación técnica.

Refinamiento del piloto de flexión en pared: [arquitectura, validación y alternativas](docs/fitness-wall-push-refinement.md).

Entrenamiento activo unificado: [recursos compartidos, registro y descanso](docs/fitness-active-training.md).

Catálogo maestro Fitness: [auditoría previa](docs/fitness-catalog-audit-before.md) y [cobertura/plan de ampliación](docs/fitness-master-catalog.md).
Administrador financiero: [bancos, ámbitos y validación](docs/finance-bank-administration.md).

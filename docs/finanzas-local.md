# Finanzas local: alcance y verificación

Fase autorizada e implementada el 3 de diciembre de 2026. No se añadieron dependencias. No hay persistencia ni servicios externos; toda la información es ficticia y temporal.

## Recorrido disponible

1. Crear una cuenta de débito, crédito o ahorro con saldo/deuda inicial.
2. Registrar ingresos, gastos o transferencias, incluida una transferencia para pagar deuda de tarjeta.
3. Editar o eliminar movimientos; se recalcula el historial completo.
4. Crear presupuestos por categoría y mes, ver disponible o excedente.
5. Asociar una meta a una cuenta de ahorro; los aportes se registran como transferencias.
6. Consultar saldos consolidados y gastos del mes; filtrar por tipo, cuenta o categoría.
7. Navegar a Inicio y Agenda para ver el mismo estado y los próximos cortes/pagos.

## Reglas financieras

La sección «Mis bancos» agrupa las cuentas por institución de demostración. Solo muestra bancos habilitados con activos o deuda distintos de cero; no oculta un banco por tener balance neto cero si existen saldos compensados. Se muestran saldo a favor (débito + ahorro), saldo en contra (deuda de crédito) y neto. Los saldos se calculan a partir de todos los movimientos.

«Administrar bancos y cuentas» permite habilitar/ocultar bancos, agregar instituciones ficticias y acceder a todas las cuentas, incluso con saldo cero o pertenecientes a bancos ocultos. Cada cuenta debe asociarse a un banco válido. Habilitar controla exclusivamente la visibilidad del resumen: los totales, movimientos, metas y recordatorios siempre conservan todas las cuentas. Los bancos iniciales Aurora, Norte y Horizonte son nombres ficticios, sin conexión real.

Verificación de esta actualización: compilación correcta y 49 pruebas aprobadas (cinco nuevas sobre agrupación, saldos compensados, bancos ocultos y vínculos válidos). En navegador se confirmó que ocultar Aurora conserva los totales, una cuenta en cero permanece administrable sin mostrar su banco y cambiar su saldo a $100 hace aparecer el banco habilitado.

- MXN únicamente. Importe monetario en centavos enteros, entradas con máximo dos decimales; sin aritmética de coma flotante sobre pesos. Cero permitido como saldo inicial; movimientos, límites, referencias y metas deben ser positivos cuando corresponda.
- Débito/ahorro representan activos. Crédito representa deuda positiva y límite disponible = límite menos deuda.
- Ingresos aumentan activos; gastos los reducen. Gastos con crédito aumentan deuda y cuentan en gasto del mes de compra.
- Transferir entre activos conserva su total. Transferir a crédito reduce el activo de origen y la deuda; no genera ingreso o gasto.
- No se permiten adelantos desde crédito, ingresos directos a crédito, transferencias a la misma cuenta, sobregiros, deuda sobre el límite ni pagos superiores a la deuda.
- Los saldos iniciales no cuentan como ingresos del mes y son anteriores a todos los movimientos.
- Validación cronológica por fecha, manteniendo el orden de captura para movimientos del mismo día. Editar conserva su posición. Una edición/eliminación se rechaza si invalida movimientos posteriores.
- Fecha válida, no futura, según America/Mexico_City. No hay operaciones programadas.
- Un presupuesto por categoría/mes. Incluye compras con crédito; excluye transferencias y pagos de tarjeta. Exceder un presupuesto avisa visualmente, sin bloquear gastos.
- Una meta por cuenta de ahorro para evitar sumar el mismo dinero dos veces. El avance usa el saldo actual, también si baja por retiros. Se puede superar la meta.
- Inicio muestra el total ahorrado y, por separado, el avance de las cuentas vinculadas a metas. No se asume que ahorro sin meta contribuya a una.
- Una cuenta con movimientos o metas no se elimina hasta retirar sus dependencias. No hay borrado en cascada.

## Fechas y reportes

Días de corte/pago configurables de 1 a 31 como recordatorios mensuales independientes. Si el mes tiene menos días se usa el último; se incluye el día actual y se busca la siguiente ocurrencia. No se calcula saldo al corte, pago mínimo, intereses, comisiones o vencimientos ajustados a días hábiles. No se ejecutan pagos ni se contacta a un banco.

Reporte mensual de ingresos, gastos, balance y distribución por categoría. El resumen mensual abarca todo el mes elegido; los filtros de la tabla no modifican el resumen, tal como indica la interfaz. Transferencias incluidas en el filtro de cuenta tanto en origen como en destino.

«Gastos por categoría» se sitúa al inicio de Finanzas, antes de los saldos y bancos, y utiliza una gráfica circular SVG tipo dona. Incluye total mensual, leyenda con importes y porcentajes, descripción accesible y estado sin gastos. Su selector de mes está sincronizado con movimientos y presupuestos. Verificado en navegador el cambio a un mes vacío y la adaptación móvil sin desbordamiento horizontal.

## Arquitectura

- `domain/ledger.ts`: tipos, importes, validación, saldos, resumen, presupuestos y fechas. Sin React ni acceso externo.
- `data/fixtures.ts`: cuentas y movimientos iniciales de demostración, fechados en el día local.
- `data/FinanceProvider.tsx`: estado en memoria; valida antes de reemplazarlo. El proveedor envuelve las rutas para conservar cambios al navegar.
- `components/FinanceForms.tsx`: formularios con validación nativa y mensajes del dominio.
- `components/FinanceDates.tsx`: recordatorios reutilizados en Finanzas, Inicio y Agenda.
- `routes.tsx`: composición de la vista, filtros y acciones de edición/eliminación.

## Verificación

44 pruebas totales: 28 nuevas para importes, gastos con crédito, pagos, transferencias, edición/eliminación, validación histórica, fechas, presupuestos, metas y saldos iniciales; más las 16 pruebas existentes.

Recorrido comprobado en navegador:

- Crear cuenta ficticia con $1,000; gasto de $1,200 rechazado por fondos insuficientes.
- Registrar gasto de $100.25 y editar a $150.25; la tabla y saldos reflejan exactamente el importe nuevo.
- Pagar $500 de tarjeta: deuda de $3,200 a $2,700, sin sumar gasto al mes.
- Reducir presupuesto de alimentación a $500: gasto de $600.25 muestra excedente de $100.25. Eliminar el gasto de prueba restaura disponible de $50.
- Aportar $250 a ahorro: meta e Inicio muestran $18,250. Crear una cuenta de ahorro y una nueva meta también funciona.
- Filtro de transferencias muestra solo pago y aporte; Agenda muestra corte/pago de las mismas cuentas.
- Revisadas vistas a 1440 × 1000 y 390 × 844, formulario móvil y ausencia de desbordamiento horizontal del documento. La tabla permite desplazamiento horizontal dentro de su región con acceso por teclado.
- Recargar restaura datos iniciales. Tras carga limpia no se observaron errores/advertencias de consola. Durante la edición en caliente aparecieron errores temporales al reemplazar el contexto; no se reprodujeron en la carga final.

Pendientes para fases futuras: persistencia y respaldos con arquitectura de privacidad definida, autenticación, conciliación, estados de cuenta, devoluciones, cuentas multimoneda y calendario personal completo. Esta fase no es un sistema financiero de producción ni una auditoría de accesibilidad completa.

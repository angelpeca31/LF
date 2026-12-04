# Administración de bancos y cuentas

4 de diciembre de 2026. Vista: http://127.0.0.1:5173/finanzas. Sin conexiones bancarias externas ni servicios contratados.

## Inspección y estructuras conservadas

Se reutilizan Bank, Account, Movement, Goal, balances, overview, validación, formularios y recordatorios. Importes continúan en centavos enteros. No se migran, borran o reemplazan movimientos históricos. Se agregan campos opcionales de institución, propietario, últimos cuatro dígitos, visibilidad, archivo y recordatorios; los datos anteriores siguen siendo representables.

El estado anterior inicializaba la aplicación con Aurora/Norte/Horizonte. `initialFinance` conserva esos ejemplos exclusivamente como dataset de demostración; `emptyFinance` inicia el ámbito personal sin datos ficticios. `FinanceProvider` separa estado personal y demostración; Inicio y sus próximos compromisos financieros consultan siempre `realState`, aunque Finanzas esté mostrando Demostración. Los estados anteriores sin etiqueta que sigan presentes en memoria se conservan mediante un ámbito de consulta, sin clasificarlos automáticamente como personales ni sumarlos a Inicio.

El modelo sigue siendo **local y temporal en memoria**, como antes: navegar conserva datos; recargar/cerrar no ofrece persistencia financiera. No se ha añadido almacenamiento sin cifrar ni se promete autenticación multiusuario. Cada espacio personal tiene un ID local de propietario y la validación rechaza cuentas/bancos de otro propietario; el guardado rechaza mezclar ámbitos. Esto no reemplaza un control de acceso de backend para una futura aplicación con cuentas autenticadas.

## Interfaz y catálogo

Catálogo de diez instituciones: BBVA, Santander, Banamex, Nu, Banorte, HSBC, Scotiabank, Banco Azteca, BanCoppel y Mercado Pago. También admite instituciones personalizadas. Se reutiliza la institución registrada si se agregan más cuentas del mismo banco; permite varias cuentas de un tipo. La cuadrícula muestra nombre, cantidad de cuentas, saldo total **solo de débito** e indicadores de tipos. Seleccionar abre un detalle, sin todos los formularios de edición a la vez.

No hay logotipos oficiales autorizados en el repositorio. El catálogo usa `logo: null`, iniciales tipográficas y paletas de referencia. No se descargaron ni dibujaron imitaciones de logotipos. Cuando exista un archivo autorizado local se podrá vincular en ese campo.

El registro permite seleccionar débito, crédito y ahorro simultáneamente, añadir formularios adicionales de un mismo tipo y guardar banco/cuentas/metas en una sola validación. No solicita números completos, CVV, NIP, claves o credenciales. La terminación opcional se limita a cuatro dígitos en formulario y dominio.

Débito: saldo disponible y movimientos recientes. Crédito: tarjeta con color de institución, nombre, terminación opcional, deuda, disponible, límite, utilización y días de corte/pago. Ahorro: saldo y meta; barra solo si hay una meta mayor a cero. Referencia de liquidez en débito ahora es opcional; sin referencia no se dibuja porcentaje en Inicio.

El menú contextual ofrece edición, movimientos, configuración/activación de recordatorios, ocultar/mostrar, archivar/restaurar y eliminación. Archivar solicita confirmación y conserva saldos/historial. Ocultar y archivar solo afectan visibilidad; no retiran dinero del cálculo. Los recordatorios de cuentas archivadas se suspenden y se conservan sus fechas para restauración. La eliminación tiene diálogo de confirmación y se bloquea cuando existen movimientos o una meta vinculados; se propone archivar en su lugar, sin pedir borrar el historial.

## Cálculos y pruebas

Inicio conserva exactamente tres indicadores: débito, deuda de crédito y ahorro. No suma ahorro al débito ni duplica aportes por la existencia de metas. Disponible de crédito = límite menos deuda, acotado a cero. Las referencias y metas no son dinero adicional.

Pruebas específicas: separación de ámbitos; estado personal inicial en cero; dataset demo intacto; IDs de instituciones únicos; múltiples cuentas y tipos; deuda/disponible; metas sin doble conteo; referencias ausentes; ocultación/archivo con mismos balances y mismo historial; rechazo de propietario incorrecto y de números de tarjeta de más de cuatro dígitos; corte/pago y recordatorios.

Inspección visual en pestaña aislada de demostración: registro de BBVA con débito $1.000, crédito con deuda $200/límite $5.000 y ahorro $1.500/meta $3.000; detalle mostró disponible $4.800 y cumplimiento del ahorro 50 %. Ocultar débito mantuvo el total bancario en $1.000. Se comprobó la confirmación de archivo sin aplicarla a registros reales. Inicio siguió con los tres indicadores personales a $0 pese a los saldos de demostración. Viewport 390×844: ancho de documento 375 px sin desbordamiento horizontal. Son importes de prueba en demostración, no datos del usuario.

La restauración del componente de Inicio tras una sobrescritura accidental se verificó mediante diff: se mantiene el ajuste previo de horario Fitness (`training.time`) y el resto de las modificaciones corresponden a separar los indicadores/recordatorios personales.

Cierre: TypeScript, 166 pruebas del proyecto y compilación de producción aprobados. El ámbito de demostración sigue identificado de forma explícita; no se aplicaron acciones destructivas a registros personales.

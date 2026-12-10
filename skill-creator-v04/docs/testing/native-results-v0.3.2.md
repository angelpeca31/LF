# Pruebas nativas de v0.3.2

Actualizado el 10 de diciembre de 2026. Este informe complementa el informe histórico de v0.2.1; no considera una instalación de archivos como prueba de ejecución con modelo.

| Agente | Descubrimiento nativo | Carga del contenido | Ejecución con modelo |
| --- | --- | --- | --- |
| Codex | Aprobado: app-server devuelve ruta, descripción y estado habilitado | Confirmada por respuesta del marcador exclusivo del cuerpo | Aprobada en Windows con Skill sintética y sandbox de solo lectura |
| Claude Code 2.1.335 | Aprobado: el evento de inicio enumera la Skill y su comando | No confirmada | Bloqueada: la cuenta requiere un plan compatible o acceso de API de pago |
| OpenCode 2.4.4 | Aprobado: registro nativo devuelve nombre y ruta instalada | Aprobada: API y herramienta `skill` devuelven el cuerpo | Aprobada en Windows con `opencode/deepseek-v4.1-flash-free` y Skill sintética |
| Cursor | No ejecutado | No ejecutada | No ejecutada |

## Codex

El 9 de diciembre se amplió la integración con una prueba opcional de ejecución real. Las dos pruebas aprobaron en 7.818 segundos: descubrimiento mediante app-server y respuesta exacta a un marcador aleatorio incluido únicamente en el cuerpo de una Skill sintética. La instalación se realiza mediante un plan en un proyecto temporal. La invocación usa `--ephemeral`, `--ignore-user-config` y sandbox de solo lectura, y no envía contenido del repositorio como material de la Skill. La prueba confirma este flujo en Windows; no acredita ejecución nativa en otros sistemas.

La CLI utilizada fue `codex-cli 0.174.0-alpha.17`. Para ejecutar ambas comprobaciones, activar también `SKILL_CREATOR_CODEX_MODEL=1` antes del comando siguiente. Este modo utiliza el acceso al modelo de la CLI y no se activa en CI general.

La prueba opcional `tests/test_codex_discovery.py` aprobó en Windows: una prueba en 0.612 segundos. Crea e instala la Skill mediante un plan en un proyecto temporal y consulta `skills/list` del app-server.

```powershell
$env:SKILL_CREATOR_CODEX_INTEGRATION = '1'
.venv/Scripts/python -m unittest discover -s tests -p test_codex_discovery.py -v
Remove-Item Env:SKILL_CREATOR_CODEX_INTEGRATION
```

## Claude Code

El 9 de diciembre se añadió `tests/test_claude_discovery.py` y se ejecutó contra Claude Code: una prueba aprobada en 12.330 segundos. La comprobación automatizada confirma el registro de la Skill y de su comando aun cuando el resultado final indica falta de autenticación. `auth status` volvió a devolver `loggedIn: false`; no se acredita ejecución con modelo.

```powershell
$env:SKILL_CREATOR_CLAUDE_INTEGRATION = '1'
$env:SKILL_CREATOR_CLAUDE_EXE = Join-Path (Get-Location) '.native-tools/claude/claude.exe'
.venv/Scripts/python -m unittest discover -s tests -p test_claude_discovery.py -v
Remove-Item Env:SKILL_CREATOR_CLAUDE_INTEGRATION
Remove-Item Env:SKILL_CREATOR_CLAUDE_EXE
```

La prueba invoca la CLI en modo no interactivo. Si ya hay acceso, esa invocación puede utilizar el modelo. Para exigir además una ejecución correcta, activar `SKILL_CREATOR_CLAUDE_MODEL=1` junto con las dos variables anteriores. En ese modo, la falta de autenticación falla la prueba y una respuesta correcta debe coincidir exactamente con un marcador aleatorio incluido únicamente en el cuerpo de la Skill. El prompt contiene solo el nombre del comando. La prueba no persiste la sesión y deshabilita herramientas externas.

Se instaló una Skill de prueba llamada `portable-native-probe` mediante el producto en `.claude/skills` de un proyecto temporal. La invocación nativa con salida `stream-json` enumeró ese nombre en `skills` y `slash_commands`. La solicitud al modelo terminó con código 1 y `Not logged in`. La detección está confirmada, pero no la ejecución de sus instrucciones.

El acceso del usuario en la app o chat de Claude no inició sesión en esta CLI. Para desbloquear la prueba, ejecutar desde la raíz del proyecto:

```powershell
.\.native-tools\claude\claude.exe auth login
.\.native-tools\claude\claude.exe auth status
```

Completar el acceso en el navegador y comprobar `loggedIn: true`. No compartir claves ni códigos en el chat. Las cuatro pruebas manuales de la app de Claude registradas en `claude-upload/PRUEBAS.md` son evidencia separada.

El intento del usuario llegó al navegador, que mostró el requisito de contratar un plan compatible o usar acceso de API de pago. El usuario canceló la CLI. Por tanto, no se solicita repetir el acceso sin un cambio en las condiciones de la cuenta.

## OpenCode

La prueba opcional `tests/test_opencode_discovery.py` aprobó en Windows: una prueba en 6.483 segundos. Instala una Skill en un proyecto temporal, inicia un servidor en localhost con contraseña efímera, espera el registro nativo y carga `SKILL.md` mediante la API. Comprueba ruta, nombre y marcador del cuerpo, y termina el servidor al finalizar. No utiliza un modelo.

```powershell
$env:SKILL_CREATOR_OPENCODE_INTEGRATION = '1'
$env:SKILL_CREATOR_OPENCODE_EXE = Join-Path (Get-Location) '.native-tools/opencode/opencode.exe'
.venv/Scripts/python -m unittest discover -s tests -p test_opencode_discovery.py -v
Remove-Item Env:SKILL_CREATOR_OPENCODE_INTEGRATION
Remove-Item Env:SKILL_CREATOR_OPENCODE_EXE
```

El listado de autenticaciones devolvió una lista vacía, pero la CLI permitió utilizar un modelo listado como gratuito. El 9 de diciembre se ejecutó una Skill mínima construida desde cero, sin contenido del repositorio ni archivos del usuario. Los eventos JSON confirmaron una llamada completada a la herramienta `skill` con el identificador esperado, seguida de una respuesta de texto idéntica al marcador aleatorio del cuerpo. El proceso terminó con código 0 y los eventos indicaron coste 0. Esto acredita este flujo sintético en Windows, no todas las funciones de OpenCode ni otros sistemas.

La prueba reproducible requiere activar también las variables siguientes antes de ejecutar `test_opencode_discovery.py` con las variables de integración anteriores:

```powershell
$env:SKILL_CREATOR_OPENCODE_MODEL = '1'
$env:SKILL_CREATOR_OPENCODE_MODEL_ID = 'opencode/deepseek-v4.1-flash-free'
```

El modelo se selecciona explícitamente y debe seguir disponible; la prueba puede utilizar un proveedor remoto. No se activa en la CI general. Una primera propuesta de prueba fue rechazada por revisión automática al reutilizar una especificación del repositorio; se sustituyó por la Skill exclusivamente sintética antes de realizar cualquier envío.

La ejecución automatizada definitiva aprobó las dos pruebas de OpenCode en 12.755 segundos. Se corrigió el análisis de eventos para comparar únicamente la respuesta posterior a la carga de la Skill, excluyendo el texto introductorio del agente. La prueba verifica tanto la llamada nativa completada como la respuesta exacta del marcador.

## Cursor

No se encontró una instalación local. La descarga oficial de Windows devolvió HTTP 403; el intento desde el navegador encontró un error de resolución de `api2.cursor.sh`. Se necesita una instalación disponible de Cursor para continuar. No se sustituyó por Grok Build.

## CI del núcleo

La ejecución [48392258631](https://github.com/angelpeca31/LF/actions/runs/48392258631) aprobó las nueve combinaciones para `5a9d4e2c367357a0096b0ff286fba8f5515bf538`. Cada combinación ejecutó 74 pruebas: 67 aprobadas y 7 omitidas en modo fuente; 69 aprobadas y 5 omitidas en modo instalado. Incluye la nueva prueba de Codex desactivada por defecto. Los resultados anteriores se conservan como historial.

La ejecución [48388828224](https://github.com/angelpeca31/LF/actions/runs/48388828224) aprobó las nueve combinaciones para el commit `b7ddca9194e9171de0044191f13afc7ebb7223dd`, incluyendo las pruebas opcionales de Claude y OpenCode desactivadas. Cada combinación ejecutó 73 pruebas en modo fuente (67 aprobadas, 6 omitidas) y paquete instalado (69 aprobadas, 4 omitidas). Esa ejecución precede a la ampliación de Codex con modelo.

El 9 de diciembre se reparó el entorno virtual tras el cambio de ruta del runtime de Codex. El entorno utiliza ahora Python 3.12.16 y conserva PyYAML 6.0.3. La batería completa en modo fuente terminó en 48.664 segundos: 72 pruebas, 67 aprobadas y 5 omitidas. Las omisiones son las tres integraciones nativas opcionales y las dos comprobaciones exclusivas del paquete instalado. Estas últimas se ejecutaron además por separado: ambas aprobaron en 0.683 segundos. La prueba nativa de Claude se ejecutó por separado con el resultado indicado arriba. `pip check` y `git diff --check` aprobaron. Los conteos siguientes corresponden a la batería anterior a la nueva prueba opcional de Claude Code.

La batería local anterior terminó sin fallos: 71 pruebas en modo fuente (67 aprobadas y 4 omitidas) y 71 en modo paquete instalado (69 aprobadas y 2 omitidas). Las omisiones corresponden a las integraciones nativas opcionales y, en modo fuente, a las dos comprobaciones exclusivas del paquete instalado. `pip check` no encontró dependencias rotas y `git diff --check` no encontró errores de espacios. La ampliación de pruebas requiere una nueva ejecución de CI; los resultados históricos siguientes no la sustituyen.

La ejecución [47149600751](https://github.com/angelpeca31/LF/actions/runs/47149600751) aprobó las nueve combinaciones de Windows, Ubuntu y macOS 15 Intel con Python 3.12–3.14, en modo fuente y paquete instalado, para el commit `8352cba70b6e328134327a6ef0c1ac31fa4ce53f`. Esa ejecución precede a la nueva prueba opcional de OpenCode y no acredita pruebas nativas con modelo.

## Criterio de cierre

Las pruebas nativas completas siguen abiertas hasta confirmar la carga y ejecución de instrucciones en los cuatro agentes. Las pruebas omitidas por variables de entorno no cuentan como aprobadas.

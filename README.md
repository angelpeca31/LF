# Skill Creator Portable

Entrega ejecutable de la Fase 2, versión 0.3.2. Incluye creación desde JSON, importación de directorios y paquetes `.skill` o `.zip`, validación, evaluación declarativa, exportación ZIP reproducible, inicialización de espacios de trabajo, listado, instalación mediante planes y refinamiento revisable.

La importación de paquetes comprueba sus rutas y contenidos antes de publicar una Skill validada. La importación, exportación, instalación y el refinamiento conservan las carpetas vacías. Los planes nuevos incluyen la lista de directorios del origen para detectar cambios en esa estructura. Los planes anteriores siguen siendo compatibles.

En macOS, las rutas del sistema `/var`, `/tmp` y `/etc` se normalizan a sus destinos estándar en `/private` cuando coinciden con esos enlaces del sistema. Los enlaces dentro de las Skills y los destinos continúan pasando por la validación de rutas.

## Instalación

Requiere Python 3.12 o posterior. Desde esta carpeta, instala el paquete y PyYAML 6.0.3.

```powershell
python -m venv .venv
.venv/Scripts/python -m pip install .
.venv/Scripts/skill-creator --help
```

En macOS y Linux, los ejecutables del entorno están en `.venv/bin/`. También puedes ejecutar `python -m skill_creator` desde esta carpeta con PyYAML instalado.

## Flujo de ejemplo

Los comandos siguientes se ejecutan desde la raíz del proyecto, con el entorno virtual activo. Cada comando de creación requiere un destino nuevo.

```powershell
skill-creator init demo
skill-creator create code-review --spec examples/code-review.spec.json --out demo/skills
skill-creator validate demo/skills/code-review --json
skill-creator evaluate demo/skills/code-review --cases examples/code-review.cases.json --json
skill-creator export demo/skills/code-review --format zip --out demo/code-review.zip
skill-creator import demo/skills/code-review --out demo/imported
```

`--json` funciona antes o después del subcomando. Cada operación emite un objeto con `schema_version`, `command`, `status`, `result` e `issues`. Los códigos de salida son 0 para éxito, 1 para errores de archivos o conflictos de destino, 2 para entradas inválidas, 3 para validación fallida, 4 para aserciones fallidas y 5 para evaluaciones incompletas.

La importación copia archivos regulares y conserva sus bytes. Rechaza enlaces, junctions y rutas incompatibles con el contrato portable. Los scripts se tratan como recursos. El ZIP usa entradas ordenadas y metadatos fijos, con almacenamiento sin compresión para obtener bytes reproducibles. La publicación de directorios y ZIP prepara el contenido antes de crear el destino y rechaza destinos existentes.

## Instalación de una Skill mediante un plan

Para usar una Skill descargada, importa primero el paquete en una carpeta local nueva. A continuación puedes validarla y generar su plan de instalación.

```powershell
.venv/Scripts/python -m skill_creator import "$env:USERPROFILE/Downloads/code-review.skill" --out imported-skills
.venv/Scripts/python -m skill_creator validate imported-skills/code-review --json
.venv/Scripts/python -m skill_creator install imported-skills/code-review --agent codex --scope user --out install-code-review.json
```

La importación admite un único directorio raíz con `SKILL.md`, o un `SKILL.md` directamente en la raíz del ZIP. En el segundo caso, el nombre se toma de su frontmatter. Admite ZIP almacenado y Deflate, hasta 10000 entradas y 256 MiB de contenido descomprimido. Rechaza paquetes cifrados, rutas inseguras, enlaces, archivos especiales y colisiones de nombres. Los recursos importados se conservan como datos.

Genera el plan en un archivo nuevo fuera de la Skill. Revisa el destino, los conflictos y la huella del contenido antes de aplicarlo.

```powershell
skill-creator install demo/skills/code-review --agent codex --scope project --project-root demo --out demo/install-plan.json
Get-Content demo/install-plan.json
skill-creator install demo/skills/code-review --agent codex --scope project --project-root demo --apply-plan demo/install-plan.json
skill-creator list --agent codex --scope project --project-root demo
```

Los agentes admitidos son `codex`, `claude`, `cursor` y `opencode`. El alcance `user` resuelve el directorio personal del sistema. El plan vincula el agente, el alcance, el destino y la huella del origen. Si el destino ya tiene el mismo contenido, la aplicación devuelve éxito sin reescribirlo. Un destino diferente produce conflicto. Un origen modificado requiere generar otro plan.

## Refinamiento revisable

El refinamiento determinista v0.2 propone finales de línea LF y un salto final para archivos Markdown UTF-8. El comando muestra un diff y su huella de origen. `--out` guarda el documento JSON que recibe `--apply-plan`.

```powershell
skill-creator refine demo/skills/code-review --out demo/refine-plan.json
Get-Content demo/refine-plan.json
skill-creator refine demo/skills/code-review --apply-plan demo/refine-plan.json
```

La aplicación verifica los hunks exactos y valida la Skill preparada antes de publicar el resultado. Ante un fallo de publicación restaura el árbol original. Si la restauración también falla, el error indica la carpeta que conserva la copia original. Los bloqueos coordinan operaciones simultáneas del producto sobre el mismo destino. Tras una terminación abrupta del proceso, puede ser necesario recuperar la copia temporal y retirar el archivo de bloqueo después de comprobar que ningún proceso usa ese destino.

## Proveedores opcionales

La API Python admite un proveedor inyectado mediante `request_provider` y permite pasarlo a `evaluation.evaluate` junto con una función `consent`. Esta función recibe el identificador del proveedor, la operación y una copia del contenido exacto solicitado. Debe devolver el booleano `True` para esa solicitud. Las evaluaciones entregan los archivos codificados en base64.

La interfaz cubre borradores de especificaciones, revisión, propuestas y evaluación semántica. `SimulatedProvider` usa respuestas configuradas para pruebas. Sus resultados se identifican como `simulated`. Las respuestas se validan antes de incorporarlas y las propuestas se devuelven para revisión. Un fallo o timeout se convierte en un código estable que omite el texto de la excepción. La CLI funciona con el proveedor ausente y devuelve `blocked` para los casos semánticos.

## Pruebas

```powershell
python -m unittest discover -s tests -v
```

Las pruebas usan la CLI en procesos separados y carpetas temporales. Cubren el flujo de extremo a extremo, entradas malformadas, traversal, scripts importados, enlaces, conflictos, planes obsoletos, instalaciones simultáneas, restauración del refinamiento y consentimiento y fallos de proveedores. La matriz de CI configura Python 3.12–3.14 en Windows, macOS y Linux.

Después de instalar la versión actual del proyecto, activa el modo de prueba del paquete instalado.

```powershell
$env:SKILL_CREATOR_TEST_INSTALLED = '1'
.venv/Scripts/python -m unittest discover -s tests -v
Remove-Item Env:SKILL_CREATOR_TEST_INSTALLED
```

En este modo, cada proceso de la CLI se inicia desde una carpeta temporal con Python aislado (`-I`) y salida UTF-8. Las comprobaciones verifican el origen del módulo, la versión de los metadatos instalados y la carga del punto de entrada registrado. La CI ejecuta la batería habitual y esta modalidad en cada combinación de sistema y versión de Python.

La prueba opcional de descubrimiento nativo requiere Codex CLI instalado y acceso a su base de estado local. Se activa con `SKILL_CREATOR_CODEX_INTEGRATION=1`. Instala una Skill en un proyecto temporal y comprueba que `skills/list` del app-server la devuelve habilitada. OpenCode dispone de una prueba opcional de descubrimiento y carga del cuerpo con `SKILL_CREATOR_OPENCODE_INTEGRATION=1` y la ruta del ejecutable en `SKILL_CREATOR_OPENCODE_EXE`. Consulta los comandos, resultados y bloqueos de los cuatro agentes en [el informe nativo de v0.3.2](skill-creator-v04/docs/testing/native-results-v0.3.2.md).

## Estado de desarrollo

Codex dispone además de una prueba de ejecución de instrucciones con `SKILL_CREATOR_CODEX_MODEL=1` junto con la variable de integración anterior. Instala una Skill sintética en un proyecto temporal y comprueba su respuesta exacta mediante la CLI en modo de solo lectura. Codex y OpenCode aprobaron este flujo con modelo en Windows; Claude Code y Cursor conservan los bloqueos documentados.

La comprobación opcional de Claude Code se activa con `SKILL_CREATOR_CLAUDE_INTEGRATION=1` y la ruta de la CLI en `SKILL_CREATOR_CLAUDE_EXE`. El modo `SKILL_CREATOR_CLAUDE_MODEL=1` exige autenticación y verifica que el modelo responda con el marcador del cuerpo de la Skill. Puede consumir uso del modelo; consulta los comandos y resultados en el informe nativo anterior.

La referencia de diseño está en [la especificación v0.4](skill-creator-v04/README.md). Esta entrega incorpora los cuatro primeros incrementos del plan. La integración con proveedores remotos queda para una decisión posterior.

El listado inspecciona las raíces estándar seleccionadas y sus Skills inmediatas. La matriz del núcleo aprobó Windows, Linux y macOS 15 Intel con Python 3.12–3.14. Las pruebas nativas completas de los agentes conservan sus comprobaciones pendientes. La licencia MIT sigue propuesta en la especificación.

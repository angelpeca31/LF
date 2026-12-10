# Resultados de pruebas v0.2.1

Fecha de ejecución, 2 de diciembre de 2026. Entorno Windows 11, compilación 26300, CPython 3.12.14 y PyYAML 6.0.3.

La batería estándar descubrió 42 pruebas, aprobó 41 y omitió la integración opcional de Codex. Esa integración se ejecutó por separado y aprobó. El resultado agregado es de 42 pruebas aprobadas en este entorno, con cero fallos pendientes en las pruebas ejecutadas.

## Correcciones verificadas

- Los diffs trataban los separadores Unicode U+2028, U+2029 y otros caracteres de control como límites de línea. Ahora el formato de diff separa únicamente por LF y conserva los demás caracteres como contenido. Una prueba recorre 104 pares de textos, incluidos cambios en varios hunks y casos generados con semilla fija.
- La limpieza del respaldo del refinamiento fallaba en Windows ante archivos de solo lectura. Ahora habilita escritura únicamente en las entradas temporales que necesitan eliminarse. Se comprobó que el archivo publicado conserva su permiso de solo lectura.

Ambas correcciones están incluidas en la versión 0.2.1 instalada en `.venv`.

## Aceptación

| Caso | Resultado local | Evidencia |
| --- | --- | --- |
| AC-01 | Aprobado | Flujo local con sockets bloqueados y claves API vacías |
| AC-02 | Aprobado | Campos obligatorios y nombres o descripciones inválidos |
| AC-03 | Aprobado | YAML con etiquetas, alias y claves duplicadas |
| AC-04 | Aprobado | Traversal y rutas incompatibles con el contrato |
| AC-05 | Aprobado | Importación de un script con marcador de ejecución que permanece ausente |
| AC-06 | Aprobado | Suite declarativa por CLI con evidencia |
| AC-07 | Aprobado | Caso semántico sin proveedor, estado blocked y salida 5 |
| AC-08 | Aprobado | Respuesta inválida del proveedor seguida de validación y exportación correctas |
| AC-09 | Aprobado | Propuesta de refinamiento y propuesta del proveedor conservan el árbol |
| AC-10 | Aprobado | Conflictos con destino archivo y destino directorio preservan el contenido |
| AC-11 | Aprobado | ZIP con rutas relativas y bytes originales, seguido de importación |
| AC-12 | Parcial | Windows y Python 3.12.14 aprobados. CI con los tres sistemas y Python 3.12–3.14 configurada, pendiente de ejecución |
| AC-13 | Aprobado en entorno aislado | Instalación en las ocho combinaciones de agente y alcance con directorios temporales |
| AC-14 | Aprobado con proveedor simulado | Ausencia de consentimiento impide llamadas. La solicitud autorizada coincide con la entregada al proveedor |
| AC-15 | Aprobado | JSON duplicado, operadores inválidos y suite rechazada antes de ejecutar casos |
| AC-16 | Aprobado | Origen modificado, destino desaparecido y enlace creado tras planificar |
| AC-17 | Aprobado | Dos procesos de instalación sobre el mismo destino, sin mezcla de contenido |
| AC-18 | Aprobado | Dos exportaciones del mismo árbol producen los mismos bytes |
| AC-19 | Aprobado | Un objeto JSON y código 5 para casos bloqueados u omitidos |
| AC-20 | Aprobado | Fallo inyectado al publicar restaura el árbol. Si también falla la restauración, conserva el respaldo y comunica su ruta |
| AC-21 | Parcial | Codex descubre y habilita la Skill. Carga de instrucciones mediante una ejecución del modelo y pruebas nativas de los otros tres agentes pendientes |

## Integración nativa de Codex

Se utilizó Codex CLI `0.171.0-alpha.13.2` en Windows. La prueba creó una Skill, la instaló mediante un plan en `.agents/skills` dentro de un proyecto temporal, inició el app-server local y consultó `skills/list`. La respuesta coincidió con nombre, descripción, ruta de `SKILL.md` y estado habilitado. La prueba terminó el servidor y eliminó el proyecto temporal.

El primer intento dentro del sandbox no pudo abrir la base SQLite de Codex. El reintento autorizado con acceso a esa base aprobó. La prueba realiza descubrimiento local mediante el protocolo del app-server.

## Paquete instalado

Se construyó `skill_creator_portable-0.2.1-py3-none-any.whl` y se actualizó `.venv`. Desde un directorio distinto a la raíz del repositorio se comprobó que Python importaba el paquete instalado en `site-packages`, que las dos regresiones estaban corregidas y que el ejecutable mostraba los comandos `install` y `refine`. `pip check` terminó sin dependencias rotas.

## Ejecución reproducible

Desde la raíz del proyecto, con las dependencias instaladas.

```powershell
.venv/Scripts/python -m unittest discover -s tests -v
.venv/Scripts/python -m pip check
```

Para el descubrimiento nativo, con Codex CLI instalado y acceso a su base de estado.

```powershell
$env:SKILL_CREATOR_CODEX_INTEGRATION = '1'
.venv/Scripts/python -m unittest discover -s tests -p test_codex_discovery.py -v
Remove-Item Env:SKILL_CREATOR_CODEX_INTEGRATION
```

## Comprobaciones pendientes

Este equipo dispone de Windows y Codex CLI. Claude Code, Cursor y OpenCode no se encontraron como comandos disponibles. WSL no está instalado y el repositorio carece de remoto Git configurado para despachar la matriz de CI. Por tanto, quedan por ejecutar las pruebas en macOS, Linux, Python 3.13 y 3.14, así como el descubrimiento y la carga nativos en los agentes pendientes. Los adaptadores de esos agentes cuentan con pruebas locales de rutas e instalación.

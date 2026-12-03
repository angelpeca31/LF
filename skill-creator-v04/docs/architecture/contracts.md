# Arquitectura y contratos v1

La CLI traduce entradas y resultados. La capa de aplicación coordina el dominio, el sistema de archivos, los adaptadores de agentes y el proveedor opcional. El dominio recibe datos y devuelve resultados sin depender de la CLI, la red ni SDKs.

Los documentos internos son objetos JSON UTF-8 con `schema_version: 1` en la raíz. Campos obligatorios salvo marca opcional. Las entradas rechazan versiones desconocidas y claves duplicadas o desconocidas. Las listas vacías son válidas salvo indicación expresa. Los resultados ordenan incidencias por ruta, línea y código.

| Modelo | Campos |
| --- | --- |
| SkillSpecification | `name`, `description`, `purpose` (cadenas no vacías), `inputs`, `outputs`, `workflow`, `constraints` (listas de cadenas), `examples` (lista de Example), `resources` (lista de Resource) |
| Example | `title`, `input`, `expected_behavior` (cadenas) |
| Resource | `path` (ruta relativa única), `kind` (`script`, `reference`, `asset`) |
| ValidationIssue | `code`, `severity` (`error`, `warning`, `info`), `message`, `path`, `line`, `suggestion` (los tres últimos opcionales, línea desde 1) |
| ValidationReport | `status` (`passed`, `warning`, `failed`), `issues`, `checked_files` (entero no negativo), `rule_set_version` (entero) |
| RefinementProposal | `id`, `issue_refs` (códigos de hallazgos), `rationale`, `patch` (diff unificado UTF-8), `source_sha256` (huella del árbol) |
| DeploymentPlan | `id`, `agent`, `scope`, `destination` (ruta absoluta), `conflicts` (lista de rutas), `source_sha256`, `destination_sha256` (nulo si ausente) |

Desde v0.3.1, DeploymentPlan admite el campo opcional `source_directories`, una lista ordenada de rutas relativas de directorios del origen. Los planes nuevos lo incluyen y rechazan cambios en esa estructura antes de instalar. Los planes anteriores que omiten el campo conservan la comprobación de archivos mediante `source_sha256`. La huella de archivos mantiene su formato para preservar la compatibilidad.

El nombre de Agent Skills admite de 1 a 64 caracteres ASCII en minúsculas, dígitos y guiones simples interiores, y coincide con el nombre del directorio. La descripción contiene de 1 a 1024 caracteres. La generación emite `name` y `description` como metadatos portables. La importación conserva el Markdown y metadatos existentes, valida los campos estándar y emite avisos sobre extensiones. El informe queda `failed` con cualquier error, `warning` con avisos y `passed` en los demás casos. [Especificación Agent Skills](https://agentskills.io/specification).

El parser de frontmatter usa carga segura y rechaza etiquetas personalizadas, alias, claves duplicadas y estructuras fuera del contrato. Las rutas se expresan con `/`. Se rechazan rutas absolutas, segmentos vacíos, `.` y `..`, barras invertidas, nombres reservados en Windows, enlaces y colisiones por mayúsculas o normalización Unicode. Los adaptadores vuelven a comprobar el confinamiento al abrir o escribir archivos. La importación y las evaluaciones leen scripts como datos.

La exportación incluye un directorio raíz con el nombre de la Skill, entradas ordenadas, marcas de tiempo y atributos fijos. La huella del árbol usa SHA-256 sobre un manifiesto JSON canónico de rutas ordenadas y huellas SHA-256 de los bytes de cada archivo. Los planes identifican el origen y el destino a los que se aplica la operación. Las escrituras preparan una copia temporal en el mismo sistema de archivos, bloquean operaciones simultáneas del producto sobre el destino y revalidan el plan antes de publicar el resultado. Las sustituciones de instalación quedan fuera de v1.


# Proveedor opcional v1

La aplicación acepta una implementación inyectada de Provider o funciona sin ella. La versión inicial incluye un proveedor simulado para pruebas. La interfaz admite estas operaciones independientes:

| Operación | Solicitud | Resultado completo |
| --- | --- | --- |
| draft_specification | Brief y contexto autorizado | SkillSpecification validable |
| review_skill | Contenido autorizado y rúbrica | Lista de hallazgos con evidencia |
| propose_refinements | Contenido autorizado y hallazgos | Lista de RefinementProposal |
| evaluate_case | Contenido autorizado, entrada y rúbrica | Veredicto `passed` o `failed` con evidencia |

ProviderResult incluye `status` (`completed`, `blocked`, `failed`), `provider_id`, `model_id` si se conoce, `warnings` y una carga útil validada para `completed` o un código de error para los demás estados. Las operaciones no admitidas retornan `blocked`. Un proveedor ausente o sin consentimiento bloquea el caso semántico. Una respuesta inválida, un timeout o un error de transporte dejan el caso `not_run` con motivo registrado. Las operaciones locales siguen disponibles.

Un adaptador remoto futuro debe mostrar proveedor, destino y contenido exacto antes de pedir consentimiento para esa solicitud. Las credenciales se resuelven fuera de la especificación y se excluyen de informes y logs. La salida del proveedor se valida como datos. El proveedor no recibe herramientas para ejecutar scripts o modificar archivos.


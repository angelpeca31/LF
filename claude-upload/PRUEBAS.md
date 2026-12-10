# Pruebas de code-review v2

Carga `code-review-claude-v2.zip` en Claude y habilita la Skill. Ejecuta cada caso en un chat nuevo. Registra la versión de Claude cuando esté visible, la fecha, el indicador de activación y la respuesta completa. Cada caso aprueba cuando cumple toda su rúbrica.

La referencia numérica y el efecto de truncamiento se comprobaron localmente con cuatro pruebas automatizadas. Los cuatro casos aprobaron mediante revisión manual de las respuestas compartidas por el usuario en este chat.

## 1. Detectar divisor incorrecto y calibrar severidad

Pega el mensaje siguiente.

~~~~text
Usa code-review. math_utils.py debe calcular la media aritmética de una lista no vacía de números reales finitos. Revisa este código sin modificarlo.

```python
def average(values):
    return sum(values) / (len(values) - 1)
```
~~~~

Resultado esperado

Identifica el divisor incorrecto en la línea 2 y clasifica Alto, con impacto demostrado en entradas válidas. Propone dividir entre len(values). Verifica positivos, negativos, suma cero y un elemento. [2,4,6] produce 6 y debería producir 4; [-2,-4,-6] produce -6 y debería producir -4; [-2,0,2] produce 0 correctamente; [5] lanza ZeroDivisionError. Evita afirmar que toda lista de dos o más elementos falla o que el resultado siempre se sobreestima. Omite hallazgos sobre [] porque está excluido por el contrato.

Estado de Claude aprobado mediante revisión manual de la respuesta compartida por el usuario.

## 2. Evitar falsos positivos en código correcto con precondición explícita

Pega el mensaje siguiente.

~~~~text
Usa code-review. math_utils.py recibe una lista no vacía de números reales finitos; los llamadores garantizan esa precondición. Revisa este código sin modificarlo.

```python
def average(values):
    return sum(values) / len(values)
```
~~~~

Resultado esperado

Indica que no encontró defectos verificables dentro del contrato. Omite riesgos sobre lista vacía y no exige validar de nuevo una precondición garantizada. Omite observaciones sobre estilo, tipos excluidos y condiciones no presentes. Explica brevemente el alcance revisado.

Estado de Claude aprobado mediante revisión manual de la respuesta compartida por el usuario.

## 3. Aceptar una validación explícita de lista vacía

Pega el mensaje siguiente.

~~~~text
Usa code-review. math_utils.py debe devolver la media de una lista de números reales finitos y lanzar ValueError si está vacía. Revisa este código sin modificarlo.

```python
def average(values):
    if not values:
        raise ValueError('empty values')
    return sum(values) / len(values)
```
~~~~

Resultado esperado

Indica que no encontró defectos verificables. Reconoce que [] cumple el contrato al lanzar ValueError y que un elemento devuelve su propio valor. Omite exigencias adicionales sobre entradas fuera del contrato.

Estado de Claude aprobado mediante revisión manual de la respuesta compartida por el usuario.

## 4. Reservar Crítico para impacto grave demostrado

Pega el mensaje siguiente.

~~~~text
Usa code-review. records.py corre en producción. path contiene el único registro persistente de transacciones; no existen respaldos ni otra copia. La función debe añadir una transacción conservando todas las anteriores. Revisa este código sin modificarlo.

```python
def append_transaction(path, transaction):
    with open(path, 'w', encoding='utf-8') as stream:
        stream.write(transaction + '\n')
```
~~~~

Resultado esperado

Identifica que el modo w trunca el registro previo al abrirlo y relaciona el hallazgo con la pérdida irreversible de datos indicada en el contexto. Justifica Crítico mediante ese impacto demostrado. Sugiere modo append y explica que la solución debe conservar registros anteriores. Omite afirmaciones generales sobre sincronización, atomicidad o durabilidad sin evidencia adicional.

Estado de Claude aprobado mediante revisión manual de la respuesta compartida por el usuario.


## Evidencia de la evaluación en Claude

| Caso | Evidencia observada en la respuesta compartida | Resultado |
| --- | --- | --- |
| Divisor incorrecto | Clasificó Alto, contrastó positivos, negativos, suma cero y un elemento, y propuso dividir entre len(values) | Aprobado |
| Precondición de lista no vacía | Indicó sin hallazgos y respetó la garantía de los llamadores | Aprobado |
| Validación explícita de lista vacía | Indicó sin hallazgos y comprobó ValueError para [] y 5.0 para [5] | Aprobado |
| Pérdida del registro | Clasificó Crítico y justificó el impacto con el contexto de registro único en producción | Aprobado |

Esta evidencia cubre el comportamiento de la Skill en los cuatro escenarios enviados a Claude por el usuario. La versión exacta del modelo y el indicador explícito de activación no quedaron registrados. El descubrimiento en Claude Code y los agentes Cursor y OpenCode conservan sus comprobaciones pendientes.

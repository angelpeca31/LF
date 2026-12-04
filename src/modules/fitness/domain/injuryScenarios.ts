import type { AssessmentDraft } from "./workspace";
export const injuryOptions = {
  regions: [
    "Cuello",
    "Hombro",
    "Brazo / codo",
    "Muñeca / mano",
    "Espalda",
    "Cadera",
    "Rodilla",
    "Tobillo / pie",
    "Otra zona",
  ],
  side: ["Izquierda", "Derecha", "Ambos lados", "No aplica / no sé"],
  reportedType: [
    "Sin diagnóstico / no sé",
    "Muscular",
    "Tendón",
    "Ligamento / esguince",
    "Articulación",
    "Hueso / fractura",
    "Espalda / columna",
    "Nervio",
    "Otra / varias",
  ],
  course: [
    "Inicio reciente tras golpe o esfuerzo",
    "Aparición gradual",
    "Recurrente",
    "Antecedente resuelto",
    "No sé",
  ],
  painWhen: [
    "Sin dolor actual",
    "Solo con ciertos movimientos",
    "En reposo",
    "En reposo y movimiento",
    "No sé",
  ],
  function: [
    "Uso habitual sin limitación",
    "Limitación en algunos movimientos",
    "No puedo apoyar o usar la zona",
    "No sé",
  ],
  signs: [
    "Hinchazón",
    "Sensación de inestabilidad",
    "Bloqueo articular",
    "Hormigueo / adormecimiento",
    "Pérdida nueva o progresiva de fuerza",
    "Deformidad tras una lesión",
    "Extremidad fría o azulada tras una lesión",
    "Cambio nuevo de control de orina o evacuación / adormecimiento genital",
  ],
  surgeryStage: [
    "No corresponde",
    "Pendiente de cirugía",
    "Recuperación tras cirugía",
    "Reincorporación indicada por el equipo tratante",
    "No sé",
  ],
  restrictions: [
    "Carga / levantar peso",
    "Impacto / correr o saltar",
    "Apoyo de peso corporal",
    "Recorrido de movimiento",
    "Empujar / tirar",
    "Rotaciones",
    "Ninguna declarada",
    "Aún no están claras",
  ],
};
export type InjuryContext = NonNullable<AssessmentDraft["injuryContext"]>;
export function blankInjury(): InjuryContext {
  return {
    regions: [],
    side: "",
    reportedType: "",
    course: "",
    painWhen: "",
    function: "",
    signs: [],
    surgeryStage: "",
    restrictions: [],
  };
}
export function needsInjuryFollowup(draft: AssessmentDraft) {
  return (
    ["P25", "P26", "P27", "P30"].some((id) =>
      ["Sí", "No sé"].includes(String(draft.answers[id])),
    ) || Boolean(draft.injuryContext)
  );
}
export function validInjuryContext(value: unknown): value is InjuryContext {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return Object.entries(injuryOptions).every(([key, options]) => {
    const item = record[key];
    return ["regions", "signs", "restrictions"].includes(key)
      ? Array.isArray(item) &&
          item.length <= options.length &&
          new Set(item).size === item.length &&
          item.every((v) => typeof v === "string" && options.includes(v))
      : typeof item === "string" && (item === "" || options.includes(item));
  });
}
export function injuryErrors(context: InjuryContext | undefined) {
  if (context === undefined) return [];
  if (!validInjuryContext(context))
    return ["Lesión: revisa las opciones registradas."];
  if (
    context.restrictions.includes("Ninguna declarada") &&
    context.restrictions.length > 1
  )
    return ["Lesión: no combines Ninguna declarada con otras restricciones."];
  return [];
}
const typeQuestions: Record<string, string[]> = {
  Muscular: [
    "¿Qué gestos o esfuerzos debes limitar durante la recuperación?",
    "¿Qué criterios de fuerza y tolerancia deben cumplirse antes de volver?",
  ],
  Tendón: [
    "¿Qué cargas y movimientos repetidos son compatibles con las indicaciones recibidas?",
    "¿Cómo debes vigilar la respuesta durante y después de la actividad?",
  ],
  "Ligamento / esguince": [
    "¿Está permitido apoyar, cambiar de dirección o realizar impacto?",
    "¿Hay indicaciones de estabilización o límites de movimiento?",
  ],
  Articulación: [
    "¿Qué recorridos están permitidos?",
    "¿El bloqueo, la hinchazón o la inestabilidad requieren reevaluación?",
  ],
  "Hueso / fractura": [
    "¿El equipo tratante ha permitido apoyo y carga en esta fase?",
    "¿Qué criterios deben cumplirse antes de retomar fuerza o impacto?",
  ],
  "Espalda / columna": [
    "¿Qué posiciones y movimientos están permitidos?",
    "¿Hay síntomas nuevos de sensibilidad, fuerza o control de esfínteres que debas comunicar?",
  ],
  Nervio: [
    "¿Hay pérdida de fuerza o sensibilidad nueva o progresiva?",
    "¿Qué movimientos y apoyos deben evitarse según la valoración?",
  ],
};
export function injurySignals(draft: AssessmentDraft) {
  const i = draft.injuryContext;
  const reasons: string[] = [];
  if (!i) return { urgent: false, prompt: false, reasons };
  const has = (sign: string) => i.signs.includes(sign);
  const urgent =
    has("Deformidad tras una lesión") ||
    has("Extremidad fría o azulada tras una lesión") ||
    has(
      "Cambio nuevo de control de orina o evacuación / adormecimiento genital",
    );
  if (urgent)
    reasons.push(
      "Lesión: hay una señal que requiere atención urgente. No inicies el entrenamiento automático y busca atención médica urgente; este formulario no determina la causa.",
    );
  const prompt =
    i.function === "No puedo apoyar o usar la zona" ||
    has("Pérdida nueva o progresiva de fuerza");
  if (prompt)
    reasons.push(
      "Lesión: la incapacidad de apoyar o usar la zona, o una pérdida nueva/progresiva de fuerza, requiere valoración médica prioritaria antes de entrenar.",
    );
  if (
    !urgent &&
    !prompt &&
    (i.painWhen === "En reposo" || i.painWhen === "En reposo y movimiento")
  )
    reasons.push(
      "Lesión: hay dolor en reposo declarado; solicita valoración y evita usar este generador como indicación de rehabilitación.",
    );
  return { urgent, prompt, reasons };
}
export function injuryScenarios(draft: AssessmentDraft) {
  const i = draft.injuryContext;
  const items: {
    title: string;
    detail: string;
    questions: string[];
    source: string;
  }[] = [];
  if (!needsInjuryFollowup(draft)) return items;
  if (
    draft.answers.P27 === "Sí" ||
    (i?.surgeryStage && i.surgeryStage !== "No corresponde")
  )
    items.push({
      title: "Recuperación o reincorporación tras cirugía",
      detail:
        "El procedimiento, la fase de recuperación y las indicaciones del equipo tratante determinan qué actividad está permitida. Una fecha o un alta declarada no valida un protocolo automático.",
      questions: [
        "¿Qué movimientos, apoyos o cargas están permitidos y cuáles restringidos?",
        "¿Qué criterios deben cumplirse antes de volver al entrenamiento?",
      ],
      source:
        "https://www.nhs.uk/tests-and-treatments/having-surgery/recovery/",
    });
  if (i?.reportedType && i.reportedType !== "Sin diagnóstico / no sé")
    items.push({
      title: `Tipo declarado: ${i.reportedType}`,
      detail:
        "Es una categoría que has indicado, no un diagnóstico inferido por LifeOS. Dolor o localización por sí solos no identifican una lesión.",
      questions: typeQuestions[i.reportedType] ?? [
        "¿La categoría y el estado actual están confirmados por un profesional?",
        "¿Qué restricciones son específicas para tu caso?",
      ],
      source: "https://www.nhs.uk/conditions/sprains-and-strains/",
    });
  if (i?.regions.length)
    items.push({
      title: `Zona a revisar: ${i.regions.join(", ")}`,
      detail:
        "Se conserva la zona y el lado para revisar compatibilidad. No se asigna una rutina terapéutica ni se presupone que entrenar otra zona sea adecuado.",
      questions: [
        "¿Qué movimientos provocan síntomas?",
        "¿Qué actividades y progresiones permite el profesional para esa zona?",
      ],
      source: i.regions.includes("Espalda")
        ? "https://www.nhs.uk/conditions/back-pain/"
        : "https://www.nhs.uk/conditions/sprains-and-strains/",
    });
  items.push({
    title:
      i?.course === "Antecedente resuelto"
        ? "Antecedente resuelto declarado"
        : "Lesión, dolor o restricción por aclarar",
    detail:
      i?.course === "Antecedente resuelto"
        ? "Revisa si la respuesta principal de lesión actual refleja tu situación. El contexto no cambia esa respuesta ni elimina otras alertas."
        : "Completa solo lo que conozcas. Se admite No sé; no es necesario elegir un diagnóstico para guardar la evaluación.",
    questions: [
      "¿La limitación es actual, recurrente o un antecedente sin molestias?",
      "¿Qué restricciones deben respetarse y cuándo deben revisarse?",
    ],
    source: "https://eparmedx.com/",
  });
  return items;
}

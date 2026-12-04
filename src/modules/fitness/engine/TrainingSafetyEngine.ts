import type { AssessmentDraft } from "../domain/workspace";
import { injurySignals } from "../domain/injuryScenarios";
export type SafetyStatus =
  "standard" | "conditioned" | "missing" | "professional" | "suspended";
export interface SafetyResult {
  status: SafetyStatus;
  allowed: boolean;
  reasons: string[];
  urgent: boolean;
  missingIds: string[];
  uncertainIds: string[];
  reportedIds: string[];
  nextAction: string;
}
export const healthLabels: Record<string, string> = {
  P25: "lesión actual o recurrente",
  P26: "dolor al moverte",
  P27: "cirugía reciente",
  P28: "condición médica relevante",
  P29: "medicación que afecta al ejercicio",
  P30: "restricciones profesionales",
  P31: "síntomas de alarma",
  P32: "condición especial",
};
export function evaluateSafety(draft: AssessmentDraft): SafetyResult {
  const a = draft.answers;
  const missingIds: string[] = [];
  const uncertainIds: string[] = [];
  const reportedIds: string[] = [];
  const reasons: string[] = [];
  const result = (
    status: SafetyStatus,
    nextAction: string,
    urgent = false,
  ): SafetyResult => ({
    status,
    allowed: status === "standard" || status === "conditioned",
    reasons,
    urgent,
    missingIds,
    uncertainIds,
    reportedIds,
    nextAction,
  });
  if (a.P31 === "Sí, ahora") {
    reportedIds.push("P31");
    reasons.push(
      "Generación suspendida por síntomas de alarma actuales. Si son graves o están ocurriendo ahora, busca atención urgente a través de los servicios de emergencia locales.",
    );
    return result(
      "suspended",
      "No iniciar una sesión automática. Prioriza la atención de los síntomas.",
      true,
    );
  }
  const injury = injurySignals(draft);
  reasons.push(...injury.reasons);
  if (injury.urgent) {
    reportedIds.push("contexto-lesion");
    return result(
      "suspended",
      "Busca atención médica urgente. Puedes conservar el borrador sin iniciar entrenamiento.",
      true,
    );
  }
  const profile = draft.injuryContext;
  if (
    profile &&
    (injury.prompt ||
      injury.reasons.length ||
      profile.signs.length ||
      [
        "Solo con ciertos movimientos",
        "En reposo",
        "En reposo y movimiento",
      ].includes(profile.painWhen) ||
      [
        "Limitación en algunos movimientos",
        "No puedo apoyar o usar la zona",
      ].includes(profile.function) ||
      [
        "Inicio reciente tras golpe o esfuerzo",
        "Aparición gradual",
        "Recurrente",
      ].includes(profile.course) ||
      ["Pendiente de cirugía", "Recuperación tras cirugía"].includes(
        profile.surgeryStage,
      ) ||
      profile.restrictions.some((value) => value !== "Ninguna declarada"))
  ) {
    reportedIds.push("contexto-lesion");
    if (!injury.reasons.length)
      reasons.push(
        "Lesión: el contexto contiene síntomas o restricciones actuales. Revisa su compatibilidad con las respuestas principales y las indicaciones profesionales.",
      );
  }
  if (
    typeof a.P01 !== "number" ||
    !Number.isInteger(a.P01) ||
    a.P01 < 1 ||
    a.P01 > 120
  ) {
    missingIds.push("P01");
    reasons.push("P01: completa una edad válida en años enteros.");
  } else if (a.P01 < 18) {
    reportedIds.push("P01");
    reasons.push(
      "La versión inicial es para adultos de 18 años o más; falta un protocolo específico para menores.",
    );
  }
  for (const [id, label] of Object.entries(healthLabels)) {
    const value = a[id];
    if (value === undefined || value === "") {
      missingIds.push(id);
      reasons.push(`${id}: falta responder sobre ${label}.`);
      continue;
    }
    if (value === "No sé" || value === "Prefiero no responder") {
      uncertainIds.push(id);
      reasons.push(
        `${id}: ${value === "No sé" ? "respondiste «No sé»" : "elegiste no responder"} sobre ${label}. La respuesta está guardada; no se interpreta como ausencia de restricciones.`,
      );
      continue;
    }
    if (value === "No" || (id === "P32" && value === "No aplica")) continue;
    if (
      id === "P25" &&
      value === "Antecedente resuelto, sin molestias actuales"
    ) {
      reasons.push(
        "P25: antecedente resuelto declarado, distinto de una lesión actual. Se comprueba por separado dolor y restricciones vigentes.",
      );
      continue;
    }
    if (value === "Sí" || (id === "P31" && value === "Sí, anteriormente")) {
      reportedIds.push(id);
      const timing = draft.healthContext?.timing[id];
      reasons.push(
        `${id}: ${label}${timing === "antecedente" ? " reportado como antecedente" : timing === "actual" ? " actual" : " reportado"}. Requiere valoración y un protocolo compatible antes de generar automáticamente.`,
      );
      continue;
    }
    missingIds.push(id);
    reasons.push(`${id}: selecciona una opción válida sobre ${label}.`);
  }
  const context = draft.healthContext;
  if (context?.professionalReview === "realizada" && reportedIds.length) {
    reasons.push(
      "La valoración declarada y sus indicaciones quedan registradas. Este motor aún no valida autorizaciones ni adapta protocolos clínicos; declararla no desbloquea la generación.",
    );
  }
  if (context?.changedSinceReview === "si") {
    reasons.push(
      "Hay cambios desde la valoración: revisa las respuestas e indicaciones antes de reutilizar un plan.",
    );
    if (!reportedIds.length) uncertainIds.push("cambios-desde-valoración");
  }
  if (reportedIds.length)
    return result(
      "professional",
      "Puedes completar y guardar la evaluación. Revisa las preguntas indicadas y conserva las indicaciones del profesional. El bloqueo corresponde al alcance del generador, no es un diagnóstico.",
    );
  if (missingIds.length || uncertainIds.length)
    return result(
      "missing",
      "Completa lo que falte o aclara la información si puedes. No cambies una respuesta solo para continuar. Puedes conservar el borrador sin generar un plan.",
    );
  reasons.push(
    "Sin alertas actuales declaradas en este cuestionario propio. No constituye autorización médica ni sustituye el proceso oficial PAR-Q+.",
  );
  return result(
    "standard",
    "Puedes preparar una propuesta local y revisarla antes de aprobarla.",
  );
}

import { questions, quickSteps } from "./questions";
export interface ObservationTarget {
  stage: number;
  anchor: string;
  advanced: boolean;
}
export function questionTarget(
  id: string,
  advanced: boolean,
): ObservationTarget | null {
  const question = questions.find((item) => item.id === id);
  if (!question) return null;
  if (!advanced && ["P33", "P34", "P35", "P36"].includes(id))
    return { stage: 5, anchor: "assessment-calendar", advanced: false };
  const quick = quickSteps.find((step) => step.ids.includes(id));
  return {
    stage: advanced ? question.stage : (quick?.stage ?? question.stage),
    anchor: `question-${id}`,
    advanced: advanced || !quick,
  };
}
export function observationTarget(
  message: string,
  advanced: boolean,
): ObservationTarget | null {
  if (message.startsWith("Lesión:"))
    return { stage: 4, anchor: "injury-context", advanced };
  const id = message.match(/\bP\d{2}\b/)?.[0];
  if (id) return questionTarget(id, advanced);
  const mode = message.match(/Nivel en (.+?):/)?.[1];
  if (mode)
    return { stage: 2, anchor: `level-${encodeURIComponent(mode)}`, advanced };
  if (message.startsWith("Fecha de valoración:"))
    return { stage: 4, anchor: "health-review-date", advanced };
  if (message.startsWith("Indicaciones de valoración:"))
    return { stage: 4, anchor: "health-review-instructions", advanced };
  const day = message.match(/Día (\d)/)?.[1];
  if (day || /calendario|día disponible|días inválidos/.test(message))
    return {
      stage: 5,
      anchor: day ? `availability-${day}` : "assessment-calendar",
      advanced,
    };
  if (/nivel.*(disciplina|actividad)/.test(message))
    return { stage: 2, anchor: "assessment-levels", advanced };
  if (/valoración|cambios.*salud|cambios desde/.test(message))
    return { stage: 4, anchor: "health-context", advanced };
  if (/síntomas de alarma actuales/.test(message))
    return questionTarget("P31", advanced);
  if (/adultos de 18/.test(message)) return questionTarget("P01", advanced);
  return null;
}

import type { Answer, AssessmentDraft } from "./workspace";
import { injuryErrors } from "./injuryScenarios";
export const goals = [
  "Ganar masa muscular",
  "Reducir grasa corporal",
  "Recomposición corporal",
  "Aumentar fuerza",
  "Mejorar resistencia cardiovascular",
  "Mejorar resistencia muscular",
  "Mejorar rendimiento deportivo",
  "Aumentar potencia",
  "Mejorar movilidad y flexibilidad",
  "Mantener la condición física",
  "Mejorar la salud general",
  "Preparar una competencia",
];
export const modalities = [
  "Gimnasio",
  "Running",
  "Ciclismo",
  "Natación",
  "Calistenia",
  "Entrenamiento funcional",
  "Básquetbol",
  "Fútbol",
  "Yoga",
  "Caminata",
  "Otros deportes",
  "Ninguna actividad",
];
export const equipment = [
  "Peso corporal",
  "Mancuernas",
  "Barras",
  "Discos",
  "Banco",
  "Rack",
  "Máquinas",
  "Poleas",
  "Bandas elásticas",
  "Barra de dominadas",
  "Pesas rusas",
  "Caminadora",
  "Bicicleta estática",
  "Remo",
  "Cuerda",
  "Balón medicinal",
  "Piscina",
  "Pista de atletismo",
];
export const stageNames = [
  "Perfil físico",
  "Objetivos",
  "Experiencia deportiva",
  "Condición actual",
  "Salud y restricciones",
  "Disponibilidad",
  "Equipamiento",
  "Preferencias",
  "Recuperación",
  "Seguimiento",
];
export interface Question {
  id: string;
  text: string;
  stage: number;
  type: "number" | "select" | "multi" | "text";
  options: string[];
  unit: string;
  required: boolean;
  level: 1 | 2;
  sensitivity: "general" | "personal" | "health";
  variable: string;
  min?: number;
  max?: number;
  defaultValue?: Answer;
  visibleWhen?: { id: string; not: string[] };
}
const texts = [
  [
    "¿Cuál es tu edad?",
    "¿Cuál es tu estatura?",
    "¿Cuál es tu peso actual?",
    "¿Conoces tu porcentaje de grasa corporal?",
    "¿Conoces tu masa muscular?",
    "¿Conoces tu frecuencia cardíaca en reposo?",
  ],
  [
    "¿Cuál es tu objetivo principal?",
    "¿Tienes un objetivo secundario?",
    "¿En cuánto tiempo deseas evaluar tus resultados?",
    "¿Qué meta específica deseas alcanzar?",
    "¿Qué prioridad tienen tus objetivos?",
  ],
  [
    "¿Desde hace cuánto tiempo entrenas regularmente?",
    "¿Has entrenado regularmente durante los últimos tres meses?",
    "¿Cuántos días entrenas actualmente por semana?",
    "¿Qué actividades deportivas realizas?",
    "¿Qué tan familiarizado estás con la técnica de los ejercicios?",
    "¿Has seguido anteriormente un plan estructurado?",
    "¿Registras tus cargas, tiempos o repeticiones?",
  ],
  [
    "¿Cómo consideras tu condición física actual?",
    "¿Cuánto tiempo puedes realizar actividad física continua cómodamente?",
    "¿Qué nivel de esfuerzo suelen tener tus entrenamientos?",
    "¿Conoces las cargas que utilizas actualmente?",
    "¿Conoces tus marcas deportivas actuales?",
    "¿Tienes dificultades para realizar algún movimiento?",
  ],
  [
    "¿Tienes alguna lesión actual o recurrente?",
    "¿Experimentas dolor al realizar algún movimiento?",
    "¿Has tenido alguna cirugía reciente?",
    "¿Tienes alguna condición médica que pueda afectar tu entrenamiento?",
    "¿Tomas medicamentos que puedan afectar tu respuesta al ejercicio?",
    "¿Un profesional de salud te ha indicado restricciones físicas?",
    "¿Presentas dolor en el pecho, desmayos o dificultad respiratoria inusual?",
    "¿Existe alguna condición especial que debamos considerar, como embarazo o posparto?",
  ],
  [
    "¿Cuántos días puedes entrenar?",
    "¿Qué días tienes disponibles?",
    "¿Cuánto tiempo tienes disponible cada día?",
    "¿En qué horario prefieres entrenar?",
    "¿Tienes otros compromisos deportivos?",
    "¿Prefieres una rutina fija o flexible?",
  ],
  [
    "¿Dónde realizarás tus entrenamientos?",
    "¿Con qué equipamiento cuentas?",
    "¿Qué rango de pesos tienes disponible?",
    "¿Tienes limitaciones de espacio?",
    "¿Puedes utilizar equipamiento diferente según el día?",
  ],
  [
    "¿Qué modalidades de entrenamiento disfrutas más?",
    "¿Qué ejercicios prefieres realizar?",
    "¿Qué ejercicios prefieres evitar?",
    "¿Qué grupos musculares deseas priorizar?",
    "¿Prefieres rutinas repetitivas o variadas?",
    "¿Prefieres entrenar individualmente o en grupo?",
    "¿Qué nivel de intensidad te gustaría alcanzar?",
  ],
  [
    "¿Cuántas horas duermes normalmente?",
    "¿Cómo calificas la calidad de tu sueño?",
    "¿Cómo es tu actividad laboral cotidiana?",
    "¿Cuántas horas trabajas o estudias al día?",
    "¿Cómo consideras tu nivel de estrés habitual?",
    "¿Con qué frecuencia experimentas fatiga física?",
    "¿Sueles recuperarte antes del siguiente entrenamiento?",
    "¿Tu horario cambia constantemente?",
  ],
  [
    "¿Con qué frecuencia deseas evaluar tu progreso?",
    "¿Utilizas un reloj o dispositivo deportivo?",
    "¿Qué plataforma utilizas para registrar tus actividades?",
    "¿Deseas que tu rutina se ajuste según tus resultados?",
    "¿Qué indicadores deseas monitorear?",
    "¿Existe alguna consideración adicional?",
  ],
];
const yes = ["No", "Sí", "No sé"];
const options: Record<string, string[]> = {
  P07: goals,
  P08: ["Ninguno", ...goals],
  P09: ["4 semanas", "8 semanas", "12 semanas"],
  P11: ["Principal primero", "Equilibrar según disponibilidad"],
  P12: [
    "No entreno regularmente",
    "Menos de 3 meses",
    "3–12 meses",
    "Más de un año",
  ],
  P13: yes,
  P15: modalities,
  P16: ["Inicial", "Familiarizado", "Avanzado"],
  P17: yes,
  P18: yes,
  P19: ["Inicial", "Moderada", "Alta", "No sé"],
  P21: ["Suave", "Moderado", "Alto", "No sé"],
  P22: yes,
  P23: yes,
  P24: yes,
  P25: [
    ...yes,
    "Antecedente resuelto, sin molestias actuales",
    "Prefiero no responder",
  ],
  P26: [...yes, "Prefiero no responder"],
  P27: [...yes, "Prefiero no responder"],
  P28: [...yes, "Prefiero no responder"],
  P29: [...yes, "Prefiero no responder"],
  P30: [...yes, "Prefiero no responder"],
  P31: [
    "No",
    "Sí, anteriormente",
    "Sí, ahora",
    "No sé",
    "Prefiero no responder",
  ],
  P32: [...yes, "No aplica", "Prefiero no responder"],
  P34: [
    "Lunes",
    "Martes",
    "Miércoles",
    "Jueves",
    "Viernes",
    "Sábado",
    "Domingo",
  ],
  P37: yes,
  P38: ["Fija", "Flexible"],
  P39: [
    "Gimnasio completo",
    "Gimnasio básico",
    "Casa",
    "Aire libre",
    "Instalaciones deportivas",
    "Distintos lugares",
  ],
  P40: equipment,
  P42: yes,
  P43: yes,
  P44: modalities.filter((value) => value !== "Ninguna actividad"),
  P48: ["Repetitivas", "Variadas"],
  P49: ["Individual", "En grupo"],
  P50: ["Suave", "Moderada", "Alta"],
  P52: ["Buena", "Regular", "Mala", "No sé"],
  P53: ["Sentado", "De pie", "Trabajo físico", "Variable"],
  P55: ["Bajo", "Medio", "Alto"],
  P56: ["Rara vez", "A veces", "Frecuente"],
  P57: ["Sí", "No", "No sé"],
  P58: yes,
  P59: ["Cada 4 semanas", "Cada 8 semanas", "Cada 12 semanas"],
  P60: yes,
  P61: ["Ninguna", "Garmin", "Apple Health", "Health Connect", "Otra"],
  P62: [
    "Previa aprobación",
    "Manual",
    "Automático dentro de límites autorizados",
  ],
  P63: [
    "Cumplimiento",
    "Carga",
    "Repeticiones",
    "Distancia",
    "Ritmo",
    "Tiempo",
    "Frecuencia cardíaca",
  ],
};
const numeric: Record<string, [string, number, number]> = {
  P01: ["años", 1, 120],
  P02: ["cm", 50, 250],
  P03: ["kg", 20, 400],
  P04: ["%", 1, 75],
  P05: ["kg", 1, 200],
  P06: ["ppm", 25, 220],
  P14: ["días", 0, 7],
  P20: ["min", 1, 300],
  P33: ["días", 1, 7],
  P35: ["min", 10, 180],
  P51: ["h", 0, 24],
  P54: ["h", 0, 24],
};
const essential = new Set([
  "P01",
  "P07",
  "P15",
  "P20",
  "P25",
  "P26",
  "P27",
  "P28",
  "P29",
  "P30",
  "P31",
  "P32",
  "P33",
  "P34",
  "P35",
  "P36",
  "P39",
  "P40",
]);
// Los IDs anteriores se conservan para no perder borradores ni evaluaciones.
export const quickSteps = [
  {
    stage: 0,
    title: "Tu objetivo",
    description: "Lo que quieres conseguir y tu edad.",
    ids: ["P01", "P07"],
  },
  {
    stage: 2,
    title: "Tu punto de partida",
    description: "Elige actividades y tu experiencia en cada una.",
    ids: ["P15", "P20"],
  },
  {
    stage: 4,
    title: "Tu seguridad",
    description:
      "Ocho respuestas breves para detectar cuándo hace falta valoración.",
    ids: ["P25", "P26", "P27", "P28", "P29", "P30", "P31", "P32"],
  },
  {
    stage: 6,
    title: "Tu espacio",
    description: "Dónde entrenarás y qué tienes disponible.",
    ids: ["P39", "P40"],
  },
  {
    stage: 5,
    title: "Tu semana",
    description: "Selecciona días, hora y tiempo disponible, una sola vez.",
    ids: [],
  },
];
export function assessmentPath(advanced: boolean) {
  return advanced
    ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
    : [...quickSteps.map((step) => step.stage), 10];
}
export function assessmentQuestions(draft: AssessmentDraft) {
  if (draft.advanced)
    return questions.filter(
      (question) =>
        question.stage === draft.step && visibleQuestion(question, draft),
    );
  const ids = quickSteps.find((step) => step.stage === draft.step)?.ids ?? [];
  return questions.filter((question) => ids.includes(question.id));
}
let index = 0;
export const questions: Question[] = texts.flatMap((stage, stageIndex) =>
  stage.map((text) => {
    const id = `P${String(++index).padStart(2, "0")}`;
    return {
      id,
      text,
      stage: stageIndex,
      type: numeric[id]
        ? "number"
        : ["P15", "P34", "P40", "P44", "P63"].includes(id)
          ? "multi"
          : options[id]
            ? "select"
            : "text",
      options: options[id] ?? [],
      unit: numeric[id]?.[0] ?? "",
      required: essential.has(id),
      level: essential.has(id) ? 1 : 2,
      sensitivity:
        stageIndex === 4 || stageIndex === 0 || stageIndex === 8
          ? "health"
          : stageIndex === 1
            ? "personal"
            : "general",
      variable: `assessment.${id}`,
      min: numeric[id]?.[1],
      max: numeric[id]?.[2],
      ...(["P41"].includes(id)
        ? { visibleWhen: { id: "P40", not: ["Peso corporal"] } }
        : id === "P61"
          ? { visibleWhen: { id: "P60", not: ["No"] } }
          : {}),
    } as Question;
  }),
);
export function visibleQuestion(question: Question, draft: AssessmentDraft) {
  if (!draft.advanced && question.level === 2) return false;
  const condition = question.visibleWhen;
  if (!condition) return true;
  const answer = draft.answers[condition.id];
  return answer !== undefined && !condition.not.includes(String(answer));
}
export function questionError(question: Question, value: Answer | undefined) {
  if (
    value === undefined ||
    value === "" ||
    (Array.isArray(value) && !value.length)
  )
    return question.required ? "Este dato es necesario." : "";
  if (
    question.type === "number" &&
    (typeof value !== "number" ||
      !Number.isFinite(value) ||
      value < (question.min ?? 0) ||
      value > (question.max ?? Infinity))
  )
    return `Usa un valor entre ${question.min} y ${question.max} ${question.unit}.`;
  if (
    ["P01", "P14", "P33", "P35"].includes(question.id) &&
    (typeof value !== "number" || !Number.isInteger(value))
  )
    return "Usa un número entero.";
  if (question.type === "select" && !question.options.includes(String(value)))
    return "Selecciona una opción válida.";
  if (
    question.type === "multi" &&
    (!Array.isArray(value) ||
      value.some((item) => !question.options.includes(item)))
  )
    return "Revisa las opciones seleccionadas.";
  if (question.type === "text" && String(value).length > 500)
    return "Máximo 500 caracteres.";
  if (question.id === "P36" && !/^([01]\d|2[0-3]):[0-5]\d$/.test(String(value)))
    return "Usa un horario HH:MM.";
  return "";
}
export function assessmentErrors(draft: AssessmentDraft) {
  const issues = questions
    .filter((question) => question.required || visibleQuestion(question, draft))
    .flatMap((question) => {
      const error = questionError(question, draft.answers[question.id]);
      return error ? [`${question.id}: ${error}`] : [];
    });
  const days = draft.availability.filter((day) => day.enabled);
  const modes = Array.isArray(draft.answers.P15) ? draft.answers.P15 : [];
  if (modes.includes("Ninguna actividad") && modes.length > 1)
    issues.push("Elige actividades o Ninguna actividad, no ambas.");
  modes
    .filter(
      (mode) =>
        mode !== "Ninguna actividad" &&
        !["Inicial", "Familiarizado", "Avanzado"].includes(draft.levels[mode]),
    )
    .forEach((mode) =>
      issues.push(`Nivel en ${mode}: selecciona una experiencia válida.`),
    );
  if (!days.length) issues.push("Activa al menos un día disponible.");
  const seen = new Set<number>();
  for (const day of draft.availability) {
    if (
      !Number.isInteger(day.day) ||
      day.day < 1 ||
      day.day > 7 ||
      seen.has(day.day)
    )
      issues.push("El calendario contiene días inválidos o duplicados.");
    seen.add(day.day);
    if (!day.enabled) continue;
    if (
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(day.time) ||
      !Number.isInteger(day.minutes) ||
      day.minutes < 10 ||
      day.minutes > 180 ||
      !Number.isFinite(day.extraMinutes) ||
      day.extraMinutes < 0 ||
      day.extraMinutes >= day.minutes
    )
      issues.push(
        `Día ${day.day}: revisa hora, duración y otras actividades; debe quedar tiempo disponible.`,
      );
    const [hour, minute] = day.time.split(":").map(Number);
    if (hour * 60 + minute + day.minutes > 1440)
      issues.push(
        `Día ${day.day}: la sesión no puede cruzar medianoche en el calendario actual.`,
      );
    if (
      !day.equipment.length ||
      day.equipment.some((value) => !equipment.includes(value))
    )
      issues.push(`Día ${day.day}: confirma el equipo disponible.`);
  }
  if (draft.healthContext?.professionalReview === "realizada") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.healthContext.reviewDate))
      issues.push(
        "Fecha de valoración: indica la fecha de la revisión declarada.",
      );
    if (!draft.healthContext.instructions.trim())
      issues.push(
        "Indicaciones de valoración: indica lo recibido para el ejercicio, sin datos identificativos.",
      );
  }
  return [...issues, ...injuryErrors(draft.injuryContext)];
}

export interface LibraryExercise {
  id: string;
  name: string;
  alternateName: string;
  description: string;
  category: string;
  modality: string;
  pattern: string;
  primary: string[];
  secondary: string[];
  equipment: string[];
  level: string;
  type: "strength" | "cardio" | "mobility";
  goals: string[];
  instructions: string[];
  errors: string[];
  safety: string[];
  evaluationZones: string[];
  alternatives: string[];
  regressions: string[];
  progressions: string[];
  illustration: "own-svg";
  animation: null;
  source: string;
  review: "technical-review";
  reviewedOn: string;
}
const ace = "https://www.acefitness.org/resources/everyone/exercise-library/";
type Seed = [
  string,
  string,
  string,
  string[],
  string[],
  string[],
  string,
  string,
  string[],
];
const seeds: Seed[] = [
  [
    "squat",
    "Sentadilla",
    "Sentadilla",
    ["Cuádriceps", "Glúteos"],
    ["Abdomen"],
    ["Peso corporal"],
    "Inicial",
    "strength",
    [
      "Siéntate hacia atrás con apoyo estable de los pies.",
      "Flexiona dentro de un recorrido cómodo y vuelve con control.",
    ],
  ],
  [
    "row",
    "Remo con mancuerna",
    "Tracción horizontal",
    ["Espalda"],
    ["Bíceps"],
    ["Mancuernas"],
    "Familiarizado",
    "strength",
    [
      "Apoya una mano en una superficie estable y mantén el tronco firme.",
      "Acerca la carga al costado sin girar el tronco.",
    ],
  ],
  [
    "press",
    "Press de pecho",
    "Empuje horizontal",
    ["Pecho"],
    ["Tríceps", "Hombros"],
    ["Mancuernas", "Banco"],
    "Familiarizado",
    "strength",
    [
      "Usa un banco estable y una carga que puedas controlar.",
      "Empuja manteniendo las muñecas alineadas y baja lentamente.",
    ],
  ],
  [
    "lunge",
    "Desplante",
    "Movimiento unilateral",
    ["Cuádriceps", "Glúteos"],
    ["Pantorrillas"],
    ["Peso corporal"],
    "Familiarizado",
    "strength",
    [
      "Da un paso con espacio suficiente.",
      "Flexiona ambas piernas dentro de un recorrido cómodo, sin perder equilibrio.",
    ],
  ],
  [
    "curl",
    "Curl de bíceps",
    "Flexión de codo",
    ["Bíceps"],
    ["Antebrazos"],
    ["Mancuernas"],
    "Inicial",
    "strength",
    [
      "Mantén los codos junto al tronco.",
      "Flexiona sin balancear el cuerpo y desciende con control.",
    ],
  ],
  [
    "raise",
    "Elevación lateral",
    "Abducción de hombro",
    ["Hombros"],
    ["Antebrazos"],
    ["Mancuernas"],
    "Familiarizado",
    "strength",
    [
      "Eleva los brazos dentro de un recorrido cómodo.",
      "Evita encoger los hombros y usa una carga controlable.",
    ],
  ],
  [
    "bridge",
    "Puente de glúteos",
    "Bisagra de cadera",
    ["Glúteos"],
    ["Isquiotibiales", "Abdomen"],
    ["Peso corporal"],
    "Inicial",
    "strength",
    [
      "Apoya espalda y pies en una superficie firme.",
      "Eleva la cadera sin arquear en exceso la espalda.",
    ],
  ],
  [
    "pushup",
    "Flexiones",
    "Empuje horizontal",
    ["Pecho"],
    ["Tríceps", "Abdomen"],
    ["Peso corporal"],
    "Familiarizado",
    "strength",
    [
      "Alinea tronco y cadera con las manos apoyadas.",
      "Flexiona con control; usa la alternativa de pared si necesitas reducir dificultad.",
    ],
  ],
  [
    "wall-push",
    "Flexión en pared",
    "Empuje horizontal",
    ["Pecho"],
    ["Tríceps", "Hombros"],
    ["Peso corporal"],
    "Inicial",
    "strength",
    [
      "Apoya las manos en una pared estable a la altura del pecho.",
      "Acerca el cuerpo a la pared y empuja suavemente manteniendo la alineación.",
    ],
  ],
  [
    "band-row",
    "Remo con banda",
    "Tracción horizontal",
    ["Espalda"],
    ["Bíceps"],
    ["Bandas elásticas"],
    "Inicial",
    "strength",
    [
      "Revisa el estado de la banda y su anclaje seguro.",
      "Acerca los codos al tronco sin sacudir la banda.",
    ],
  ],
  [
    "bird-dog",
    "Bird-dog",
    "Estabilización del tronco",
    ["Abdomen"],
    ["Espalda", "Glúteos"],
    ["Peso corporal"],
    "Familiarizado",
    "strength",
    [
      "Apoya manos y rodillas de forma estable.",
      "Extiende brazo y pierna opuestos evitando girar la pelvis.",
    ],
  ],
  [
    "calf",
    "Elevación de talones",
    "Equilibrio",
    ["Pantorrillas"],
    ["Abdomen"],
    ["Peso corporal"],
    "Inicial",
    "strength",
    [
      "Usa un apoyo estable si lo necesitas.",
      "Eleva y baja los talones sin rebotes.",
    ],
  ],
  [
    "walk",
    "Caminata",
    "Locomoción",
    ["Cuádriceps"],
    ["Glúteos", "Pantorrillas"],
    ["Peso corporal"],
    "Inicial",
    "cardio",
    [
      "Camina por una ruta segura y nivelada.",
      "Mantén un esfuerzo que permita conversar y adapta la duración a tu tolerancia.",
    ],
  ],
  [
    "run",
    "Carrera suave",
    "Locomoción",
    ["Cuádriceps"],
    ["Glúteos", "Pantorrillas"],
    ["Peso corporal"],
    "Familiarizado",
    "cardio",
    [
      "Usa una ruta segura y comienza suavemente.",
      "Alterna con caminar si no puedes mantener una conversación.",
    ],
  ],
  [
    "cycle",
    "Bicicleta estática",
    "Locomoción",
    ["Cuádriceps"],
    ["Isquiotibiales"],
    ["Bicicleta estática"],
    "Inicial",
    "cardio",
    [
      "Ajusta la bicicleta según las instrucciones del fabricante.",
      "Pedalea con control, sin imponer una resistencia máxima.",
    ],
  ],
  [
    "swim",
    "Natación suave",
    "Locomoción",
    ["Espalda"],
    ["Hombros", "Pecho"],
    ["Piscina"],
    "Familiarizado",
    "cardio",
    [
      "Utiliza instalaciones supervisadas y un estilo que domines.",
      "No entrenes solo en agua abierta ni hagas pruebas máximas.",
    ],
  ],
  [
    "mobility",
    "Movilidad suave",
    "Movilidad",
    ["Espalda"],
    ["Cadera"],
    ["Peso corporal"],
    "Inicial",
    "mobility",
    [
      "Mueve las articulaciones lentamente dentro de un recorrido cómodo.",
      "No fuerces posiciones ni atravieses dolor.",
    ],
  ],
  [
    "rotation",
    "Rotación torácica suave",
    "Rotación",
    ["Espalda"],
    ["Abdomen"],
    ["Peso corporal"],
    "Familiarizado",
    "mobility",
    [
      "Usa una postura de apoyo estable.",
      "Gira suavemente el tronco sin forzar la zona lumbar.",
    ],
  ],
  [
    "overhead-press",
    "Press vertical sentado",
    "Empuje vertical",
    ["Hombros"],
    ["Tríceps"],
    ["Mancuernas", "Banco"],
    "Familiarizado",
    "strength",
    [
      "Siéntate con apoyo estable y una carga controlable.",
      "Empuja sin arquear el tronco y vuelve lentamente.",
    ],
  ],
  [
    "pulldown",
    "Jalón en polea",
    "Tracción vertical",
    ["Espalda"],
    ["Bíceps"],
    ["Poleas"],
    "Familiarizado",
    "strength",
    [
      "Ajusta el asiento y la carga con ayuda si no conoces la máquina.",
      "Acerca el agarre hacia la parte alta del pecho sin balancear el cuerpo.",
    ],
  ],
  [
    "scapula",
    "Retracción escapular sin carga",
    "Tracción horizontal",
    ["Espalda"],
    ["Hombros"],
    ["Peso corporal"],
    "Inicial",
    "strength",
    [
      "Con el tronco erguido y sin carga, acerca suavemente las escápulas sin elevar los hombros.",
      "Mantén un recorrido cómodo y vuelve con control, sin forzar cuello o espalda.",
    ],
  ],
];
const alternatives: Record<string, string[]> = {
  squat: ["bridge", "calf"],
  row: ["band-row"],
  press: ["wall-push", "pushup"],
  lunge: ["squat"],
  curl: ["band-row"],
  raise: ["wall-push"],
  bridge: ["squat"],
  pushup: ["wall-push", "press"],
  "wall-push": ["pushup"],
  "band-row": ["row"],
  "bird-dog": ["bridge"],
  calf: ["squat"],
  walk: ["cycle"],
  run: ["walk", "cycle"],
  cycle: ["walk"],
  swim: ["walk"],
  mobility: ["rotation"],
  rotation: ["mobility"],
};
export const legacyExerciseDefinitions: LibraryExercise[] = seeds.map(
  ([
    id,
    name,
    pattern,
    primary,
    secondary,
    equipment,
    level,
    type,
    instructions,
  ]) => ({
    id,
    name,
    alternateName: id,
    description: `${name}: ${type === "strength" ? "trabajo de fuerza con control" : type === "cardio" ? "actividad cardiovascular a intensidad tolerable" : "movimiento suave y controlado"}.`,
    category:
      type === "strength"
        ? "Fuerza"
        : type === "cardio"
          ? "Cardiovascular"
          : "Movilidad",
    modality:
      type === "strength"
        ? "Fuerza"
        : id === "run"
          ? "Running"
          : id === "cycle"
            ? "Ciclismo"
            : id === "swim"
              ? "Natación"
              : id === "walk"
                ? "Caminata"
                : "Movilidad",
    pattern,
    primary,
    secondary,
    equipment,
    level,
    type: type as LibraryExercise["type"],
    goals:
      type === "strength"
        ? [
            "Ganar masa muscular",
            "Aumentar fuerza",
            "Mantener la condición física",
            "Mejorar resistencia muscular",
          ]
        : type === "cardio"
          ? ["Mejorar resistencia cardiovascular", "Mejorar la salud general"]
          : ["Mejorar movilidad y flexibilidad"],
    instructions,
    errors: [
      "Aumentar la carga sin controlar el movimiento.",
      "Continuar a pesar de dolor o pérdida de técnica.",
    ],
    safety: [
      "Interrumpe ante dolor o malestar. Las restricciones profesionales tienen prioridad.",
      "La ficha es educativa y no sustituye supervisión técnica individual.",
    ],
    evaluationZones: primary.includes("Cuádriceps")
      ? ["Rodillas", "Cadera"]
      : primary.includes("Pecho") || primary.includes("Hombros")
        ? ["Hombros", "Muñecas"]
        : ["Espalda baja"],
    alternatives: alternatives[id] ?? [],
    regressions: id === "pushup" ? ["wall-push"] : [],
    progressions: id === "wall-push" ? ["pushup"] : [],
    illustration: "own-svg",
    animation: null,
    source:
      type === "cardio"
        ? "https://www.cdc.gov/physical-activity-basics/guidelines/adults.html"
        : ace,
    review: "technical-review",
    reviewedOn: "2026-12-03",
  }),
);

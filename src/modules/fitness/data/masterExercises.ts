import {
  legacyExerciseDefinitions,
  type LibraryExercise as Definition,
} from "./exerciseDefinitions";
export type GraphicState =
  | "pending"
  | "illustration-available"
  | "animation-available"
  | "in-review"
  | "technically-validated";
export interface GraphicResource {
  key: string;
  kind: "session" | "catalog";
  perspective: "lateral" | "lateral-oblicua" | "frontal-oblicua";
  local: true;
}
export interface MasterExercise extends Omit<
  Definition,
  "illustration" | "animation" | "review" | "reviewedOn"
> {
  aliases: string[];
  variant: {
    family: string;
    label: string;
    stance: string;
    implements: string[];
  };
  variants: string[];
  illustration: GraphicResource | null;
  animation: GraphicResource | null;
  availability: GraphicState;
  technicalReview: {
    status: "pending" | "in-review" | "technically-validated";
    reviewer: string | null;
    date: string | null;
  };
  generation: "eligible" | "manual-only";
  review: "technical-review";
  reviewedOn: string;
}
const specifics: Record<
  string,
  {
    label: string;
    family: string;
    stance: string;
    aliases: string[];
    implements: string[];
  }
> = {
  row: {
    family: "row",
    label: "Unilateral con mancuerna y mano apoyada",
    stance: "Bisagra de cadera, apoyo de mano en superficie estable",
    aliases: ["Remo unilateral con mancuerna", "Single-arm dumbbell row"],
    implements: ["dumbbell", "support"],
  },
  press: {
    family: "chest-press",
    label: "Dos mancuernas en banco plano",
    stance: "Decúbito supino, banco plano y pies en el suelo",
    aliases: ["Press plano con mancuernas", "Dumbbell bench press"],
    implements: ["dumbbell", "bench"],
  },
  curl: {
    family: "biceps-curl",
    label: "De pie con dos mancuernas",
    stance: "De pie, agarre supinado",
    aliases: ["Curl con mancuernas", "Dumbbell biceps curl"],
    implements: ["dumbbell"],
  },
  "overhead-press": {
    family: "shoulder-press",
    label: "Sentado con dos mancuernas",
    stance: "Sentado, pies apoyados",
    aliases: ["Press de hombros sentado", "Seated dumbbell shoulder press"],
    implements: ["dumbbell", "bench"],
  },
  raise: {
    family: "lateral-raise",
    label: "De pie con dos mancuernas",
    stance: "De pie, codos ligeramente flexionados",
    aliases: ["Elevaciones laterales", "Dumbbell lateral raise"],
    implements: ["dumbbell"],
  },
  lunge: {
    family: "lunge",
    label: "Zancada hacia delante sin carga",
    stance: "Paso adelante alternado, peso corporal",
    aliases: ["Zancada hacia delante", "Forward lunge"],
    implements: [],
  },
  calf: {
    family: "calf-raise",
    label: "Bilateral de pie, con apoyo de equilibrio",
    stance: "De pie, peso corporal",
    aliases: ["Elevaciones de talones", "Standing calf raise"],
    implements: ["support"],
  },
  "rdl-dumbbell": {
    family: "hip-hinge",
    label: "Peso muerto rumano bilateral con mancuernas",
    stance: "De pie, rodillas levemente flexionadas",
    aliases: ["Peso muerto rumano", "Dumbbell Romanian deadlift"],
    implements: ["dumbbell"],
  },
  "plank-forearms": {
    family: "plank",
    label: "Plancha sobre antebrazos y puntas de pies",
    stance: "Decúbito prono, apoyo de antebrazos",
    aliases: ["Plancha abdominal", "Forearm plank"],
    implements: ["mat"],
  },
  "triceps-kickback": {
    family: "elbow-extension",
    label: "Patada unilateral con mancuerna y apoyo",
    stance: "Bisagra de cadera y mano apoyada",
    aliases: [
      "Extensión de tríceps con mancuerna",
      "Dumbbell triceps kickback",
    ],
    implements: ["dumbbell", "support"],
  },
};
const additions: Definition[] = [
  {
    ...legacyExerciseDefinitions[0],
    id: "rdl-dumbbell",
    name: "Peso muerto rumano con mancuernas",
    pattern: "Bisagra de cadera",
    primary: ["Isquiotibiales", "Glúteos"],
    secondary: ["Espalda", "Antebrazos"],
    equipment: ["Mancuernas"],
    level: "Familiarizado",
    description:
      "Bisagra de cadera bilateral con mancuernas, sin apoyo en el suelo.",
    instructions: [
      "De pie, sujeta las mancuernas delante de los muslos con rodillas levemente flexionadas.",
      "Lleva las caderas atrás manteniendo las cargas cerca de las piernas y el tronco estable.",
      "Desciende hasta tu recorrido controlable y vuelve extendiendo la cadera, sin hiperextender la espalda.",
    ],
    errors: [
      "Convertir el movimiento en sentadilla.",
      "Redondear o hiperextender la espalda y alejar las cargas.",
    ],
    alternatives: ["bridge"],
    regressions: ["bridge"],
    progressions: [],
    evaluationZones: ["Espalda baja", "Cadera"],
    source: "https://www.nasm.org/resource-center/exercise-library",
  },
  {
    ...legacyExerciseDefinitions[10],
    id: "plank-forearms",
    name: "Plancha sobre antebrazos",
    primary: ["Abdomen"],
    secondary: ["Glúteos", "Hombros"],
    pattern: "Estabilización isométrica",
    equipment: ["Peso corporal"],
    level: "Inicial",
    description:
      "Apoyo isométrico en antebrazos y puntas de pies; no se contabiliza como repeticiones dinámicas.",
    instructions: [
      "Apoya antebrazos en una colchoneta, con los codos bajo los hombros.",
      "Extiende las piernas y mantén alineados hombros, caderas y tobillos.",
      "Respira con normalidad y termina el apoyo cuando pierdas la alineación.",
    ],
    errors: [
      "Dejar caer o elevar demasiado la cadera.",
      "Contener la respiración.",
    ],
    alternatives: ["bird-dog"],
    regressions: ["bird-dog"],
    progressions: [],
    evaluationZones: ["Hombros", "Espalda baja"],
    source: "https://www.nasm.org/resource-center/exercise-library",
  },
  {
    ...legacyExerciseDefinitions[4],
    id: "triceps-kickback",
    name: "Extensión de tríceps con apoyo",
    pattern: "Extensión de codo",
    primary: ["Tríceps"],
    secondary: ["Hombros", "Antebrazos"],
    equipment: ["Mancuernas"],
    level: "Familiarizado",
    description:
      "Extensión unilateral de codo hacia atrás con mancuerna, tronco inclinado y mano de apoyo.",
    instructions: [
      "Apoya una mano en una superficie firme y coloca el tronco en bisagra de cadera.",
      "Mantén el brazo junto al torso y el codo elevado, con el antebrazo flexionado.",
      "Extiende el codo sin mover el hombro y vuelve con control.",
    ],
    errors: [
      "Balancear la mancuerna o el tronco.",
      "Desplazar el brazo en lugar de extender el codo.",
    ],
    alternatives: [],
    regressions: [],
    progressions: [],
    evaluationZones: ["Hombros", "Codos", "Espalda baja"],
    source: "https://www.acefitness.org/resources/everyone/exercise-library/",
  },
];
const sessionIds = new Set(["squat", "wall-push", "scapula", "bridge"]);
const illustrated = new Set(Object.keys(specifics));
export const MasterExercises: MasterExercise[] = [
  ...legacyExerciseDefinitions,
  ...additions,
].map((base) => {
  const variant = specifics[base.id];
  const kind = sessionIds.has(base.id) ? "session" : "catalog";
  const hasStatic = sessionIds.has(base.id) || illustrated.has(base.id),
    hasAnimation =
      sessionIds.has(base.id) || ["row", "press"].includes(base.id);
  const resource: GraphicResource = {
    key: base.id,
    kind,
    perspective:
      base.id === "raise"
        ? "frontal-oblicua"
        : variant
          ? "lateral-oblicua"
          : "lateral",
    local: true,
  };
  return {
    ...base,
    aliases: variant?.aliases ?? [base.name],
    alternateName: variant?.aliases[0] ?? base.name,
    variant: {
      family: variant?.family ?? base.id,
      label: variant?.label ?? base.name,
      stance: variant?.stance ?? "Según las instrucciones específicas",
      implements: variant?.implements ?? [],
    },
    variants: [],
    illustration: hasStatic ? resource : null,
    animation: hasAnimation ? resource : null,
    availability: hasAnimation
      ? "animation-available"
      : hasStatic
        ? "illustration-available"
        : "pending",
    technicalReview: {
      status: hasStatic ? "in-review" : "pending",
      reviewer: null,
      date: null,
    },
    review: "technical-review",
    reviewedOn: "Pendiente",
    generation: base.id === "plank-forearms" ? "manual-only" : "eligible",
  };
});
for (const e of MasterExercises) {
  if (e.id === "band-row") e.variant.family = "row";
  if (["wall-push", "pushup"].includes(e.id)) e.variant.family = "push-up";
}
for (const e of MasterExercises)
  e.variants = MasterExercises.filter(
    (other) => other.id !== e.id && other.variant.family === e.variant.family,
  ).map((other) => other.id);
const byId = new Map(MasterExercises.map((e) => [e.id, e]));
export const masterExercise = (id: string) => byId.get(id);
// No resuelve nombres ambiguos como IDs: un futuro proveedor de IA debe entregar ID.
export function requireExerciseIds(ids: readonly string[]) {
  return ids.map((id) => {
    const exercise = masterExercise(id);
    if (!exercise) throw new Error(`ID de ejercicio desconocido: ${id}`);
    return exercise;
  });
}
export function compatibleMasterExercises(
  equipment: string[],
  excluded: string[] = [],
  type = "strength",
) {
  return MasterExercises.filter(
    (e) =>
      e.generation === "eligible" &&
      e.type === type &&
      e.equipment.every(
        (item) => item === "Peso corporal" || equipment.includes(item),
      ) &&
      !excluded.includes(e.id),
  );
}
export function catalogCoverage() {
  const total = MasterExercises.length,
    illustrations = MasterExercises.filter((e) => e.illustration).length,
    animations = MasterExercises.filter((e) => e.animation).length,
    validated = MasterExercises.filter(
      (e) => e.technicalReview.status === "technically-validated",
    ).length;
  return {
    total,
    illustrations,
    animations,
    validated,
    illustrationPercent: (100 * illustrations) / total,
    animationPercent: (100 * animations) / total,
    validatedPercent: (100 * validated) / total,
    missing: MasterExercises.filter((e) => !e.illustration).map((e) => e.id),
  };
}

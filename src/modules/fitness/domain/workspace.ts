export type Answer = string | number | boolean | string[];
export interface Availability {
  day: number;
  enabled: boolean;
  time: string;
  minutes: number;
  location: string;
  equipment: string[];
  extraMinutes: number;
  extraActivity: string;
}
export interface AssessmentDraft {
  injuryContext?: {
    regions: string[];
    side: string;
    reportedType: string;
    course: string;
    painWhen: string;
    function: string;
    signs: string[];
    surgeryStage: string;
    restrictions: string[];
  };
  healthContext?: {
    timing: Record<string, "actual" | "antecedente" | "no-se">;
    professionalReview: "no" | "pendiente" | "realizada";
    reviewDate: string;
    instructions: string;
    changedSinceReview: "no" | "si" | "no-se";
  };
  answers: Record<string, Answer>;
  levels: Record<string, string>;
  metrics: Record<string, string>;
  availability: Availability[];
  areas: string[];
  muscles: string[];
  step: number;
  advanced: boolean;
  updatedAt: string;
}
export interface AssessmentRecord {
  id: string;
  ownerId: string;
  createdAt: string;
  draft: AssessmentDraft;
}
export interface PlannedExercise {
  exerciseId: string;
  sets: number;
  reps: number;
  load: number | null;
  rest: number;
  rir: number;
  rpe: number;
  alternatives: string[];
}
export interface PlannedSession {
  id: string;
  date: string;
  time: string;
  minutes: number;
  modality: string;
  title: string;
  goal: string;
  exercises: PlannedExercise[];
  warmup: number;
  cooldown: number;
  status: "pending" | "completed" | "skipped";
  extraMinutes: number;
}
export interface TrainingPlan {
  id: string;
  ownerId: string;
  version: number;
  createdAt: string;
  assessmentId: string;
  reason: string;
  methodology: string;
  reevaluateOn: string;
  sessions: PlannedSession[];
  approved: boolean;
  source: "local-rules";
  ruleVersion: string;
  notes: string[];
}
export interface Adjustment {
  id: string;
  createdAt: string;
  rule: string;
  reason: string;
  before: string;
  after: string;
  approved: boolean;
  dataIds: string[];
}
export interface Feedback {
  id: string;
  sessionId: string;
  date: string;
  rpe: number;
  fatigue: number;
  pain: boolean;
  technique: string;
  recovered: string;
  notes: string;
}
export interface CardioLog {
  id: string;
  ownerId: string;
  date: string;
  modality: string;
  minutes: number;
  distance: number | null;
  heartRate: number | null;
  rpe: number;
  planSessionId?: string;
  notes: string;
}
export interface Workspace {
  schema: 2;
  ownerId: string;
  draft: AssessmentDraft;
  assessments: AssessmentRecord[];
  plans: TrainingPlan[];
  activePlanId: string | null;
  adjustments: Adjustment[];
  feedback: Feedback[];
  cardio: CardioLog[];
  theme: "light" | "dark";
  shareActivity: boolean;
  healthConsent: boolean;
  facilities?: {
    id: string;
    name: string;
    location: string;
    equipment: string[];
  }[];
}
export function blankDraft(): AssessmentDraft {
  return {
    answers: {},
    levels: {},
    metrics: {},
    availability: Array.from({ length: 7 }, (_, i) => ({
      day: i + 1,
      enabled: false,
      time: "18:00",
      minutes: 30,
      location: "Casa",
      equipment: ["Peso corporal"],
      extraMinutes: 0,
      extraActivity: "",
    })),
    areas: [],
    muscles: [],
    step: 0,
    advanced: false,
    updatedAt: new Date().toISOString(),
  };
}
export function createWorkspace(): Workspace {
  return {
    schema: 2,
    ownerId: crypto.randomUUID(),
    draft: blankDraft(),
    assessments: [],
    plans: [],
    activePlanId: null,
    adjustments: [],
    feedback: [],
    cardio: [],
    theme: "light",
    shareActivity: false,
    healthConsent: false,
  };
}
export function plusDays(date: string, days: number) {
  const day = new Date(`${date}T12:00:00Z`);
  day.setUTCDate(day.getUTCDate() + days);
  return day.toISOString().slice(0, 10);
}

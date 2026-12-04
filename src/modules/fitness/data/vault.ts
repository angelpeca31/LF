import type { FitnessState } from "../domain/training";
import { validatePreferences, validateRoutine } from "../domain/training";
import { createWorkspace } from "../domain/workspace";
import { validInjuryContext } from "../domain/injuryScenarios";
export const vaultPrefix = "lifeos.fitness.encrypted.v2.";
export interface VaultEnvelope {
  schema: 2;
  ownerId: string;
  salt: string;
  iv: string;
  data: string;
  iterations?: number;
}
const encode = (bytes: ArrayBuffer | Uint8Array) => {
  const values = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let binary = "";
  for (let i = 0; i < values.length; i += 8192)
    binary += String.fromCharCode(...values.subarray(i, i + 8192));
  return btoa(binary);
};
const decode = (value: string) =>
  Uint8Array.from(atob(value), (char) => char.charCodeAt(0));
export async function deriveKey(
  passphrase: string,
  salt: string,
  iterations = 600000,
) {
  if (
    !Number.isInteger(iterations) ||
    iterations < 310000 ||
    iterations > 1000000
  )
    throw new Error("Parámetros de cifrado no admitidos.");
  if (passphrase.length < 12)
    throw new Error(
      "Usa una frase de al menos 12 caracteres. No se guarda ni se puede recuperar.",
    );
  const material = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt: decode(salt), iterations },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
export function newSalt() {
  return encode(crypto.getRandomValues(new Uint8Array(16)));
}
export async function encryptState(
  state: FitnessState,
  key: CryptoKey,
  salt: string,
  iterations = 600000,
): Promise<VaultEnvelope> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ownerId = state.workspace!.ownerId;
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: new TextEncoder().encode(ownerId) },
    key,
    new TextEncoder().encode(JSON.stringify(state)),
  );
  return {
    schema: 2,
    ownerId,
    salt,
    iterations,
    iv: encode(iv),
    data: encode(encrypted),
  };
}
export function validateStoredState(
  value: unknown,
  ownerId?: string,
): FitnessState {
  if (!value || typeof value !== "object")
    throw new Error("Archivo de Fitness inválido.");
  const state = value as FitnessState;
  if (
    !Array.isArray(state.routines) ||
    !Array.isArray(state.sessions) ||
    state.routines.length > 200 ||
    state.sessions.length > 10000
  )
    throw new Error("Estructura de registros no admitida.");
  state.routines.forEach(validateRoutine);
  validatePreferences(state.preferences, state.routines);
  const ids = new Set<string>();
  for (const session of state.sessions) {
    if (
      typeof session.id !== "string" ||
      ids.has(session.id) ||
      !["active", "completed"].includes(session.status) ||
      typeof session.date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(session.date) ||
      !Array.isArray(session.exercises) ||
      !Number.isFinite(session.minutes) ||
      session.minutes < 0 ||
      session.minutes > 600
    )
      throw new Error("Historial inválido.");
    ids.add(session.id);
    for (const exercise of session.exercises) {
      if (!Array.isArray(exercise.sets) || exercise.sets.length > 10)
        throw new Error("Series inválidas.");
      for (const set of exercise.sets)
        if (
          !Number.isInteger(set.reps) ||
          set.reps < 1 ||
          set.reps > 100 ||
          !Number.isFinite(set.weight) ||
          set.weight < 0 ||
          set.weight > 500 ||
          typeof set.done !== "boolean"
        )
          throw new Error("Registro de serie inválido.");
    }
  }
  if (state.sessions.filter((item) => item.status === "active").length > 1)
    throw new Error("Hay sesiones activas duplicadas.");
  if (!state.workspace) state.workspace = createWorkspace();
  const workspace = state.workspace;
  if (
    workspace.schema !== 2 ||
    typeof workspace.ownerId !== "string" ||
    (ownerId && workspace.ownerId !== ownerId) ||
    !workspace.draft ||
    !Array.isArray(workspace.plans) ||
    !Array.isArray(workspace.assessments) ||
    !Array.isArray(workspace.feedback) ||
    !Array.isArray(workspace.cardio) ||
    !Array.isArray(workspace.adjustments) ||
    !Array.isArray(workspace.draft.availability) ||
    !workspace.draft.answers ||
    workspace.plans.some((plan) => plan.ownerId !== workspace.ownerId) ||
    workspace.assessments.some((item) => item.ownerId !== workspace.ownerId) ||
    workspace.cardio.some((item) => item.ownerId !== workspace.ownerId)
  )
    throw new Error("Perfil o propiedad de registros no válidos.");
  for (const draft of [
    workspace.draft,
    ...workspace.assessments.map((item) => item.draft),
  ]) {
    if (
      draft?.injuryContext !== undefined &&
      !validInjuryContext(draft.injuryContext)
    )
      throw new Error("Contexto de lesión incompatible en el respaldo.");
    const context = draft?.healthContext;
    if (
      context !== undefined &&
      (!context ||
        typeof context !== "object" ||
        !context.timing ||
        typeof context.timing !== "object" ||
        Array.isArray(context.timing) ||
        Object.values(context.timing).some(
          (value) => !["actual", "antecedente", "no-se"].includes(value),
        ) ||
        !["no", "pendiente", "realizada"].includes(
          context.professionalReview,
        ) ||
        !["no", "si", "no-se"].includes(context.changedSinceReview) ||
        typeof context.reviewDate !== "string" ||
        typeof context.instructions !== "string" ||
        context.instructions.length > 500)
    )
      throw new Error("Contexto de salud incompatible en el respaldo.");
  }
  return state;
}
export async function decryptState(
  envelope: VaultEnvelope,
  passphrase: string,
) {
  if (
    envelope.schema !== 2 ||
    typeof envelope.ownerId !== "string" ||
    typeof envelope.salt !== "string" ||
    typeof envelope.iv !== "string" ||
    typeof envelope.data !== "string"
  )
    throw new Error("Contenedor no compatible.");
  const iterations = envelope.iterations ?? 310000;
  const key = await deriveKey(passphrase, envelope.salt, iterations);
  try {
    const raw = await crypto.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: decode(envelope.iv),
        additionalData: new TextEncoder().encode(envelope.ownerId),
      },
      key,
      decode(envelope.data),
    );
    const state = validateStoredState(
      JSON.parse(new TextDecoder().decode(raw)),
      envelope.ownerId,
    );
    // Al recuperar no se cuenta el tiempo sin conexión como tiempo de ejercicio.
    state.sessions = state.sessions.map((session) => {
      if (
        session.status !== "active" ||
        session.paused ||
        session.timerStartedAt === undefined
      )
        return session;
      const last = Date.parse(session.updatedAt ?? session.createdAt ?? "");
      return {
        ...session,
        paused: true,
        elapsedMs:
          (session.elapsedMs ?? 0) +
          Math.max(
            0,
            Number.isFinite(last) ? last - session.timerStartedAt : 0,
          ),
        restUntil: undefined,
      };
    });
    return { key, state, iterations };
  } catch {
    throw new Error(
      "No se pudo abrir: frase incorrecta, archivo alterado o datos incompatibles. El archivo guardado no se modifica.",
    );
  }
}

import { FitnessContext } from "./FitnessContext";
export { useFitness } from "./FitnessContext";
import { useState, useRef, useEffect } from "react";
import type { ReactNode } from "react";
import type { FitnessState } from "../domain/training";
import { initialFitness } from "./fixtures";
import { SessionRestNotifier } from "../components/SessionRestTimer";
import {
  deriveKey,
  newSalt,
  encryptState,
  decryptState,
  vaultPrefix,
} from "./vault";
export function FitnessProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(initialFitness);
  const current = useRef(state);
  const [profiles, setProfiles] = useState<string[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [status, setStatus] = useState(
    "Memoria temporal: no se guarda en disco.",
  );
  const [busy, setBusy] = useState(false);
  const secret = useRef<{
    key: CryptoKey;
    salt: string;
    iterations: number;
  } | null>(null);
  const pending = useRef(Promise.resolve());
  const unsaved = useRef(0);
  const failedSave = useRef(false);
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (unsaved.current > 0) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);
  useEffect(() => {
    try {
      setProfiles(
        Object.keys(localStorage)
          .filter((key) => key.startsWith(vaultPrefix))
          .map((key) => key.slice(vaultPrefix.length)),
      );
    } catch {
      setStatus(
        "Almacenamiento local no disponible. Se mantiene modo temporal.",
      );
    }
  }, []);
  const update = (change: (state: FitnessState) => FitnessState) => {
    let next = change(current.current);
    const previous = current.current;
    const now = new Date().toISOString();
    next = {
      ...next,
      sessions: next.sessions.map((session) =>
        session === previous.sessions.find((item) => item.id === session.id) &&
        session.ownerId
          ? session
          : {
              ...session,
              ownerId: session.ownerId ?? next.workspace!.ownerId,
              createdAt: session.createdAt ?? now,
              updatedAt: now,
              ...(session.status === "active" &&
              session.timerStartedAt === undefined
                ? { timerStartedAt: Date.now(), elapsedMs: 0, paused: false }
                : {}),
            },
      ),
    };
    const completedIds = next.sessions
      .filter(
        (session) =>
          session.status === "completed" &&
          !previous.sessions.some(
            (item) => item.id === session.id && item.status === "completed",
          ),
      )
      .map((session) => session.planSessionId);
    if (completedIds.length)
      next = {
        ...next,
        workspace: {
          ...next.workspace!,
          plans: next.workspace!.plans.map((plan) =>
            plan.id === next.workspace!.activePlanId
              ? {
                  ...plan,
                  sessions: plan.sessions.map((session) =>
                    completedIds.includes(session.id)
                      ? { ...session, status: "completed" }
                      : session,
                  ),
                }
              : plan,
          ),
        },
      };
    current.current = next;
    setState(next);
    if (secret.current) {
      const { key, salt, iterations } = secret.current;
      unsaved.current++;
      setStatus("Guardando cambios cifrados…");
      pending.current = pending.current.then(async () => {
        try {
          const envelope = await encryptState(next, key, salt, iterations);
          localStorage.setItem(
            vaultPrefix + envelope.ownerId,
            JSON.stringify(envelope),
          );
          setStatus("Cambios cifrados guardados en este navegador.");
          failedSave.current = false;
        } catch {
          setStatus(
            "No se pudo guardar. Los cambios están en memoria; exporta un respaldo antes de cerrar.",
          );
          failedSave.current = true;
        } finally {
          unsaved.current--;
        }
      });
    }
  };
  const create = async (pass: string) => {
    setBusy(true);
    try {
      if (secret.current)
        throw new Error("Bloquea el perfil actual antes de crear otro.");
      const salt = newSalt();
      const iterations = 600000;
      const key = await deriveKey(pass, salt);
      const next = {
        ...current.current,
        workspace: {
          ...current.current.workspace!,
          ownerId: current.current.workspace!.ownerId,
        },
      };
      const envelope = await encryptState(next, key, salt, iterations);
      localStorage.setItem(
        vaultPrefix + envelope.ownerId,
        JSON.stringify(envelope),
      );
      secret.current = { key, salt, iterations };
      setActive(envelope.ownerId);
      setProfiles((previous) =>
        Array.from(new Set([...previous, envelope.ownerId])),
      );
      setStatus("Perfil cifrado creado. La frase no se guarda.");
    } finally {
      setBusy(false);
    }
  };
  const unlock = async (id: string, pass: string) => {
    setBusy(true);
    try {
      if (secret.current)
        throw new Error(
          "Bloquea el perfil abierto antes de cambiar de perfil.",
        );
      const raw = localStorage.getItem(vaultPrefix + id);
      if (!raw) throw new Error("No se encontró el perfil.");
      const envelope = JSON.parse(raw);
      if (envelope.ownerId !== id)
        throw new Error("Propiedad de perfil inválida.");
      const result = await decryptState(envelope, pass);
      secret.current = {
        key: result.key,
        salt: envelope.salt,
        iterations: result.iterations,
      };
      current.current = result.state;
      setState(result.state);
      setActive(id);
      setStatus("Perfil abierto. Guardado automático cifrado activo.");
    } finally {
      setBusy(false);
    }
  };
  const lock = async () => {
    setBusy(true);
    try {
      await pending.current;
      if (failedSave.current)
        throw new Error(
          "Hay cambios sin guardar. Exporta una copia cifrada antes de bloquear.",
        );
      secret.current = null;
      const clean = initialFitness();
      current.current = clean;
      setState(clean);
      setActive(null);
      setStatus(
        "Perfil bloqueado. Los datos descifrados se retiraron de la interfaz.",
      );
    } finally {
      setBusy(false);
    }
  };
  const exportFile = async () => {
    if (!active || !secret.current)
      throw new Error("Abre un perfil cifrado para exportarlo.");
    const raw = JSON.stringify(
      await encryptState(
        current.current,
        secret.current.key,
        secret.current.salt,
        secret.current.iterations,
      ),
    );
    const url = URL.createObjectURL(
      new Blob([raw], { type: "application/json" }),
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `lifeos-fitness-${active.slice(0, 8)}.encrypted.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };
  return (
    <FitnessContext.Provider
      value={{
        state,
        update,
        vault: {
          profiles,
          active,
          status,
          busy,
          create,
          unlock,
          lock,
          exportFile,
        },
      }}
    >
      {children}
      <SessionRestNotifier />
    </FitnessContext.Provider>
  );
}

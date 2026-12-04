import { createContext, useContext } from "react";
import type { FitnessState } from "../domain/training";
export const FitnessContext = createContext<{
  state: FitnessState;
  update: (change: (state: FitnessState) => FitnessState) => void;
  vault: {
    profiles: string[];
    active: string | null;
    status: string;
    busy: boolean;
    create: (pass: string) => Promise<void>;
    unlock: (id: string, pass: string) => Promise<void>;
    lock: () => Promise<void>;
    exportFile: () => Promise<void>;
  };
} | null>(null);
export function useFitness() {
  const context = useContext(FitnessContext);
  if (!context) throw new Error("FitnessProvider requerido");
  return context;
}

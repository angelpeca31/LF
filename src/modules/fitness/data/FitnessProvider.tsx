import { createContext, useContext, useState } from "react";
import type { ReactNode } from "react";
import type { FitnessState } from "../domain/training";
import { initialFitness } from "./fixtures";
const FitnessContext = createContext<{
  state: FitnessState;
  update: (change: (state: FitnessState) => FitnessState) => void;
} | null>(null);
export function FitnessProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(initialFitness);
  const update = (change: (state: FitnessState) => FitnessState) =>
    setState(change(state));
  return (
    <FitnessContext.Provider value={{ state, update }}>
      {children}
    </FitnessContext.Provider>
  );
}
export function useFitness() {
  const context = useContext(FitnessContext);
  if (!context) throw new Error("FitnessProvider requerido");
  return context;
}

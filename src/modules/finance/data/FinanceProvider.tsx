import { createContext, useContext, useState } from "react";
import type { ReactNode } from "react";
import type { FinanceState } from "../domain/ledger";
import { validateState } from "../domain/ledger";
import { initialFinance } from "./fixtures";
const FinanceContext = createContext<{
  state: FinanceState;
  commit: (next: FinanceState) => void;
} | null>(null);
export function FinanceProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(initialFinance);
  const commit = (next: FinanceState) => {
    validateState(next);
    setState(next);
  };
  return (
    <FinanceContext.Provider value={{ state, commit }}>
      {children}
    </FinanceContext.Provider>
  );
}
export function useFinance() {
  const context = useContext(FinanceContext);
  if (!context) throw new Error("FinanceProvider requerido");
  return context;
}

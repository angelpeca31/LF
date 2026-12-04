import { createContext, useContext, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { FinanceState } from "../domain/ledger";
import { validateState } from "../domain/ledger";
import { initialFinance, emptyFinance } from "./fixtures";
type Mode = "real" | "demo" | "legacy";
const FinanceContext = createContext<{
  state: FinanceState;
  realState: FinanceState;
  commit: (next: FinanceState) => void;
  mode: Mode;
  setMode: (mode: Mode) => void;
  hasLegacy: boolean;
} | null>(null);
export function FinanceProvider({ children }: { children: ReactNode }) {
  const [personal, setPersonal] = useState(emptyFinance);
  const legacy = useRef<FinanceState | null>(
    !personal.dataScope ? { ...personal, dataScope: "legacy" } : null,
  );
  const blank = useRef(emptyFinance());
  const [demo, setDemo] = useState(initialFinance),
    [mode, setMode] = useState<Mode>("real");
  const realState = personal.dataScope === "real" ? personal : blank.current;
  const state =
    mode === "demo"
      ? demo
      : mode === "legacy" && legacy.current
        ? legacy.current
        : realState;
  const commit = (next: FinanceState) => {
    if (mode === "legacy")
      throw new Error(
        "Los registros previos sin clasificar se conservan en consulta. Registra tus cuentas personales por separado.",
      );
    const owner = state.ownerId!;
    if (next.ownerId && next.ownerId !== owner)
      throw new Error("No se puede guardar información de otro propietario.");
    if (next.dataScope && next.dataScope !== state.dataScope)
      throw new Error(
        "No se pueden mezclar datos personales y de demostración.",
      );
    const scoped = {
      ...next,
      ownerId: owner,
      dataScope: mode,
      banks: next.banks.map((b) => ({ ...b, ownerId: b.ownerId ?? owner })),
      accounts: next.accounts.map((a) => ({
        ...a,
        ownerId: a.ownerId ?? owner,
      })),
    };
    validateState(scoped);
    if (mode === "demo") setDemo(scoped);
    else setPersonal(scoped);
  };
  return (
    <FinanceContext.Provider
      value={{
        state,
        realState,
        commit,
        mode,
        setMode,
        hasLegacy: !!legacy.current,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
}
export function useFinance() {
  const c = useContext(FinanceContext);
  if (!c) throw new Error("FinanceProvider requerido");
  return c;
}

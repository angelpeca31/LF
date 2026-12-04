import {
  balances,
  validateState,
  type FinanceState,
  type Account,
  type Bank,
} from "./ledger";
export function institutionSummary(state: FinanceState, bank: Bank) {
  const current = balances(state),
    all = state.accounts.filter((a) => a.bankId === bank.id);
  return {
    ...bank,
    accounts: all,
    visible: all.filter((a) => !a.hidden && !a.archived),
    debit: all
      .filter((a) => a.type === "debit")
      .reduce((n, a) => n + current[a.id], 0),
    types: [...new Set(all.map((a) => a.type))],
  };
}
export function creditDetails(state: FinanceState, a: Account) {
  const debt = balances(state)[a.id];
  return {
    debt,
    available: Math.max(0, a.limit - debt),
    utilization: a.limit > 0 ? debt / a.limit : null,
  };
}
export function registerBankAccounts(
  state: FinanceState,
  bank: Bank,
  accounts: Account[],
  goals: FinanceState["goals"] = [],
) {
  const next = {
    ...state,
    banks: state.banks.some((b) => b.id === bank.id)
      ? state.banks
      : [...state.banks, bank],
    accounts: [...state.accounts, ...accounts],
    goals: [...state.goals, ...goals],
  };
  validateState(next);
  return next;
}
export function setAccountFlags(
  state: FinanceState,
  id: string,
  flags: Pick<Partial<Account>, "hidden" | "archived" | "reminders">,
) {
  const next = {
    ...state,
    accounts: state.accounts.map((a) => (a.id === id ? { ...a, ...flags } : a)),
  };
  validateState(next);
  return next;
}

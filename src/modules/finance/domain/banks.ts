import { balances } from "./ledger";
import type { FinanceState } from "./ledger";
export function bankSummaries(state: FinanceState) {
  const current = balances(state);
  return state.banks
    .filter((bank) => bank.enabled)
    .map((bank) => {
      const accounts = state.accounts.filter(
        (account) => account.bankId === bank.id,
      );
      const assets = accounts
        .filter((account) => account.type !== "credit")
        .reduce((sum, account) => sum + current[account.id], 0);
      const debt = accounts
        .filter((account) => account.type === "credit")
        .reduce((sum, account) => sum + current[account.id], 0);
      return {
        ...bank,
        accounts: accounts.filter((account) => current[account.id] !== 0),
        assets,
        debt,
        net: assets - debt,
      };
    })
    .filter((bank) => bank.assets !== 0 || bank.debt !== 0);
}

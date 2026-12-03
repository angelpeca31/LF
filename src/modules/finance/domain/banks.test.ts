import { describe, expect, it } from "vitest";
import { bankSummaries } from "./banks";
import { initialFinance } from "../data/fixtures";
import { overview, validateState } from "./ledger";
describe("Resumen por banco", () => {
  it("agrupa débito y ahorro, y muestra la deuda por separado", () => {
    const state = initialFinance();
    const banks = bankSummaries(state);
    expect(banks).toHaveLength(2);
    expect(banks.find((bank) => bank.id === "aurora")).toMatchObject({
      assets: 3205000,
      debt: 0,
      net: 3205000,
    });
    expect(banks.find((bank) => bank.id === "norte")).toMatchObject({
      assets: 0,
      debt: 320000,
      net: -320000,
    });
  });
  it("oculta bancos deshabilitados sin quitar saldos de los totales", () => {
    const state = initialFinance();
    const before = overview(state);
    state.banks[0].enabled = false;
    expect(bankSummaries(state).some((bank) => bank.id === "aurora")).toBe(
      false,
    );
    expect(overview(state)).toEqual(before);
  });
  it("oculta bancos vacíos o con todas las cuentas en cero", () => {
    const state = initialFinance();
    state.movements = [];
    state.accounts.forEach((account) => (account.opening = 0));
    state.banks.forEach((bank) => (bank.enabled = true));
    expect(bankSummaries(state)).toEqual([]);
  });
  it("mantiene bancos con activos y deuda iguales aunque el neto sea cero", () => {
    const state = initialFinance();
    state.movements = [];
    state.accounts.forEach((account) => {
      account.bankId = "aurora";
      account.opening =
        account.type === "debit"
          ? 10000
          : account.type === "credit"
            ? 10000
            : 0;
    });
    expect(bankSummaries(state)).toHaveLength(1);
    expect(bankSummaries(state)[0]).toMatchObject({
      assets: 10000,
      debt: 10000,
      net: 0,
    });
    expect(bankSummaries(state)[0].accounts).toHaveLength(2);
  });
  it("rechaza cuentas sin banco y bancos duplicados", () => {
    const state = initialFinance();
    state.accounts[0].bankId = "unknown";
    expect(() => validateState(state)).toThrow(/banco existente/);
    state.accounts[0].bankId = "aurora";
    state.banks.push({ ...state.banks[0] });
    expect(() => validateState(state)).toThrow(/banco válido/);
  });
});

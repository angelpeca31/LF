import { describe, it, expect } from "vitest";
import {
  balances,
  validateState,
  monthlySummary,
  categorySpent,
  overview,
  upcomingDates,
  parseMoney,
} from "./ledger";
import type { FinanceState, Movement } from "./ledger";
function fixture(): FinanceState {
  return {
    banks: [{ id: "bank", name: "Banco de prueba", enabled: true }],
    accounts: [
      {
        id: "debit",
        bankId: "bank",
        name: "Débito",
        type: "debit",
        opening: 100000,
        limit: 0,
        reference: 200000,
        cutDay: 1,
        payDay: 1,
      },
      {
        id: "credit",
        bankId: "bank",
        name: "Crédito",
        type: "credit",
        opening: 20000,
        limit: 50000,
        reference: 0,
        cutDay: 31,
        payDay: 30,
      },
      {
        id: "saving",
        bankId: "bank",
        name: "Ahorro",
        type: "savings",
        opening: 50000,
        limit: 0,
        reference: 0,
        cutDay: 1,
        payDay: 1,
      },
    ],
    movements: [],
    budgets: [],
    goals: [],
  };
}
function movement(overrides: Partial<Movement> = {}): Movement {
  return {
    id: "one",
    type: "expense",
    accountId: "debit",
    amount: 1000,
    category: "Hogar",
    date: "2026-12-01",
    note: "Prueba",
    ...overrides,
  };
}
describe("Importes en centavos", () => {
  it("evita errores binarios con importes decimales", () => {
    expect(parseMoney("0.10") + parseMoney("0.20")).toBe(30);
    expect(parseMoney("123.4")).toBe(12340);
  });
  it.each(["-1", "0.001", "NaN", "1e5", "", "1,000", "1000000000"])(
    "rechaza el importe %s",
    (value) => expect(() => parseMoney(value)).toThrow(),
  );
});
describe("Libro de movimientos", () => {
  it("suma ingresos y resta gastos en activos", () => {
    const state = fixture();
    state.movements = [
      movement({ type: "income", amount: 2000 }),
      movement({ id: "two", amount: 500 }),
    ];
    validateState(state, "2026-12-03");
    expect(balances(state).debit).toBe(101500);
  });
  it("cargar a crédito aumenta deuda y pagarla reduce débito y deuda", () => {
    const state = fixture();
    state.movements = [
      movement({ accountId: "credit", amount: 5000 }),
      movement({
        id: "two",
        type: "transfer",
        destinationId: "credit",
        amount: 10000,
      }),
    ];
    validateState(state, "2026-12-03");
    expect(balances(state)).toEqual({
      debit: 90000,
      credit: 15000,
      saving: 50000,
    });
  });
  it("las transferencias conservan activos y no se cuentan como ingresos o gastos", () => {
    const state = fixture();
    state.movements = [
      movement({ type: "transfer", destinationId: "saving", amount: 10000 }),
    ];
    validateState(state, "2026-12-03");
    expect(balances(state)).toEqual({
      debit: 90000,
      credit: 20000,
      saving: 60000,
    });
    expect(monthlySummary(state, "2026-12")).toEqual({
      income: 0,
      expense: 0,
      net: 0,
    });
  });
  it("el gasto con tarjeta se cuenta una sola vez, al comprar", () => {
    const state = fixture();
    state.movements = [
      movement({ accountId: "credit", amount: 5000, category: "Alimentación" }),
      movement({
        id: "two",
        type: "transfer",
        destinationId: "credit",
        amount: 5000,
      }),
    ];
    expect(monthlySummary(state, "2026-12").expense).toBe(5000);
    expect(categorySpent(state, "2026-12", "Alimentación")).toBe(5000);
  });
  it("rechaza saldo insuficiente, límite excedido y pago excesivo", () => {
    for (const item of [
      movement({ amount: 100001 }),
      movement({ accountId: "credit", amount: 30001 }),
      movement({ type: "transfer", destinationId: "credit", amount: 20001 }),
    ]) {
      const state = fixture();
      state.movements = [item];
      expect(() => validateState(state, "2026-12-03")).toThrow();
    }
  });
  it("rechaza transferir a sí mismo, adelantos de crédito e ingreso a crédito", () => {
    for (const item of [
      movement({ type: "transfer", destinationId: "debit" }),
      movement({
        type: "transfer",
        accountId: "credit",
        destinationId: "debit",
      }),
      movement({ type: "income", accountId: "credit" }),
    ]) {
      const state = fixture();
      state.movements = [item];
      expect(() => validateState(state, "2026-12-03")).toThrow();
    }
  });
  it("valida el historial cronológico aunque la captura esté desordenada", () => {
    const state = fixture();
    state.accounts[0].opening = 0;
    state.movements = [
      movement({
        id: "late",
        type: "income",
        date: "2026-12-02",
        amount: 5000,
      }),
      movement({ date: "2026-12-01", amount: 1000 }),
    ];
    expect(() => validateState(state, "2026-12-03")).toThrow(/insuficiente/);
  });
  it("impide eliminar un ingreso que financia un movimiento posterior", () => {
    const state = fixture();
    state.accounts[0].opening = 0;
    state.movements = [
      movement({ type: "income", amount: 5000 }),
      movement({ id: "two", amount: 3000, date: "2026-12-02" }),
    ];
    expect(() => validateState(state, "2026-12-03")).not.toThrow();
    state.movements = state.movements.slice(1);
    expect(() => validateState(state, "2026-12-03")).toThrow(/insuficiente/);
  });
  it("editar y eliminar recalcula sin aplicar importes dos veces", () => {
    const state = fixture();
    state.movements = [movement()];
    expect(balances(state).debit).toBe(99000);
    state.movements = [movement({ amount: 2000 })];
    expect(balances(state).debit).toBe(98000);
    state.movements = [];
    expect(balances(state).debit).toBe(100000);
  });
  it.each(["2026-02-30", "2026-13-01", "2026-12-04"])(
    "rechaza fecha inválida o futura %s",
    (date) => {
      const state = fixture();
      state.movements = [movement({ date })];
      expect(() => validateState(state, "2026-12-03")).toThrow(/fecha/);
    },
  );
  it("rechaza importes cero, negativos o fracciones de centavo", () => {
    for (const amount of [0, -100, 1.5]) {
      const state = fixture();
      state.movements = [movement({ amount })];
      expect(() => validateState(state, "2026-12-03")).toThrow();
    }
  });
  it("separa correctamente periodos y excluye saldos iniciales", () => {
    const state = fixture();
    state.movements = [
      movement(),
      movement({ id: "two", type: "income", date: "2026-11-30", amount: 5000 }),
    ];
    expect(monthlySummary(state, "2026-12")).toEqual({
      income: 0,
      expense: 1000,
      net: -1000,
    });
  });
});
describe("Presupuestos, metas y fechas", () => {
  it("admite exceder un presupuesto y reporta el gasto completo", () => {
    const state = fixture();
    state.budgets = [
      { id: "b", category: "Hogar", month: "2026-12", amount: 500 },
    ];
    state.movements = [movement()];
    expect(() => validateState(state, "2026-12-03")).not.toThrow();
    expect(categorySpent(state, "2026-12", "Hogar")).toBe(1000);
  });
  it("rechaza presupuestos duplicados por categoría y mes", () => {
    const state = fixture();
    state.budgets = [
      { id: "a", category: "Hogar", month: "2026-12", amount: 100 },
      { id: "b", category: "Hogar", month: "2026-12", amount: 200 },
    ];
    expect(() => validateState(state)).toThrow(/Ya existe/);
  });
  it("no duplica avance de metas ni usa cuentas de crédito", () => {
    const state = fixture();
    state.goals = [
      { id: "goal", accountId: "saving", name: "Meta", target: 100000 },
    ];
    expect(overview(state)).toMatchObject({
      savings: 50000,
      goalSaved: 50000,
      target: 100000,
    });
    state.goals.push({
      id: "two",
      accountId: "saving",
      name: "Otra",
      target: 100000,
    });
    expect(() => validateState(state)).toThrow(/una sola meta/);
    state.goals = [
      { id: "two", accountId: "credit", name: "Otra", target: 100000 },
    ];
    expect(() => validateState(state)).toThrow(/cuenta de ahorro/);
  });
  it("ajusta días 30 y 31 al último día de febrero", () => {
    const dates = upcomingDates(fixture(), "2027-02-01");
    expect(dates.map((item) => item.date)).toEqual([
      "2027-02-28",
      "2027-02-28",
    ]);
  });
  it("incluye el día actual y cambia de año cuando corresponde", () => {
    expect(
      upcomingDates(fixture(), "2026-12-31").map((item) => item.date),
    ).toEqual(["2026-12-31", "2027-01-30"]);
  });
  it("valida límite y deuda inicial de crédito", () => {
    const state = fixture();
    state.accounts[1].limit = 10000;
    expect(() => validateState(state)).toThrow(/deuda inicial/);
  });
});

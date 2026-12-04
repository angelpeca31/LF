import type { FinanceState } from "../domain/ledger";
import { today } from "../domain/ledger";
export function initialFinance(): FinanceState {
  const date = today();
  return {
    dataScope: "demo",
    ownerId: "lifeos-demo",
    banks: [
      { id: "aurora", name: "Banco Aurora · ejemplo", enabled: true },
      { id: "norte", name: "Banco Norte · ejemplo", enabled: true },
      { id: "horizonte", name: "Banco Horizonte · ejemplo", enabled: false },
    ],
    accounts: [
      {
        id: "daily",
        bankId: "aurora",
        name: "Cuenta del día a día",
        type: "debit",
        opening: 1250000,
        limit: 0,
        reference: 2000000,
        cutDay: 1,
        payDay: 1,
      },
      {
        id: "card",
        bankId: "norte",
        name: "Tarjeta de ejemplo",
        type: "credit",
        opening: 300000,
        limit: 1500000,
        reference: 0,
        cutDay: 10,
        payDay: 25,
      },
      {
        id: "saving",
        bankId: "aurora",
        name: "Fondo de tranquilidad",
        type: "savings",
        opening: 1800000,
        limit: 0,
        reference: 0,
        cutDay: 1,
        payDay: 1,
      },
    ],
    movements: [
      {
        id: "sample-income",
        type: "income",
        accountId: "daily",
        amount: 200000,
        category: "Otros",
        date,
        note: "Ingreso de demostración",
      },
      {
        id: "sample-food",
        type: "expense",
        accountId: "daily",
        amount: 45000,
        category: "Alimentación",
        date,
        note: "Despensa de ejemplo",
      },
      {
        id: "sample-card",
        type: "expense",
        accountId: "card",
        amount: 20000,
        category: "Transporte",
        date,
        note: "Transporte de ejemplo",
      },
    ],
    budgets: [
      {
        id: "food-budget",
        category: "Alimentación",
        month: date.slice(0, 7),
        amount: 300000,
      },
      {
        id: "transport-budget",
        category: "Transporte",
        month: date.slice(0, 7),
        amount: 150000,
      },
    ],
    goals: [
      {
        id: "peace-goal",
        accountId: "saving",
        name: "Fondo de tranquilidad",
        target: 3000000,
      },
    ],
  };
}

export function emptyFinance(
  ownerId: string = crypto.randomUUID(),
): FinanceState {
  return {
    ownerId,
    dataScope: "real",
    banks: [],
    accounts: [],
    movements: [],
    budgets: [],
    goals: [],
  };
}

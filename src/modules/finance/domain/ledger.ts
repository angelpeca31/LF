export type AccountType = "debit" | "credit" | "savings";
export type Category =
  "Alimentación" | "Transporte" | "Salud" | "Ocio" | "Hogar" | "Otros";
export const categories: Category[] = [
  "Alimentación",
  "Transporte",
  "Salud",
  "Ocio",
  "Hogar",
  "Otros",
];
export interface Account {
  id: string;
  bankId: string;
  name: string;
  type: AccountType;
  opening: number;
  limit: number;
  reference: number;
  cutDay: number;
  payDay: number;
  ownerId?: string;
  last4?: string;
  hidden?: boolean;
  archived?: boolean;
  reminders?: boolean;
}
export interface Movement {
  id: string;
  type: "income" | "expense" | "transfer";
  accountId: string;
  destinationId?: string;
  amount: number;
  category: Category;
  date: string;
  note: string;
}
export interface Budget {
  id: string;
  category: Category;
  month: string;
  amount: number;
}
export interface Goal {
  id: string;
  accountId: string;
  name: string;
  target: number;
}
export interface FinanceState {
  ownerId?: string;
  dataScope?: "real" | "demo" | "legacy";
  banks: Bank[];
  accounts: Account[];
  movements: Movement[];
  budgets: Budget[];
  goals: Goal[];
}
export interface Bank {
  id: string;
  name: string;
  enabled: boolean;
  institutionId?: string;
  color?: string;
  ownerId?: string;
}
export function today() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Mexico_City",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
export function money(cents: number) {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
  }).format(cents / 100);
}
export function parseMoney(value: string) {
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(value.trim()))
    throw new Error(
      "Usa un importe válido con hasta dos decimales (máximo 999,999,999.99).",
    );
  const [whole, part = ""] = value.trim().split(".");
  return Number(whole) * 100 + Number(part.padEnd(2, "0"));
}
function validDate(value: string) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}
export function balances(state: FinanceState) {
  const result: Record<string, number> = Object.fromEntries(
    state.accounts.map((account) => [account.id, account.opening]),
  );
  const accountMap = new Map(
    state.accounts.map((account) => [account.id, account]),
  );
  for (const movement of state.movements) {
    const source = accountMap.get(movement.accountId);
    if (!source) continue;
    if (movement.type === "income") result[source.id] += movement.amount;
    if (movement.type === "expense")
      result[source.id] +=
        source.type === "credit" ? movement.amount : -movement.amount;
    if (movement.type === "transfer") {
      result[source.id] -= movement.amount;
      const destination = accountMap.get(movement.destinationId!);
      if (destination)
        result[destination.id] +=
          destination.type === "credit" ? -movement.amount : movement.amount;
    }
  }
  return result;
}
export function validateState(state: FinanceState, date = today()): void {
  const bankIds = new Set<string>();
  for (const bank of state.banks) {
    if (state.ownerId && bank.ownerId && bank.ownerId !== state.ownerId)
      throw new Error("El banco pertenece a otro propietario.");
    if (
      !bank.id ||
      bankIds.has(bank.id) ||
      !bank.name.trim() ||
      bank.name.length > 40 ||
      typeof bank.enabled !== "boolean"
    )
      throw new Error(
        "Define un banco válido, con nombre de hasta 40 caracteres.",
      );
    bankIds.add(bank.id);
  }
  const ids = new Set<string>();
  for (const account of state.accounts) {
    if (state.ownerId && account.ownerId && account.ownerId !== state.ownerId)
      throw new Error("La cuenta pertenece a otro propietario.");
    if (account.last4 && !/^\d{4}$/.test(account.last4))
      throw new Error("Registra únicamente los últimos cuatro dígitos.");
    if (!bankIds.has(account.bankId))
      throw new Error("Cada cuenta debe pertenecer a un banco existente.");
    if (ids.has(account.id) || !account.id)
      throw new Error("Identificador de cuenta duplicado.");
    ids.add(account.id);
    if (!account.name.trim() || account.name.length > 40)
      throw new Error("La cuenta necesita un nombre de hasta 40 caracteres.");
    if (!["debit", "credit", "savings"].includes(account.type))
      throw new Error("Tipo de cuenta inválido.");
    for (const amount of [account.opening, account.limit, account.reference])
      if (!Number.isSafeInteger(amount) || amount < 0)
        throw new Error("Los importes de cuenta deben ser positivos o cero.");
    if (
      account.type === "credit" &&
      (account.limit <= 0 || account.opening > account.limit)
    )
      throw new Error("El límite debe ser positivo y cubrir la deuda inicial.");
    // Referencia opcional: cero implica que no existe base para un porcentaje.
    if (
      account.type === "credit" &&
      [account.cutDay, account.payDay].some(
        (day) => !Number.isInteger(day) || day < 1 || day > 31,
      )
    )
      throw new Error("Los días de corte y pago deben estar entre 1 y 31.");
  }
  const running = { ...state, movements: [] as Movement[] };
  const movementIds = new Set<string>();
  // Orden estable: una edición conserva la posición original para movimientos del mismo día.
  const ordered = [...state.movements].sort((a, b) =>
    a.date.localeCompare(b.date),
  );
  for (const movement of ordered) {
    if (movementIds.has(movement.id))
      throw new Error("Identificador de movimiento duplicado.");
    movementIds.add(movement.id);
    if (
      !["income", "expense", "transfer"].includes(movement.type) ||
      !categories.includes(movement.category)
    )
      throw new Error("Tipo o categoría inválidos.");
    if (!Number.isSafeInteger(movement.amount) || movement.amount <= 0)
      throw new Error("El importe debe ser mayor a cero.");
    if (!validDate(movement.date) || movement.date > date)
      throw new Error("Elige una fecha válida que no sea futura.");
    if (!movement.note.trim() || movement.note.length > 80)
      throw new Error("El concepto necesita entre 1 y 80 caracteres.");
    const source = state.accounts.find(
      (account) => account.id === movement.accountId,
    );
    if (!source) throw new Error("Selecciona una cuenta existente.");
    if (movement.type === "income" && source.type === "credit")
      throw new Error(
        "Para pagar una tarjeta utiliza una transferencia desde débito o ahorro.",
      );
    if (movement.type === "transfer") {
      const destination = state.accounts.find(
        (account) => account.id === movement.destinationId,
      );
      if (!destination || source.id === destination.id)
        throw new Error("Selecciona una cuenta de destino diferente.");
      if (source.type === "credit")
        throw new Error(
          "No se permiten transferencias desde crédito en esta fase.",
        );
    }
    running.movements.push(movement);
    const current = balances(running);
    for (const account of state.accounts) {
      if (!Number.isSafeInteger(current[account.id]))
        throw new Error("El saldo supera el rango de cálculo admitido.");
      if (current[account.id] < 0)
        throw new Error(
          `La operación deja saldo insuficiente o paga de más en «${account.name}». Revisa también los movimientos posteriores.`,
        );
      if (account.type === "credit" && current[account.id] > account.limit)
        throw new Error(`Se supera el límite de «${account.name}».`);
    }
  }
  const budgetKeys = new Set<string>();
  for (const budget of state.budgets) {
    const key = `${budget.month}:${budget.category}`;
    if (
      !/^\d{4}-(0[1-9]|1[0-2])$/.test(budget.month) ||
      !categories.includes(budget.category) ||
      !Number.isSafeInteger(budget.amount) ||
      budget.amount <= 0
    )
      throw new Error(
        "Define un mes, categoría e importe de presupuesto válidos.",
      );
    if (budgetKeys.has(key))
      throw new Error(
        "Ya existe un presupuesto para esa categoría y mes. Edítalo en su tarjeta.",
      );
    budgetKeys.add(key);
  }
  const goalAccounts = new Set<string>();
  for (const goal of state.goals) {
    if (
      !state.accounts.some(
        (account) =>
          account.id === goal.accountId && account.type === "savings",
      )
    )
      throw new Error("La meta necesita una cuenta de ahorro.");
    if (
      !goal.name.trim() ||
      goal.name.length > 40 ||
      !Number.isSafeInteger(goal.target) ||
      goal.target <= 0
    )
      throw new Error("Define un nombre y una meta mayor a cero.");
    if (goalAccounts.has(goal.accountId))
      throw new Error(
        "Cada cuenta de ahorro puede tener una sola meta para evitar duplicar el avance.",
      );
    goalAccounts.add(goal.accountId);
  }
}
export function monthlySummary(state: FinanceState, month: string) {
  const selected = state.movements.filter((item) =>
    item.date.startsWith(month),
  );
  const income = selected
    .filter((item) => item.type === "income")
    .reduce((sum, item) => sum + item.amount, 0);
  const expense = selected
    .filter((item) => item.type === "expense")
    .reduce((sum, item) => sum + item.amount, 0);
  return { income, expense, net: income - expense };
}
export function categorySpent(
  state: FinanceState,
  month: string,
  category: Category,
) {
  return state.movements
    .filter(
      (item) =>
        item.type === "expense" &&
        item.date.startsWith(month) &&
        item.category === category,
    )
    .reduce((sum, item) => sum + item.amount, 0);
}
export function overview(state: FinanceState) {
  const current = balances(state);
  const sum = (type: AccountType) =>
    state.accounts
      .filter((item) => item.type === type)
      .reduce((total, item) => total + current[item.id], 0);
  return {
    debit: sum("debit"),
    credit: sum("credit"),
    savings: sum("savings"),
    limit: state.accounts
      .filter((item) => item.type === "credit")
      .reduce((sum, item) => sum + item.limit, 0),
    reference: state.accounts
      .filter((item) => item.type === "debit")
      .reduce((sum, item) => sum + item.reference, 0),
    target: state.goals.reduce((sum, item) => sum + item.target, 0),
    goalSaved: state.goals.reduce(
      (sum, item) => sum + current[item.accountId],
      0,
    ),
  };
}
export function upcomingDates(state: FinanceState, from = today()) {
  const [year, month, day] = from.split("-").map(Number);
  function next(dayOfMonth: number) {
    let y = year,
      m = month - 1;
    let actual = Math.min(dayOfMonth, new Date(y, m + 1, 0).getDate());
    if (actual < day) {
      m++;
      if (m > 11) {
        m = 0;
        y++;
      }
      actual = Math.min(dayOfMonth, new Date(y, m + 1, 0).getDate());
    }
    return `${y}-${String(m + 1).padStart(2, "0")}-${String(actual).padStart(2, "0")}`;
  }
  return state.accounts
    .filter(
      (item) =>
        item.type === "credit" && !item.archived && item.reminders !== false,
    )
    .flatMap((item) => [
      {
        id: `${item.id}-cut`,
        account: item.name,
        kind: "Corte" as const,
        date: next(item.cutDay),
      },
      {
        id: `${item.id}-pay`,
        account: item.name,
        kind: "Pago" as const,
        date: next(item.payDay),
      },
    ])
    .sort((a, b) => a.date.localeCompare(b.date));
}

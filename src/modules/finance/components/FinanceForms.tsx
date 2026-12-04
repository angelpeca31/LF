import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { useFinance } from "../data/FinanceProvider";
import { categories, parseMoney, today } from "../domain/ledger";
import type {
  Account,
  AccountType,
  Budget,
  FinanceState,
  Goal,
  Movement,
} from "../domain/ledger";
function useSave(onClose: () => void) {
  const { state, commit } = useFinance();
  const [error, setError] = useState("");
  function save(
    event: FormEvent<HTMLFormElement>,
    change: (values: FormData) => FinanceState,
  ) {
    event.preventDefault();
    try {
      commit(change(new FormData(event.currentTarget)));
      onClose();
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "No se pudo guardar el cambio.",
      );
    }
  }
  return { state, error, save };
}
function value(data: FormData, key: string) {
  return String(data.get(key) ?? "");
}
function replace<T extends { id: string }>(items: T[], item: T) {
  return items.some((previous) => previous.id === item.id)
    ? items.map((previous) => (previous.id === item.id ? item : previous))
    : [...items, item];
}
function FormEnd({
  error,
  children = "Guardar",
}: {
  error: string;
  children?: ReactNode;
}) {
  return (
    <>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button className="primary-button" type="submit">
        {children}
      </button>
    </>
  );
}
export function AccountForm({
  account,
  onClose,
}: {
  account?: Account;
  onClose: () => void;
}) {
  const { state, error, save } = useSave(onClose);
  const [type, setType] = useState<AccountType>(account?.type ?? "debit");
  return (
    <form
      onSubmit={(event) =>
        save(event, (data) => {
          const item: Account = {
            ...account,
            id: account?.id ?? crypto.randomUUID(),
            bankId: value(data, "bank"),
            name: value(data, "name").trim(),
            type,
            opening: parseMoney(value(data, "opening")),
            limit: type === "credit" ? parseMoney(value(data, "limit")) : 0,
            reference:
              type === "debit" && value(data, "reference")
                ? parseMoney(value(data, "reference"))
                : 0,
            cutDay: type === "credit" ? Number(value(data, "cutDay")) : 1,
            payDay: type === "credit" ? Number(value(data, "payDay")) : 1,
            last4: value(data, "last4") || undefined,
            ownerId: account?.ownerId ?? state.ownerId,
          };
          return { ...state, accounts: replace(state.accounts, item) };
        })
      }
    >
      <label>
        Banco
        <select
          name="bank"
          required
          defaultValue={
            account?.bankId ??
            state.banks.find((bank) => bank.enabled)?.id ??
            ""
          }
        >
          <option value="" disabled>
            Selecciona un banco
          </option>
          {state.banks.map((bank) => (
            <option value={bank.id} key={bank.id}>
              {bank.name}
              {!bank.enabled ? " · oculto del resumen" : ""}
            </option>
          ))}
        </select>
      </label>
      <label>
        Nombre de la cuenta
        <input
          name="name"
          required
          maxLength={40}
          defaultValue={account?.name}
          placeholder="Ej. Cuenta principal"
          autoComplete="off"
        />
      </label>
      <label>
        Tipo de cuenta
        <select
          value={type}
          disabled={!!account}
          onChange={(event) => setType(event.target.value as AccountType)}
        >
          <option value="debit">Débito</option>
          <option value="credit">Crédito</option>
          <option value="savings">Ahorro</option>
        </select>
      </label>
      <label>
        Últimos cuatro dígitos (opcional)
        <input
          name="last4"
          inputMode="numeric"
          pattern="[0-9]{4}"
          minLength={4}
          maxLength={4}
          autoComplete="off"
          defaultValue={account?.last4}
        />
      </label>
      <label>
        {type === "credit" ? "Deuda inicial (MXN)" : "Saldo inicial (MXN)"}
        <input
          name="opening"
          type="number"
          min="0"
          max="999999999.99"
          step="0.01"
          required
          defaultValue={((account?.opening ?? 0) / 100).toFixed(2)}
        />
      </label>
      <p className="fine-print">
        El saldo inicial es anterior a todos los movimientos. Editarlo recalcula
        y valida el historial completo. No es un ingreso del mes.
      </p>
      {type === "credit" ? (
        <>
          <label>
            Límite de crédito (MXN)
            <input
              name="limit"
              type="number"
              min="0.01"
              max="999999999.99"
              step="0.01"
              required
              defaultValue={((account?.limit ?? 1500000) / 100).toFixed(2)}
            />
          </label>
          <div className="form-columns">
            <label>
              Día de corte
              <input
                name="cutDay"
                type="number"
                min="1"
                max="31"
                step="1"
                required
                defaultValue={account?.cutDay ?? 10}
              />
            </label>
            <label>
              Día de pago
              <input
                name="payDay"
                type="number"
                min="1"
                max="31"
                step="1"
                required
                defaultValue={account?.payDay ?? 25}
              />
            </label>
          </div>
          <p className="fine-print">
            Recordatorios mensuales independientes. Si un mes tiene menos días
            se usa su último día. No se generan estados de cuenta.
          </p>
        </>
      ) : type === "debit" ? (
        <label>
          Referencia de liquidez (MXN, opcional)
          <input
            name="reference"
            type="number"
            min="0.01"
            max="999999999.99"
            step="0.01"

            defaultValue={
              account?.reference ? (account.reference / 100).toFixed(2) : ""
            }
          />
          <small>
            Referencia visual para la barra de Inicio; no limita el saldo.
          </small>
        </label>
      ) : (
        <p className="fine-print">
          Podrás asociar esta cuenta a una meta de ahorro.
        </p>
      )}
      <FormEnd error={error}>
        {account ? "Guardar cuenta" : "Crear cuenta"}
      </FormEnd>
    </form>
  );
}
export function MovementForm({
  movement,
  onClose,
}: {
  movement?: Movement;
  onClose: () => void;
}) {
  const { state, error, save } = useSave(onClose);
  const [type, setType] = useState<Movement["type"]>(
    movement?.type ?? "expense",
  );
  const [source, setSource] = useState(
    movement?.accountId ??
      state.accounts.find((item) => item.type !== "credit")?.id ??
      state.accounts[0]?.id ??
      "",
  );
  const allowed = state.accounts.filter(
    (account) => type === "expense" || account.type !== "credit",
  );
  return (
    <form
      onSubmit={(event) =>
        save(event, (data) => {
          const item: Movement = {
            id: movement?.id ?? crypto.randomUUID(),
            type,
            accountId: source,
            destinationId:
              type === "transfer" ? value(data, "destination") : undefined,
            amount: parseMoney(value(data, "amount")),
            category:
              type === "expense"
                ? (value(data, "category") as Movement["category"])
                : "Otros",
            date: value(data, "date"),
            note: value(data, "note").trim(),
          };
          return { ...state, movements: replace(state.movements, item) };
        })
      }
    >
      <label>
        Tipo de movimiento
        <select
          value={type}
          onChange={(event) => {
            const next = event.target.value as Movement["type"];
            setType(next);
            if (
              next !== "expense" &&
              state.accounts.find((item) => item.id === source)?.type ===
                "credit"
            )
              setSource(
                state.accounts.find((item) => item.type !== "credit")?.id ?? "",
              );
          }}
        >
          <option value="expense">Gasto</option>
          <option value="income">Ingreso</option>
          <option value="transfer">Transferencia / pago de tarjeta</option>
        </select>
      </label>
      <label>
        {type === "transfer" ? "Cuenta de origen" : "Cuenta"}
        <select
          required
          value={source}
          onChange={(event) => setSource(event.target.value)}
        >
          <option value="" disabled>
            Selecciona una cuenta
          </option>
          {allowed.map((account) => (
            <option key={account.id} value={account.id}>
              {account.name}
              {account.type === "credit" ? " · crédito" : ""}
            </option>
          ))}
        </select>
      </label>
      {type === "transfer" && (
        <label>
          Cuenta de destino
          <select
            name="destination"
            required
            defaultValue={movement?.destinationId ?? ""}
          >
            <option value="" disabled>
              Selecciona destino
            </option>
            {state.accounts
              .filter((account) => account.id !== source)
              .map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                  {account.type === "credit" ? " · pago de deuda" : ""}
                </option>
              ))}
          </select>
        </label>
      )}
      <div className="form-columns">
        <label>
          Importe (MXN)
          <input
            type="number"
            name="amount"
            min="0.01"
            max="999999999.99"
            step="0.01"
            required
            defaultValue={movement ? (movement.amount / 100).toFixed(2) : ""}
          />
        </label>
        <label>
          Fecha
          <input
            type="date"
            name="date"
            max={today()}
            required
            defaultValue={movement?.date ?? today()}
          />
        </label>
      </div>
      {type === "expense" && (
        <label>
          Categoría
          <select name="category" defaultValue={movement?.category ?? "Otros"}>
            {categories.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
        </label>
      )}
      <label>
        Concepto
        <input
          name="note"
          maxLength={80}
          required
          defaultValue={movement?.note}
          placeholder="Ej. Compra de demostración"
          autoComplete="off"
        />
      </label>
      <p className="fine-print">
        {type === "transfer"
          ? "Mover dinero entre cuentas y pagar una tarjeta no suma ingresos ni gastos. No se admiten adelantos desde crédito ni pagos superiores a la deuda."
          : "Un gasto con crédito aumenta la deuda; un ingreso solo se registra en débito o ahorro."}{" "}
        No se ejecuta ninguna operación bancaria.
      </p>
      <FormEnd error={error}>
        {movement ? "Guardar movimiento" : "Registrar ejemplo"}
      </FormEnd>
    </form>
  );
}
export function BudgetForm({
  budget,
  month,
  onClose,
}: {
  budget?: Budget;
  month: string;
  onClose: () => void;
}) {
  const { state, error, save } = useSave(onClose);
  return (
    <form
      onSubmit={(event) =>
        save(event, (data) => {
          const item: Budget = {
            id: budget?.id ?? crypto.randomUUID(),
            month: value(data, "month"),
            category: value(data, "category") as Budget["category"],
            amount: parseMoney(value(data, "amount")),
          };
          return { ...state, budgets: replace(state.budgets, item) };
        })
      }
    >
      <label>
        Mes
        <input
          name="month"
          type="month"
          required
          defaultValue={budget?.month ?? month}
        />
      </label>
      <label>
        Categoría
        <select
          name="category"
          defaultValue={budget?.category ?? categories[0]}
        >
          {categories.map((category) => (
            <option key={category}>{category}</option>
          ))}
        </select>
      </label>
      <label>
        Límite mensual (MXN)
        <input
          name="amount"
          type="number"
          min="0.01"
          max="999999999.99"
          step="0.01"
          required
          defaultValue={budget ? (budget.amount / 100).toFixed(2) : ""}
        />
      </label>
      <p className="fine-print">
        Incluye gastos de débito, ahorro y crédito. No incluye transferencias ni
        pagos de tarjeta.
      </p>
      <FormEnd error={error}>Guardar presupuesto</FormEnd>
    </form>
  );
}
export function GoalForm({
  goal,
  accountId,
  onClose,
}: {
  goal?: Goal;
  accountId?: string;
  onClose: () => void;
}) {
  const { state, error, save } = useSave(onClose);
  const available = state.accounts.filter(
    (account) =>
      account.type === "savings" &&
      !state.goals.some(
        (item) => item.accountId === account.id && item.id !== goal?.id,
      ),
  );
  return (
    <form
      onSubmit={(event) =>
        save(event, (data) => {
          const item: Goal = {
            id: goal?.id ?? crypto.randomUUID(),
            name: value(data, "name").trim(),
            accountId: value(data, "account"),
            target: parseMoney(value(data, "target")),
          };
          return { ...state, goals: replace(state.goals, item) };
        })
      }
    >
      <label>
        Nombre de la meta
        <input
          name="name"
          maxLength={40}
          required
          defaultValue={goal?.name}
          placeholder="Ej. Fondo de ejemplo"
          autoComplete="off"
        />
      </label>
      <label>
        Cuenta de ahorro
        <select
          name="account"
          required
          defaultValue={goal?.accountId ?? accountId ?? ""}
        >
          <option value="" disabled>
            Selecciona una cuenta
          </option>
          {available.map((account) => (
            <option key={account.id} value={account.id}>
              {account.name}
            </option>
          ))}
        </select>
      </label>
      {!available.length && (
        <p className="notice">
          Crea una cuenta de ahorro sin meta para continuar.
        </p>
      )}
      <label>
        Objetivo (MXN)
        <input
          name="target"
          type="number"
          min="0.01"
          max="999999999.99"
          step="0.01"
          required
          defaultValue={goal ? (goal.target / 100).toFixed(2) : ""}
        />
      </label>
      <p className="fine-print">
        El avance es el saldo actual de la cuenta asociada. Una meta por cuenta.
        Para aportar, registra una transferencia hacia esa cuenta.
      </p>
      <FormEnd error={error}>Guardar meta</FormEnd>
    </form>
  );
}

import { useState } from "react";
import {
  PageHeading,
  Panel,
  Progress,
  Dialog,
} from "../../shared/components/Dashboard";
import { Icon } from "../../shared/components/Icon";
import { useFinance } from "./data/FinanceProvider";
import {
  balances,
  overview,
  monthlySummary,
  categorySpent,
  categories,
  money,
  today,
} from "./domain/ledger";
import type {
  Account,
  Budget,
  Goal,
  Movement,
  FinanceState,
} from "./domain/ledger";
import {
  AccountForm,
  MovementForm,
  BudgetForm,
  GoalForm,
} from "./components/FinanceForms";
import { FinanceDates } from "./components/FinanceDates";
import { BankOverview } from "./components/BankOverview";
import { ExpenseChart } from "./components/ExpenseChart";
import "./finance.css";
type Modal =
  | { type: "account"; item?: Account }
  | { type: "movement"; item?: Movement }
  | { type: "budget"; item?: Budget }
  | { type: "goal"; item?: Goal }
  | {
      type: "delete";
      collection: "accounts" | "movements" | "budgets" | "goals";
      id: string;
      name: string;
    };

const movementLabels = {
  income: "Ingreso",
  expense: "Gasto",
  transfer: "Transferencia",
};
export function FinancePage() {
  const { state, commit, mode, setMode, hasLegacy } = useFinance();
  const [modal, setModal] = useState<Modal | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [month, setMonth] = useState(today().slice(0, 7));
  const [type, setType] = useState("all");
  const [category, setCategory] = useState("all");
  const [accountFilter, setAccountFilter] = useState("all");
  const current = balances(state),
    summary = overview(state),
    monthly = monthlySummary(state, month);
  const filtered = state.movements
    .filter(
      (item) =>
        item.date.startsWith(month) &&
        (type === "all" || item.type === type) &&
        (category === "all" ||
          (item.type === "expense" && item.category === category)) &&
        (accountFilter === "all" ||
          item.accountId === accountFilter ||
          item.destinationId === accountFilter),
    )
    .map((item, index) => ({ item, index }))
    .sort((a, b) => b.item.date.localeCompare(a.item.date) || b.index - a.index)
    .map(({ item }) => item);
  function open(value: Modal) {
    setError("");
    setNotice("");
    setModal(value);
  }
  function saved() {
    setModal(null);
    setNotice("Cambio guardado en este espacio temporal.");
  }
  function remove() {
    if (modal?.type !== "delete") return;
    try {
      if (
        modal.collection === "accounts" &&
        (state.movements.some(
          (item) =>
            item.accountId === modal.id || item.destinationId === modal.id,
        ) ||
          state.goals.some((item) => item.accountId === modal.id))
      )
        throw new Error(
          "Esta cuenta tiene movimientos o una meta vinculada. Archívala para conservar su historial.",
        );
      const next = {
        ...state,
        [modal.collection]: state[modal.collection].filter(
          (item) => item.id !== modal.id,
        ),
      } as FinanceState;
      commit(next);
      saved();
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "No se pudo eliminar.",
      );
    }
  }
  return (
    <>
      <PageHeading
        title="Finanzas"
        badge={
          mode === "demo"
            ? "Demostración"
            : mode === "legacy"
              ? "Consulta anterior"
              : "Modo temporal · personal"
        }
        subtitle="Tus cuentas claras. Tus metas, un poco más cerca."
        icon="money"
      />
      <nav className="finance-scope-switch" aria-label="Espacio financiero">
        <button
          type="button"
          aria-pressed={mode === "real"}
          onClick={() => {
            setMode("real");
            setModal(null);
          }}
        >
          Mis finanzas
        </button>
        <button
          type="button"
          aria-pressed={mode === "demo"}
          onClick={() => {
            setMode("demo");
            setModal(null);
          }}
        >
          Demostración
        </button>
        {hasLegacy && (
          <button
            type="button"
            aria-pressed={mode === "legacy"}
            onClick={() => {
              setMode("legacy");
              setModal(null);
            }}
          >
            Registros anteriores
          </button>
        )}
      </nav>
      <div className="finance-toolbar">
        <p>
          {mode === "demo"
            ? "Demostración · datos ficticios separados"
            : mode === "legacy"
              ? "Registros anteriores sin clasificar · consulta"
              : "Mis finanzas · registros personales"}{" "}
          · MXN · cambios temporales, sin conexión bancaria.
        </p>
        <button
          className="primary-button"
          onClick={() => open({ type: "movement" })}
          disabled={!state.accounts.length || mode === "legacy"}
        >
          <Icon name="plus" size={17} />
          Nuevo movimiento
        </button>
      </div>
      <p className="finance-status" role="status">
        {notice}
      </p>
      <ExpenseChart month={month} onMonthChange={setMonth} />
      <div className="finance-kpis">
        {[
          {
            label: "Débito disponible",
            value: summary.debit,
            detail: "Saldo de tus cuentas de débito",
            tone: "green",
          },
          {
            label: "Deuda actual de crédito",
            value: summary.credit,
            detail: `Límite total ${money(summary.limit)}`,
            tone: "peach",
          },
          {
            label: "Ahorro acumulado",
            value: summary.savings,
            detail: "Saldo de todas las cuentas de ahorro",
            tone: "blue",
          },
        ].map((item) => (
          <section className={`card finance-kpi ${item.tone}`} key={item.label}>
            <span>{item.label}</span>
            <strong>{money(item.value)}</strong>
            <small>{item.detail}</small>
          </section>
        ))}
      </div>
      <BankOverview
        onNew={() => open({ type: "account" })}
        onEdit={(account) => open({ type: "account", item: account })}
        onDelete={(account) =>
          open({
            type: "delete",
            collection: "accounts",
            id: account.id,
            name: account.name,
          })
        }
      />
      <Panel title="Movimientos" icon="file" className="finance-section">
        <div className="finance-filters">
          <label>
            Mes
            <input
              type="month"
              value={month}
              required
              onChange={(event) => {
                if (event.target.value) setMonth(event.target.value);
              }}
            />
          </label>
          <label>
            Tipo
            <select
              value={type}
              onChange={(event) => setType(event.target.value)}
            >
              <option value="all">Todos</option>
              <option value="income">Ingresos</option>
              <option value="expense">Gastos</option>
              <option value="transfer">Transferencias</option>
            </select>
          </label>
          <label>
            Categoría
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              <option value="all">Todas</option>
              {categories.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label>
            Cuenta
            <select
              value={accountFilter}
              onChange={(event) => setAccountFilter(event.target.value)}
            >
              <option value="all">Todas</option>
              {state.accounts.map((item) => (
                <option value={item.id} key={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="month-summary">
          <span>
            Ingresos <strong>{money(monthly.income)}</strong>
          </span>
          <span>
            Gastos <strong>{money(monthly.expense)}</strong>
          </span>
          <span>
            Balance del mes <strong>{money(monthly.net)}</strong>
          </span>
        </div>
        <p className="fine-print">
          Resumen de todo el mes seleccionado; los filtros inferiores no alteran
          sus totales. Las transferencias y saldos iniciales están excluidos.
          Gastos de crédito incluidos al comprar.
        </p>
        {filtered.length ? (
          <div
            className="movement-table-wrap"
            role="region"
            aria-label="Tabla de movimientos; desplazable horizontalmente en pantallas pequeñas"
            tabIndex={0}
          >
            <table className="movement-table">
              <caption className="sr-only">
                Movimientos filtrados
              </caption>
              <thead>
                <tr>
                  <th>Fecha / concepto</th>
                  <th>Cuenta / categoría</th>
                  <th>Tipo</th>
                  <th>Importe</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.note || "Sin concepto"}</strong>
                      <time dateTime={item.date}>
                        {item.date.split("-").reverse().join("/")}
                      </time>
                    </td>
                    <td>
                      {
                        state.accounts.find(
                          (account) => account.id === item.accountId,
                        )?.name
                      }
                      {item.type === "transfer" ? (
                        <small>
                          →{" "}
                          {
                            state.accounts.find(
                              (account) => account.id === item.destinationId,
                            )?.name
                          }
                        </small>
                      ) : (
                        <small>
                          {item.type === "expense"
                            ? item.category
                            : "Ingreso externo"}
                        </small>
                      )}
                    </td>
                    <td>
                      <span className={`movement-type type-${item.type}`}>
                        {movementLabels[item.type]}
                      </span>
                    </td>
                    <td className="amount-cell">
                      {item.type === "expense"
                        ? "−"
                        : item.type === "income"
                          ? "+"
                          : ""}
                      {money(item.amount)}
                    </td>
                    <td>
                      <div className="row-actions">
                        <button
                          className="text-link"
                          onClick={() => open({ type: "movement", item })}
                          aria-label={`Editar movimiento ${item.note}`}
                        >
                          Editar
                        </button>
                        <button
                          className="text-link destructive"
                          onClick={() =>
                            open({
                              type: "delete",
                              collection: "movements",
                              id: item.id,
                              name: item.note,
                            })
                          }
                          aria-label={`Eliminar movimiento ${item.note}`}
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <Icon name="file" size={35} />
            <h3>No hay movimientos con estos filtros</h3>
            <p>Prueba otro mes o registra un movimiento.</p>
          </div>
        )}
      </Panel>
      <div className="finance-two">
        <Panel
          title="Presupuestos del mes"
          icon="settings"
          action={
            <button
              className="text-link"
              onClick={() => open({ type: "budget" })}
            >
              Agregar
            </button>
          }
        >
          <p className="fine-print">
            Mes seleccionado: {month}. El gasto puede superar el límite; se
            muestra el excedente.
          </p>
          {state.budgets
            .filter((item) => item.month === month)
            .map((budget) => {
              const spent = categorySpent(state, month, budget.category);
              return (
                <article className="budget-row" key={budget.id}>
                  <div>
                    <h3>{budget.category}</h3>
                    <button
                      className="text-link"
                      onClick={() => open({ type: "budget", item: budget })}
                      aria-label={`Editar presupuesto ${budget.category}`}
                    >
                      Editar
                    </button>
                  </div>
                  <p>
                    {money(spent)} <span>de {money(budget.amount)}</span>
                  </p>
                  <Progress
                    value={Math.min(spent, budget.amount)}
                    max={budget.amount}
                    label={`Presupuesto ${budget.category}`}
                  />
                  <small className={spent > budget.amount ? "over-budget" : ""}>
                    {spent > budget.amount
                      ? `Excedido por ${money(spent - budget.amount)}`
                      : `Disponible ${money(budget.amount - spent)}`}
                  </small>
                  <button
                    className="text-link destructive"
                    onClick={() =>
                      open({
                        type: "delete",
                        collection: "budgets",
                        id: budget.id,
                        name: `Presupuesto de ${budget.category}`,
                      })
                    }
                  >
                    Eliminar presupuesto
                  </button>
                </article>
              );
            })}
          {!state.budgets.some((item) => item.month === month) && (
            <p className="notice">Este mes todavía no tiene presupuestos.</p>
          )}
        </Panel>
        <Panel
          title="Metas de ahorro"
          icon="bag"
          action={
            <button
              className="text-link"
              onClick={() => open({ type: "goal" })}
            >
              Nueva meta
            </button>
          }
        >
          {state.goals.map((goal) => (
            <article className="budget-row" key={goal.id}>
              <div>
                <h3>{goal.name}</h3>
                <button
                  className="text-link"
                  onClick={() => open({ type: "goal", item: goal })}
                  aria-label={`Editar meta ${goal.name}`}
                >
                  Editar
                </button>
              </div>
              <p>
                {money(current[goal.accountId])}
                <span> de {money(goal.target)}</span>
              </p>
              <Progress
                value={Math.min(current[goal.accountId], goal.target)}
                max={goal.target}
                label={`Meta ${goal.name}`}
              />
              <small>
                {
                  state.accounts.find((item) => item.id === goal.accountId)
                    ?.name
                }{" "}
                ·{" "}
                {current[goal.accountId] >= goal.target
                  ? "Meta alcanzada"
                  : `Faltan ${money(goal.target - current[goal.accountId])}`}
              </small>
              <button
                className="text-link destructive"
                onClick={() =>
                  open({
                    type: "delete",
                    collection: "goals",
                    id: goal.id,
                    name: goal.name,
                  })
                }
              >
                Eliminar meta
              </button>
            </article>
          ))}
          {!state.goals.length && (
            <p className="notice">
              Asocia una cuenta de ahorro a tu primera meta.
            </p>
          )}
          <p className="fine-print">
            Los aportes se hacen con transferencias a la cuenta de ahorro. No se
            duplica el dinero entre metas.
          </p>
        </Panel>
      </div>
      <div className="finance-section">
        <Panel title="Cortes y pagos próximos" icon="calendar">
          <FinanceDates />
        </Panel>
      </div>
      {modal && (
        <Dialog
          title={
            modal.type === "delete"
              ? "Eliminar registro"
              : modal.type === "account"
                ? modal.item
                  ? "Editar cuenta"
                  : "Nueva cuenta"
                : modal.type === "movement"
                  ? modal.item
                    ? "Editar movimiento"
                    : "Nuevo movimiento"
                  : modal.type === "budget"
                    ? "Presupuesto mensual"
                    : "Meta de ahorro"
          }
          note="Los cambios se conservan en este espacio temporal. No introduzcas credenciales bancarias."
          onClose={() => setModal(null)}
        >
          {modal.type === "account" ? (
            <AccountForm account={modal.item} onClose={saved} />
          ) : modal.type === "movement" ? (
            <MovementForm movement={modal.item} onClose={saved} />
          ) : modal.type === "budget" ? (
            <BudgetForm budget={modal.item} month={month} onClose={saved} />
          ) : modal.type === "goal" ? (
            <GoalForm goal={modal.item} onClose={saved} />
          ) : (
            <>
              <p>
                ¿Eliminar «{modal.name}» de esta sesión? Se recalcularán los
                saldos, presupuestos y metas. Recargar restaura toda la
                demostración.
              </p>
              {error && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}
              <div className="dialog-actions">
                <button
                  className="secondary-button"
                  onClick={() => setModal(null)}
                >
                  Cancelar
                </button>
                <button className="primary-button" onClick={remove}>
                  Eliminar registro
                </button>
              </div>
            </>
          )}
        </Dialog>
      )}
    </>
  );
}

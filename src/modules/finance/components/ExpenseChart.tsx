import { Panel } from "../../../shared/components/Dashboard";
import { useFinance } from "../data/FinanceProvider";
import { categories, categorySpent, money } from "../domain/ledger";
const colors = [
  "#9563E5",
  "#72A6DB",
  "#76B99B",
  "#D787A8",
  "#E6AC72",
  "#9294BF",
];
export function ExpenseChart({
  month,
  onMonthChange,
}: {
  month: string;
  onMonthChange: (month: string) => void;
}) {
  const { state } = useFinance();
  const data = categories
    .map((name, index) => ({
      name,
      value: categorySpent(state, month, name),
      color: colors[index],
    }))
    .filter((item) => item.value > 0);
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const circumference = 2 * Math.PI * 83;
  let offset = 0;
  return (
    <Panel
      title="Gastos por categoría"
      icon="money"
      className="expense-chart-panel"
      action={
        <label className="expense-month">
          Mes
          <input
            type="month"
            aria-label="Mes del gráfico de gastos"
            value={month}
            onInput={(event) => {
              if (event.currentTarget.value)
                onMonthChange(event.currentTarget.value);
            }}
          />
        </label>
      }
    >
      <p className="fine-print">
        Distribución del gasto de {month}, sin transferencias. Datos de
        demostración.
      </p>
      {total > 0 ? (
        <div className="expense-chart-layout">
          <div className="expense-donut">
            <svg
              viewBox="0 0 230 230"
              role="img"
              aria-label={`Gráfica circular: gastos totales de ${money(total)} en ${month}. ${data.map((item) => `${item.name}: ${money(item.value)}`).join("; ")}.`}
            >
              <circle
                cx="115"
                cy="115"
                r="83"
                fill="none"
                stroke="#F0EBF7"
                strokeWidth="28"
              />
              {data.map((item) => {
                const length = (item.value / total) * circumference;
                const start = offset;
                offset += length;
                return (
                  <circle
                    key={item.name}
                    cx="115"
                    cy="115"
                    r="83"
                    fill="none"
                    stroke={item.color}
                    strokeWidth="28"
                    strokeDasharray={`${Math.max(0, length - (data.length > 1 ? 2 : 0))} ${circumference}`}
                    strokeDashoffset={-start}
                    transform="rotate(-90 115 115)"
                  >
                    <title>
                      {item.name}: {money(item.value)} ·{" "}
                      {((item.value / total) * 100).toLocaleString("es-MX", {
                        maximumFractionDigits: 1,
                      })}
                      %
                    </title>
                  </circle>
                );
              })}
            </svg>
            <div className="expense-donut-total" aria-hidden="true">
              <span>Total del mes</span>
              <strong>{money(total)}</strong>
              <small>MXN</small>
            </div>
          </div>
          <ul
            className="expense-legend"
            aria-label="Desglose de gastos por categoría"
          >
            {data.map((item) => (
              <li key={item.name}>
                <span
                  className="expense-color"
                  style={{ background: item.color }}
                  aria-hidden="true"
                />
                <span className="expense-category">{item.name}</span>
                <strong>{money(item.value)}</strong>
                <span className="expense-percentage">
                  {((item.value / total) * 100).toLocaleString("es-MX", {
                    maximumFractionDigits: 1,
                  })}
                  %
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="expense-empty">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle
              cx="60"
              cy="60"
              r="43"
              fill="none"
              stroke="#EEE8F6"
              strokeWidth="18"
            />
          </svg>
          <div>
            <strong>Sin gastos este mes</strong>
            <p>
              Elige otro mes o registra un gasto de ejemplo para ver su
              distribución.
            </p>
          </div>
        </div>
      )}
    </Panel>
  );
}

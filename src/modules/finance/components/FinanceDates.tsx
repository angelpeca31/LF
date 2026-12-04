import { Link } from "react-router";
import "../finance.css";
import { useFinance } from "../data/FinanceProvider";
import { upcomingDates } from "../domain/ledger";
export function FinanceDates({
  personalOnly = false,
}: {
  personalOnly?: boolean;
}) {
  const { state: selectedState, realState } = useFinance();
  const state = personalOnly ? realState : selectedState;
  const dates = upcomingDates(state);
  return (
    <div className="finance-dates">
      {dates.length ? (
        dates.map((item) => (
          <Link to="/finanzas" className="finance-date" key={item.id}>
            <span
              className={`date-kind ${item.kind === "Pago" ? "payment" : ""}`}
            >
              {item.kind}
            </span>
            <div>
              <strong>{item.account}</strong>
              <small>
                {item.kind === "Pago"
                  ? "Recordatorio, no pago automático"
                  : "Revisar movimientos del periodo"}
              </small>
            </div>
            <time dateTime={item.date}>
              {new Intl.DateTimeFormat("es-MX", {
                day: "numeric",
                month: "short",
              }).format(new Date(`${item.date}T12:00:00`))}
            </time>
          </Link>
        ))
      ) : (
        <p className="fine-print">
          Agrega una cuenta de crédito para ver sus recordatorios.
        </p>
      )}
      <p className="fine-print">
        Fechas mensuales configuradas por cuenta. No se calcula el pago mínimo
        ni el saldo al corte.
      </p>
    </div>
  );
}

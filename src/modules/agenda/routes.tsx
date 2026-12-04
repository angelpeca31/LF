import { PageHeading, Panel } from "../../shared/components/Dashboard";
import { FinanceDates } from "../finance/components/FinanceDates";
import { useDemo } from "../../shared/demo";
import { Link } from "react-router";
import { TrainingAgenda } from "../fitness/components/TrainingAgenda";
import { TrainingCalendarSummary } from "../fitness/components/TrainingCalendarSummary";
export function AgendaPage() {
  const { appointment, sleep } = useDemo();
  return (
    <>
      <PageHeading
        title="Agenda"
        subtitle="Un espacio para tus actividades y próximos compromisos."
        icon="calendar"
      />
      <div className="finance-two">
        <Panel title="Hoy · demostración" icon="clock">
          <div className="sleep-history">
            <TrainingAgenda />
            <div>
              <span>08:00 · Desayuno</span>
              <Link className="text-link" to="/alimentacion">
                Ver comidas
              </Link>
            </div>
            {appointment && (
              <div>
                <span>17:30 · Consulta de ejemplo</span>
                <Link className="text-link" to="/salud">
                  Ver cita
                </Link>
              </div>
            )}
            <div>
              <span>{sleep.bedtime} · Preparar el descanso</span>
              <Link className="text-link" to="/salud/sueno">
                Ver horario
              </Link>
            </div>
          </div>
          <p className="fine-print">
            Ejemplos de sesión. El calendario personal completo se desarrollará
            en una fase posterior.
          </p>
        </Panel>
        <Panel title="Cortes y pagos próximos" icon="money">
          <FinanceDates />
        </Panel>
        <Panel
          title="Entrenamientos aprobados · próximos 7 días"
          icon="fitness"
        >
          <TrainingCalendarSummary />
        </Panel>
      </div>
    </>
  );
}

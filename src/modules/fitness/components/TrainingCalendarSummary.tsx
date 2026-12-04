import { Link } from "react-router";
import { useFitness } from "../data/FitnessProvider";
import { localDate } from "../domain/training";
import { plusDays } from "../domain/workspace";
export function TrainingCalendarSummary() {
  const { state } = useFitness();
  const plan = state.workspace!.plans.find(
    (item) => item.id === state.workspace!.activePlanId,
  );
  const sessions =
    plan?.sessions.filter(
      (item) =>
        item.date >= localDate() && item.date < plusDays(localDate(), 7),
    ) ?? [];
  return (
    <div className="sleep-history">
      {sessions.map((session) => (
        <div key={session.id}>
          <span>
            {session.date} · {session.time} · {session.title} ·{" "}
            {session.status === "completed"
              ? "Completado"
              : session.status === "skipped"
                ? "Omitido"
                : "Pendiente"}
          </span>
          <Link className="text-link" to="/fitness?view=plan">
            Ver / reprogramar
          </Link>
        </div>
      ))}
      {!sessions.length && (
        <p className="fine-print">
          Sin sesiones aprobadas para los próximos 7 días. El plan de Fitness se
          reflejará aquí sin duplicar eventos.
        </p>
      )}
    </div>
  );
}

import { useState } from "react";
import { Link } from "react-router";
import { useFitness } from "../data/FitnessProvider";
import type { TrainingPlan } from "../domain/workspace";
import {
  approvePlan,
  rescheduleSession,
  startPlanned,
} from "../domain/planActions";
import { localDate } from "../domain/training";
import { plusDays } from "../domain/workspace";
import { SessionPreview } from "./SessionPreview";
import { Dialog } from "../../../shared/components/Dashboard";
import { useDemo } from "../../../shared/demo";
export function PlanView({
  proposal,
  onApproved,
  onTrain,
}: {
  proposal: TrainingPlan | null;
  onApproved: () => void;
  onTrain: () => void;
}) {
  const { state, update } = useFitness();
  const { appointment } = useDemo();
  const w = state.workspace!;
  const [version, setVersion] = useState("active");
  const [range, setRange] = useState(7);
  const [reschedule, setReschedule] = useState<string | null>(null);
  const [details, setDetails] = useState<string | null>(null);
  const [error, setError] = useState("");
  const plan =
    proposal ??
    w.plans.find(
      (item) => item.id === (version === "active" ? w.activePlanId : version),
    );
  const sessions =
    plan?.sessions.filter(
      (item) =>
        item.date >= localDate() && item.date < plusDays(localDate(), range),
    ) ?? [];
  return (
    <section>
      <div className="plan-toolbar">
        <label>
          Vista
          <select
            value={range}
            onChange={(event) => setRange(Number(event.target.value))}
          >
            <option value={7}>Próximos 7 días</option>
            <option value={28}>Próximos 28 días</option>
          </select>
        </label>
        {!proposal && (
          <label>
            Versión
            <select
              value={version}
              onChange={(event) => setVersion(event.target.value)}
            >
              <option value="active">Plan activo</option>
              {w.plans.map((item) => (
                <option value={item.id} key={item.id}>
                  Versión {item.version} · {item.createdAt.slice(0, 10)}
                </option>
              ))}
            </select>
          </label>
        )}
        <Link className="secondary-button" to="/fitness?view=evaluacion">
          Reevaluar / generar propuesta
        </Link>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {!plan ? (
        <div className="empty-state">
          <h2>Un plan que comienza contigo</h2>
          <p>
            Completa la evaluación esencial para preparar una propuesta basada
            en reglas locales.
          </p>
          <Link className="primary-button" to="/fitness?view=evaluacion">
            Comenzar evaluación
          </Link>
        </div>
      ) : (
        <>
          <div className="notice">
            <strong>
              {proposal
                ? "Propuesta pendiente de aprobación"
                : `Versión ${plan.version} · ${plan.methodology}`}
            </strong>
            <p>
              Reevaluación: {plan.reevaluateOn}. Origen: reglas locales{" "}
              {plan.ruleVersion}; IA no configurada.
            </p>
            {proposal && (
              <button
                className="primary-button"
                onClick={() => {
                  try {
                    update((previous) => approvePlan(previous, plan));
                    onApproved();
                  } catch (reason) {
                    setError((reason as Error).message);
                  }
                }}
              >
                Aprobar y programar este plan
              </button>
            )}
          </div>
          {plan.notes.map((note) => (
            <p className="fine-print" key={note}>
              {note}
            </p>
          ))}
          <div className="planned-sessions">
            {sessions.map((session) => (
              <article className="card" key={session.id}>
                <header>
                  <time dateTime={session.date}>
                    {session.date.split("-").reverse().join("/")}
                  </time>
                  <span className="status">
                    {session.status === "completed"
                      ? "Completado"
                      : session.status === "skipped"
                        ? "Omitido"
                        : session.modality}
                  </span>
                </header>
                <h3>{session.title}</h3>
                <p>
                  {session.time} · {session.minutes} min · {session.goal}
                </p>
                <small>
                  Calentamiento: {session.warmup} min · vuelta a la calma:{" "}
                  {session.cooldown} min
                  {session.extraMinutes > 0
                    ? ` · otra actividad: ${session.extraMinutes} min`
                    : ""}
                </small>
                <div className="fitness-actions">
                  <button
                    className="text-link"
                    onClick={() => setDetails(session.id)}
                  >
                    Ver objetivos y ejercicios
                  </button>
                  {!proposal &&
                    version === "active" &&
                    session.status === "pending" && (
                      <>
                        <button
                          className="text-link"
                          onClick={() => {
                            setError("");
                            setReschedule(session.id);
                          }}
                        >
                          Reprogramar
                        </button>
                        {session.date === localDate() &&
                          session.modality === "Fuerza" && (
                            <button
                              className="primary-button"
                              onClick={() => {
                                try {
                                  update((previous) =>
                                    startPlanned(previous, session.id),
                                  );
                                  onTrain();
                                } catch (reason) {
                                  setError((reason as Error).message);
                                }
                              }}
                            >
                              Iniciar sesión de hoy
                            </button>
                          )}
                      </>
                    )}
                </div>
              </article>
            ))}
          </div>
          {!sessions.length && (
            <p className="notice">Sin sesiones programadas en este periodo.</p>
          )}
        </>
      )}
      {details && plan && (
        <Dialog
          title="Explora tu rutina"
          className="routine-preview-dialog"
          note="Propuesta basada en tu evaluación; los registros completados conservan su historial."
          onClose={() => setDetails(null)}
        >
          {plan.sessions
            .filter((item) => item.id === details)
            .map((session) => (
              <SessionPreview key={session.id} session={session} />
            ))}
        </Dialog>
      )}
      {w.adjustments.length > 0 && (
        <details className="adjustment-audit">
          <summary>Historial de modificaciones aprobadas</summary>
          {w.adjustments
            .slice()
            .reverse()
            .map((item) => (
              <article className="history-exercise" key={item.id}>
                <strong>
                  {item.createdAt.slice(0, 10)} · {item.reason}
                </strong>
                <p>
                  Regla: {item.rule} · datos de referencia:{" "}
                  {item.dataIds.join(", ")}
                </p>
                <details>
                  <summary>Parámetros antes y después</summary>
                  <pre>
                    Antes: {item.before}
                    {"\n\n"}Después: {item.after}
                  </pre>
                </details>
              </article>
            ))}
        </details>
      )}
      {reschedule && plan && (
        <Dialog
          title="Reprogramar sesión"
          note="El cambio crea una versión del plan y conserva los registros anteriores."
          onClose={() => setReschedule(null)}
        >
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const values = new FormData(event.currentTarget);
              try {
                update((previous) =>
                  rescheduleSession(
                    previous,
                    reschedule,
                    String(values.get("date")),
                    String(values.get("time")),
                    appointment
                      ? [{ date: localDate(), time: "17:30", minutes: 30 }]
                      : [],
                  ),
                );
                setReschedule(null);
                setError("");
              } catch (reason) {
                setError((reason as Error).message);
              }
            }}
          >
            <label>
              Nueva fecha
              <input
                type="date"
                name="date"
                min={localDate()}
                required
                defaultValue={
                  plan.sessions.find((item) => item.id === reschedule)?.date
                }
              />
            </label>
            <label>
              Nueva hora
              <input
                type="time"
                name="time"
                required
                defaultValue={
                  plan.sessions.find((item) => item.id === reschedule)?.time
                }
              />
            </label>
            <p className="fine-print">
              Se crea una versión del plan y se comprueban solapamientos con
              otras sesiones y la consulta de ejemplo de Agenda.
            </p>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <button className="primary-button" type="submit">
              Confirmar reprogramación
            </button>
          </form>
        </Dialog>
      )}
    </section>
  );
}

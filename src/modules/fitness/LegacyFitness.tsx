import { useState } from "react";
import { Avatar } from "../../shared/components/Avatar";
import { PageHeading, Panel, Dialog } from "../../shared/components/Dashboard";
import { Icon } from "../../shared/components/Icon";
import { useDemo } from "../../shared/demo";
import { useFitness } from "./data/FitnessProvider";
import {
  dailyTraining,
  trainingStats,
  startSession,
  deleteRoutine,
  exerciseName,
  exerciseCatalog,
  exerciseProgress,
  sessionVolume,
  weekday,
  localDate,
} from "./domain/training";
import type { Routine, Session } from "./domain/training";
import {
  PreferencesForm,
  RoutineForm,
  dayNames,
} from "./components/FitnessForms";
import { ActiveSession } from "./components/ActiveSession";
import "./fitness.css";
type Modal =
  | { type: "preferences" }
  | { type: "routine"; routine?: Routine }
  | { type: "deleteRoutine"; routine: Routine }
  | { type: "history"; session: Session }
  | { type: "deleteSession"; session: Session };
export function FitnessPage() {
  const { state, update } = useFitness();
  const { avatar } = useDemo();
  const [modal, setModal] = useState<Modal | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [comparison, setComparison] = useState("squat");
  const [historyRoutine, setHistoryRoutine] = useState("all");
  const active = state.sessions.find((item) => item.status === "active");
  const today = dailyTraining(state),
    stats = trainingStats(state);
  const history = state.sessions
    .filter(
      (item) =>
        item.status === "completed" &&
        (historyRoutine === "all" || item.routineId === historyRoutine),
    )
    .map((session, index) => ({ session, index }))
    .sort(
      (a, b) =>
        b.session.date.localeCompare(a.session.date) || b.index - a.index,
    )
    .map((item) => item.session);
  const records = exerciseProgress(state, comparison);
  function open(value: Modal) {
    setError("");
    setNotice("");
    setModal(value);
  }
  function saved() {
    setModal(null);
    setNotice("Cambios guardados en esta sesión de demostración.");
  }
  function begin(id: string) {
    try {
      update((previous) => startSession(previous, id));
      setNotice(
        "Sesión iniciada. Completa las series en «Tu sesión en curso».",
      );
      setError("");
    } catch (reason) {
      setError((reason as Error).message);
    }
  }
  return (
    <>
      <PageHeading
        title="Fitness"
        subtitle="Muévete a tu ritmo. Haz espacio para tus objetivos."
        icon="fitness"
      />
      <div className="fitness-toolbar">
        <p>
          Rutinas y registros de demostración · sin IA ni dispositivos
          conectados.
        </p>
        <button
          className="secondary-button"
          onClick={() => open({ type: "preferences" })}
        >
          <Icon name="settings" size={18} />
          Mis preferencias
        </button>
      </div>
      <p className="fitness-notice" role="status">
        {notice}
      </p>
      {error && !modal && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <div className="fitness-overview">
        <section className="card fitness-goal">
          <div className="fitness-avatar">
            <Avatar style={avatar} />
          </div>
          <div>
            <p className="section-caption">UN PASO MÁS CERCA</p>
            <h2>{state.preferences.goal}</h2>
            <p>
              {state.preferences.level} · {state.preferences.equipment}
            </p>
            <div className="fitness-tags">
              <span>{state.preferences.days.length} días por semana</span>
              <span>{state.preferences.minutes} min previstos</span>
            </div>
            <button
              className="text-link"
              onClick={() => open({ type: "preferences" })}
            >
              Ajustar mi plan <Icon name="arrow" size={14} />
            </button>
          </div>
        </section>
        <Panel title="Tu entrenamiento de hoy" icon="fitness">
          <span className="positive-badge">
            {today.active
              ? "En curso"
              : today.completed
                ? "Sesión completada"
                : today.scheduled
                  ? "Día de entrenamiento"
                  : "Día de descanso"}
          </span>
          <h3 className="today-routine">
            {today.target
              ? (today.recordedRoutineName ?? today.routine?.name)
              : "Un espacio para recuperar"}
          </h3>
          <p className="fine-print">
            {today.target
              ? `${state.preferences.time} · ${state.preferences.minutes} min previstos · objetivo: 1 sesión`
              : "No hay una sesión programada para hoy. Puedes consultar tus rutinas o comenzar una de ejemplo."}
          </p>
          {!active && today.routine && (
            <button
              className="primary-button"
              onClick={() => begin(today.routine!.id)}
            >
              {today.completed
                ? "Iniciar otra sesión de ejemplo"
                : today.scheduled
                  ? "Comenzar entrenamiento"
                  : "Entrenar fuera del plan"}
            </button>
          )}
          {active && (
            <a className="text-link" href="#fitness-active">
              Continuar sesión en curso →
            </a>
          )}
        </Panel>
      </div>
      <Panel
        title="Tu semana"
        icon="calendar"
        className="fitness-section"
        action={
          <button
            className="text-link"
            onClick={() => open({ type: "preferences" })}
          >
            Editar días y horario
          </button>
        }
      >
        <div className="training-week">
          {dayNames.map((name, index) => (
            <div
              key={name}
              className={`${state.preferences.days.includes(index + 1) ? "planned" : ""} ${weekday(localDate()) === index + 1 ? "is-today" : ""}`}
            >
              <strong>{name.slice(0, 3)}</strong>
              <Icon
                name={
                  state.preferences.days.includes(index + 1)
                    ? "fitness"
                    : "moon"
                }
                size={22}
              />
              <span>
                {state.preferences.days.includes(index + 1)
                  ? state.preferences.time
                  : "Descanso"}
              </span>
              {weekday(localDate()) === index + 1 && <small>Hoy</small>}
            </div>
          ))}
        </div>
        <p className="fine-print">
          La rutina «{today.routine?.name}» se repite en los días seleccionados.
          Preferencias ilustrativas; no generan una pauta deportiva
          personalizada.
        </p>
      </Panel>
      {active && (
        <div id="fitness-active" className="fitness-section">
          <ActiveSession
            key={active.id}
            session={active}
            onEnd={(completed) => {
              setError("");
              setNotice(
                completed
                  ? "Sesión completada y guardada en el historial."
                  : "Sesión descartada. El historial completado se conserva.",
              );
            }}
          />
        </div>
      )}
      <Panel
        title="Mis rutinas"
        icon="file"
        className="fitness-section"
        action={
          <button
            className="text-link"
            onClick={() => open({ type: "routine" })}
          >
            <Icon name="plus" size={14} />
            Nueva rutina
          </button>
        }
      >
        <div className="routine-cards">
          {state.routines.map((routine) => (
            <article className="routine-card" key={routine.id}>
              <div className="routine-icon">
                <Icon name="fitness" size={25} />
              </div>
              {routine.id === state.preferences.routineId && (
                <span className="status">Plan semanal</span>
              )}
              <h3>{routine.name}</h3>
              <p>
                {routine.exercises.length} ejercicios ·{" "}
                {routine.exercises.reduce((sum, item) => sum + item.sets, 0)}{" "}
                series
              </p>
              <ul>
                {routine.exercises.map((exercise) => (
                  <li key={exercise.id}>
                    <span>{exerciseName(exercise.exerciseId)}</span>
                    <small>
                      {exercise.sets} × {exercise.reps} · {exercise.weight} kg ·{" "}
                      {exercise.rest} s
                    </small>
                  </li>
                ))}
              </ul>
              <button
                className="secondary-button"
                disabled={!!active}
                onClick={() => begin(routine.id)}
              >
                Iniciar esta rutina
              </button>
              <div className="row-actions">
                <button
                  className="text-link"
                  onClick={() => open({ type: "routine", routine })}
                  aria-label={`Editar rutina ${routine.name}`}
                >
                  Editar
                </button>
                <button
                  className="text-link destructive"
                  onClick={() => open({ type: "deleteRoutine", routine })}
                  aria-label={`Eliminar rutina ${routine.name}`}
                >
                  Eliminar
                </button>
              </div>
            </article>
          ))}
        </div>
        <p className="fine-print">
          Los valores son ejemplos editables. Una sola sesión puede estar en
          curso. 0 kg representa ejercicio sin carga externa.
        </p>
      </Panel>
      <div className="fitness-kpis">
        {[
          {
            label: "Sesiones completadas",
            value: stats.count,
            detail: "Registradas durante esta demostración",
          },
          {
            label: "Minutos registrados",
            value: stats.minutes,
            detail: "Duraciones ingresadas al finalizar",
          },
          {
            label: "Volumen externo",
            value: `${stats.volume.toLocaleString("es-MX")} kg·rep`,
            detail: "Suma de carga × repeticiones completadas",
          },
        ].map((item) => (
          <section className="card" key={item.label}>
            <span>{item.label}</span>
            <strong>{item.value}</strong>
            <small>{item.detail}</small>
          </section>
        ))}
      </div>
      <div className="fitness-history-grid">
        <Panel
          title="Historial de entrenamientos"
          icon="clock"
          action={
            <label className="history-filter">
              Rutina
              <select
                aria-label="Filtrar historial por rutina"
                value={historyRoutine}
                onChange={(event) => setHistoryRoutine(event.target.value)}
              >
                <option value="all">Todas</option>
                {Array.from(
                  new Map(
                    state.sessions
                      .filter((item) => item.status === "completed")
                      .map((item) => [item.routineId, item.routineName]),
                  ).entries(),
                ).map(([id, name]) => (
                  <option value={id} key={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          }
        >
          {history.length ? (
            <div className="training-history">
              {history.map((session) => (
                <article key={session.id}>
                  <div>
                    <time dateTime={session.date}>
                      {session.date.split("-").reverse().join("/")}
                    </time>
                    <h3>{session.routineName}</h3>
                    <p>
                      {session.minutes} min · {session.exercises.length}{" "}
                      ejercicios ·{" "}
                      {sessionVolume(session).toLocaleString("es-MX")} kg·rep
                    </p>
                  </div>
                  <div className="row-actions">
                    <button
                      className="text-link"
                      onClick={() => open({ type: "history", session })}
                      aria-label={`Ver sesión ${session.routineName} del ${session.date}`}
                    >
                      Detalle
                    </button>
                    <button
                      className="text-link destructive"
                      onClick={() => open({ type: "deleteSession", session })}
                      aria-label={`Eliminar sesión ${session.routineName} del ${session.date}`}
                    >
                      Eliminar
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <Icon name="fitness" size={36} />
              <h3>Tu progreso empieza aquí</h3>
              <p>Completa una sesión de ejemplo para ver tus resultados.</p>
            </div>
          )}
        </Panel>
        <Panel title="Progreso por ejercicio" icon="spark">
          <label className="fitness-exercise-filter">
            Ejercicio
            <select
              value={comparison}
              onChange={(event) => setComparison(event.target.value)}
            >
              {exerciseCatalog.map((exercise) => (
                <option key={exercise.id} value={exercise.id}>
                  {exercise.name}
                </option>
              ))}
            </select>
          </label>
          {records.length ? (
            <>
              <div
                className="exercise-records"
                role="region"
                aria-label="Resultados registrados por ejercicio"
                tabIndex={0}
              >
                <table>
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Carga máxima</th>
                      <th>Reps totales</th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((record) => (
                      <tr key={record.id}>
                        <td>{record.date.split("-").reverse().join("/")}</td>
                        <td>{record.maxWeight} kg</td>
                        <td>{record.reps}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="fine-print">
                {records.length >= 2
                  ? `Cambio de carga máxima entre primer y último registro: ${(records.at(-1)!.maxWeight - records[0].maxWeight).toLocaleString("es-MX", { signDisplay: "always" })} kg.`
                  : "Completa otra sesión con este ejercicio para comparar registros."}
              </p>
            </>
          ) : (
            <p className="notice">
              Sin resultados para este ejercicio. No se inventan tendencias.
            </p>
          )}
          <p className="fine-print">
            Solo sesiones completadas. La carga es externa y no incluye el peso
            corporal. La comparación no estima fuerza, calorías ni calidad
            técnica.
          </p>
        </Panel>
      </div>
      {modal && (
        <Dialog
          title={
            modal.type === "preferences"
              ? "Objetivo y preferencias"
              : modal.type === "routine"
                ? modal.routine
                  ? "Editar rutina"
                  : "Nueva rutina"
                : modal.type === "deleteRoutine"
                  ? "Eliminar rutina de ejemplo"
                  : modal.type === "deleteSession"
                    ? "Eliminar sesión del historial"
                    : "Detalle de entrenamiento"
          }
          onClose={() => setModal(null)}
        >
          {modal.type === "preferences" ? (
            <PreferencesForm onClose={saved} />
          ) : modal.type === "routine" ? (
            <RoutineForm routine={modal.routine} onClose={saved} />
          ) : modal.type === "history" ? (
            <>
              <h3>{modal.session.routineName}</h3>
              <p className="fine-print">
                {modal.session.date} · {modal.session.minutes} min · registro de
                demostración
              </p>
              {modal.session.exercises.map((exercise) => (
                <div className="history-exercise" key={exercise.id}>
                  <strong>{exerciseName(exercise.exerciseId)}</strong>
                  {exercise.sets.map((set, index) => (
                    <p key={index}>
                      Serie {index + 1}: {set.reps} repeticiones × {set.weight}{" "}
                      kg externos
                    </p>
                  ))}
                </div>
              ))}
            </>
          ) : (
            <>
              <p>
                ¿Eliminar «
                {modal.type === "deleteRoutine"
                  ? modal.routine.name
                  : modal.session.routineName}
                » de esta sesión de demostración?{" "}
                {modal.type === "deleteRoutine"
                  ? "El historial completado se conserva."
                  : "Se recalcularán el progreso y el cumplimiento en Inicio."}
              </p>
              {error && (
                <p role="alert" className="form-error">
                  {error}
                </p>
              )}
              <button
                className="primary-button"
                onClick={() => {
                  try {
                    update((previous) =>
                      modal.type === "deleteRoutine"
                        ? deleteRoutine(previous, modal.routine.id)
                        : {
                            ...previous,
                            sessions: previous.sessions.filter(
                              (item) => item.id !== modal.session.id,
                            ),
                          },
                    );
                    saved();
                  } catch (reason) {
                    setError((reason as Error).message);
                  }
                }}
              >
                Confirmar eliminación
              </button>
            </>
          )}
        </Dialog>
      )}
    </>
  );
}

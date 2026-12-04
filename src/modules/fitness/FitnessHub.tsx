import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { useFitness } from "./data/FitnessProvider";
import { FitnessPage as LegacyFitness } from "./LegacyFitness";
import { useDemo } from "../../shared/demo";
import { Avatar } from "../../shared/components/Avatar";
import { PageHeading, Panel, Ring } from "../../shared/components/Dashboard";
import { Icon } from "../../shared/components/Icon";
import { FitnessAssessment } from "./components/FitnessAssessment";
import { ExerciseLibrary } from "./components/ExerciseLibrary";
import { ExerciseAnimationLab } from "./animation/ExerciseAnimationLab";
import { ExercisePilotReview } from "./animation/ExercisePilotReview";
import { PlanView } from "./components/PlanView";
import { FitnessSettings } from "./components/FitnessSettings";
import { TrainingAnalytics } from "./components/TrainingAnalytics";
import { ActiveSession } from "./components/ActiveSession";
import { CardioRecorder } from "./components/CardioRecorder";
import { generatePlan } from "./engine/TrainingPlanGenerator";
import { evaluateSafety } from "./engine/TrainingSafetyEngine";
import { progressionAdvice } from "./engine/TrainingProgressionEngine";
import { analytics } from "./engine/TrainingAnalyticsService";
import type { TrainingPlan } from "./domain/workspace";
import { localDate } from "./domain/training";
import "./fitness.css";
import "./redesign.css";
import { OfflineStatus } from "./components/OfflineStatus";
import { recordAssessment } from "./engine/FitnessAssessmentService";
import { conservativeAdjustment } from "./engine/TrainingProgressionEngine";
const sections = [
  ["resumen", "Resumen"],
  ["plan", "Mi plan"],
  ["hoy", "Entrenamiento de hoy"],
  ["biblioteca", "Biblioteca"],
  ["progreso", "Progreso"],
  ["evaluacion", "Evaluación"],
  ["configuracion", "Configuración"],
];
export function FitnessPage() {
  const { state, update, vault } = useFitness();
  const { avatar } = useDemo();
  const [params, setParams] = useSearchParams();
  const view = params.get("view") ?? "resumen";
  const [proposal, setProposal] = useState<TrainingPlan | null>(null);
  const [error, setError] = useState("");
  const w = state.workspace!;
  const safety = evaluateSafety(w.draft);
  const stats = analytics(state, 7);
  const plan = w.plans.find((item) => item.id === w.activePlanId);
  const next = plan?.sessions.find(
    (item) => item.date >= localDate() && item.status === "pending",
  );
  const active = state.sessions.find((item) => item.status === "active");
  const today =
    plan?.sessions.filter((item) => item.date === localDate()) ?? [];
  const advice = progressionAdvice(w.feedback);
  function prepare() {
    try {
      const evaluated = recordAssessment(state);
      const assessment = evaluated.record;
      update(() => evaluated.state);
      const candidate = generatePlan(
        assessment.draft,
        w.ownerId,
        assessment.id,
        w.plans.length + 1,
      );
      setProposal(candidate);
      setError("");
      setParams({ view: "plan" });
    } catch (reason) {
      setError((reason as Error).message);
    }
  }
  if (view === "rutinas")
    return (
      <>
        <Link className="text-link back-link" to="/fitness">
          ← Volver al nuevo Fitness
        </Link>
        <LegacyFitness />
      </>
    );
  return (
    <div className={`fitness-hub ${w.theme === "dark" ? "fitness-dark" : ""}`}>
      <PageHeading
        title="Fitness"
        subtitle="Conócete. Planifica. Entrena a tu ritmo."
        icon="fitness"
        badge={vault.active ? "Perfil local privado" : "Modo temporal"}
      />
      <div className="fitness-mode">
        <span>
          {vault.active
            ? "Perfil local cifrado"
            : "Modo temporal · sin guardado en disco"}
        </span>
        <Link to="/fitness?view=configuracion">
          {vault.active
            ? "Privacidad y respaldo"
            : "Habilitar recuperación cifrada"}{" "}
          →
        </Link>
      </div>
      <nav className="fitness-tabs" aria-label="Secciones de Fitness">
        {sections.map(([id, label]) => (
          <Link
            key={id}
            className={view === id ? "selected" : ""}
            aria-current={view === id ? "page" : undefined}
            to={`/fitness?view=${id}`}
          >
            {label}
          </Link>
        ))}
      </nav>
      <OfflineStatus />
      {error && (
        <p role="alert" className="form-error">
          {view === "evaluacion" && !safety.allowed
            ? safety.reasons.join(" ")
            : error}
        </p>
      )}
      {view === "resumen" && (
        <>
          <div className="fitness-overview">
            <section className="card fitness-goal">
              <div className="fitness-avatar sports-avatar">
                <Avatar style={avatar} />
                <span className="sports-context">
                  <Icon name="fitness" size={28} />
                </span>
              </div>
              <div>
                <p className="section-caption">TU ESPACIO DEPORTIVO</p>
                <h2>
                  {w.draft.answers.P07
                    ? String(w.draft.answers.P07)
                    : "Tu siguiente paso empieza aquí"}
                </h2>
                <p>
                  {w.draft.answers.P08 && w.draft.answers.P08 !== "Ninguno"
                    ? `También: ${w.draft.answers.P08}`
                    : "Define tus objetivos sin porcentajes arbitrarios."}
                </p>
                {Object.entries(w.draft.levels).map(([mode, level]) => (
                  <span className="discipline-pill" key={mode}>
                    {mode}: {level}
                  </span>
                ))}
                <Link className="primary-button" to="/fitness?view=evaluacion">
                  {w.assessments.length
                    ? "Reevaluar mi perfil"
                    : "Comenzar evaluación"}
                </Link>
              </div>
            </section>
            <Panel title="Cumplimiento de los últimos 7 días" icon="calendar">
              {stats.scheduled ? (
                <Ring
                  value={stats.completed}
                  max={stats.scheduled}
                  label={`${stats.completed}/${stats.scheduled}`}
                  detail="sesiones del plan aprobadas"
                />
              ) : (
                <div className="empty-state">
                  <Icon name="calendar" size={38} />
                  <p>Sin plan aprobado en este periodo.</p>
                </div>
              )}
              <Link className="text-link" to="/fitness?view=plan">
                Ver planificación →
              </Link>
            </Panel>
          </div>
          <div className="fitness-kpis">
            <div className="card">
              <span>Tiempo registrado · 7 días</span>
              <strong>{stats.minutes} min</strong>
              <small>Solo sesiones registradas y completadas</small>
            </div>
            <div className="card">
              <span>Sesiones registradas · 7 días</span>
              <strong>{stats.count}</strong>
              <small>Fuerza y actividades cardiovasculares</small>
            </div>
            <div className="card">
              <span>Recuperación</span>
              <strong className="recovery-label">
                {w.feedback.at(-1)?.pain
                  ? "Molestia reportada"
                  : w.feedback.length
                    ? "Autoinforme disponible"
                    : "Información insuficiente"}
              </strong>
              <small>
                Sin puntuación clínica ni inferencia por ausencia de datos
              </small>
            </div>
          </div>
          <div className="fitness-history-grid">
            <Panel title="Hoy y próximo entrenamiento" icon="fitness">
              {active ? (
                <>
                  <h3>{active.routineName}</h3>
                  <Link className="primary-button" to="/fitness?view=hoy">
                    Continuar sesión
                  </Link>
                </>
              ) : next ? (
                <>
                  <p className="section-caption">
                    {next.date} · {next.time}
                  </p>
                  <h3>{next.title}</h3>
                  <p>
                    {next.minutes} min · {next.modality}
                  </p>
                  <Link className="primary-button" to="/fitness?view=plan">
                    Consultar sesión
                  </Link>
                </>
              ) : (
                <p className="notice">
                  Sin sesiones pendientes aprobadas. Completa la evaluación para
                  preparar un plan.
                </p>
              )}
            </Panel>
            <Panel title="Seguimiento y objetivos" icon="spark">
              <p>{advice.text}</p>
              {advice.rule === "review-recovery" && plan && (
                <button
                  className="secondary-button"
                  onClick={() => {
                    try {
                      setProposal(conservativeAdjustment(state));
                      setParams({ view: "plan" });
                      setError("");
                    } catch (reason) {
                      setError((reason as Error).message);
                    }
                  }}
                >
                  Preparar ajuste conservador para revisión
                </button>
              )}
              {w.draft.metrics.goalTarget && (
                <p>
                  Meta declarada: {w.draft.metrics.goalTarget}. No se calcula
                  progreso sin una medida registrada del mismo indicador.
                </p>
              )}
              <div className="fitness-actions">
                <Link className="secondary-button" to="/fitness?view=progreso">
                  Ver registros
                </Link>
                <Link className="text-link" to="/fitness?view=biblioteca">
                  Explorar ejercicios →
                </Link>
              </div>
            </Panel>
          </div>
          <div className={`safety-result safety-${safety.status}`}>
            {safety.reasons.join(" ")}
          </div>
        </>
      )}
      {view === "evaluacion" && <FitnessAssessment onComplete={prepare} />}
      {view === "plan" && (
        <PlanView
          proposal={proposal}
          onApproved={() => {
            setProposal(null);
            setError("");
          }}
          onTrain={() => setParams({ view: "hoy" })}
        />
      )}
      {view === "hoy" && (
        <>
          <div className="notice">
            {vault.active
              ? "Guardado automático cifrado activo."
              : "La sesión se conserva al navegar. Habilita guardado cifrado para recuperarla tras cerrar el navegador."}
          </div>
          {active ? (
            <ActiveSession
              key={active.id}
              session={active}
              onEnd={() => setError("")}
            />
          ) : (
            <Panel title="Entrenamiento de hoy" icon="fitness">
              {today.length ? (
                today.map((session) => (
                  <p key={session.id}>
                    {session.time} · {session.title} ·{" "}
                    {session.status === "completed"
                      ? "Completado"
                      : "Pendiente"}
                  </p>
                ))
              ) : (
                <p>
                  No hay una sesión aprobada para hoy. Puedes preparar un plan o
                  conservar el editor de rutinas existentes.
                </p>
              )}
              <div className="fitness-actions">
                <Link className="primary-button" to="/fitness?view=plan">
                  Ver mi plan
                </Link>
                <Link className="secondary-button" to="/fitness?view=rutinas">
                  Rutinas existentes
                </Link>
              </div>
            </Panel>
          )}
          <CardioRecorder />
        </>
      )}
      {view === "biblioteca" && (
        <>
          <Link className="secondary-button" to="/fitness?view=pilotos">
            Revisar los cinco pilotos de animación →
          </Link>
          <ExerciseLibrary />
        </>
      )}
      {view === "pilotos" && (
        <>
          <Link className="text-link" to="/fitness?view=biblioteca">
            ← Volver a la biblioteca
          </Link>
          <ExerciseAnimationLab />
        </>
      )}
      {view === "demostraciones" && <ExercisePilotReview />}
      {view === "progreso" && <TrainingAnalytics />}
      {view === "configuracion" && <FitnessSettings />}
      {view !== "pilotos" &&
        view !== "demostraciones" &&
        !sections.some(([id]) => id === view) && (
          <p className="notice">
            Sección no encontrada. Elige una sección de Fitness.
          </p>
        )}
    </div>
  );
}

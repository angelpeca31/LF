import { Link } from "react-router";
import { Avatar } from "../../shared/components/Avatar";
import {
  PageHeading,
  Panel,
  Progress,
} from "../../shared/components/Dashboard";
import { Icon } from "../../shared/components/Icon";
import { useDemo, durationMinutes, formatDuration } from "../../shared/demo";
import { useFinance } from "../finance/data/FinanceProvider";
import { overview, money } from "../finance/domain/ledger";
import { FinanceDates } from "../finance/components/FinanceDates";
import { useFitness } from "../fitness/data/FitnessProvider";
import { dailyTraining } from "../fitness/domain/training";
export function HomePage() {
  const { avatar, completed, sleep, appointment } = useDemo();
  const minutes = durationMinutes(sleep.bedtime, sleep.wake);
  const { realState: state } = useFinance();
  const finance = overview(state);
  const { state: fitness } = useFitness();
  const training = dailyTraining(fitness);
  return (
    <>
      <PageHeading
        title="Tu día, en equilibrio"
        subtitle="Un pequeño paso en cada área. Un espacio para ti."
        icon="home"
      />
      <div className="home-grid">
        <Panel title="Tu bienestar" icon="health">
          <p className="section-caption">HÁBITOS DE HOY</p>
          {[
            {
              title: "Calidad de sueño",
              value: minutes,
              max: sleep.goal * 60,
              detail: `${formatDuration(minutes)} de ${sleep.goal} h · duración`,
              to: "/salud/sueno",
              icon: "moon" as const,
            },
            {
              title: "Comidas completadas",
              value: completed.length,
              max: 3,
              detail: `${completed.length} de 3 comidas`,
              to: "/alimentacion",
              icon: "food" as const,
            },
          ].map((item) => (
            <Link className="habit-row" key={item.title} to={item.to}>
              <span className="soft-icon">
                <Icon name={item.icon} />
              </span>
              <div>
                <strong>{item.title}</strong>
                <p>{item.detail}</p>
                <Progress
                  value={item.value}
                  max={item.max}
                  label={item.title}
                />
              </div>
              <Icon name="arrow" size={16} />
            </Link>
          ))}
          <Link className="habit-row" to="/fitness">
            <span className="soft-icon peach">
              <Icon name="fitness" />
            </span>
            <div>
              <strong>Entrenamiento</strong>
              <p>
                {training.completed
                  ? `${training.completed} sesión completada · objetivo: 1`
                  : training.active
                    ? "Sesión en curso · objetivo: 1"
                    : training.scheduled
                      ? "Pendiente · objetivo: 1 sesión"
                      : "Día de descanso · sin sesión programada"}
              </p>
              {training.target > 0 && (
                <Progress
                  value={Math.min(training.completed, 1)}
                  max={1}
                  label="Entrenamiento completado"
                />
              )}
            </div>
            <Icon name="arrow" size={16} />
          </Link>
          <div className="gentle-note">
            <Icon name="spark" size={19} />
            <p>Cada hábito cuenta. Avanza a tu ritmo.</p>
          </div>
        </Panel>
        <section className="avatar-stage">
          <div className="stage-tag">
            <span className="live-dot" /> TU ESPACIO PERSONAL
          </div>
          <div className="avatar-orbit">
            <Avatar style={avatar} />
          </div>
          <h2>
            Tu mejor versión,
            <br />
            <span>un día a la vez.</span>
          </h2>
          <p>Organiza lo que te importa.</p>
        </section>
        <Panel title="Tus finanzas" icon="money">
          <p className="section-caption">RESUMEN PERSONAL · MXN</p>
          {[
            {
              title: "Débito disponible",
              value: finance.debit,
              max: finance.reference,
              detail:
                finance.reference > 0
                  ? `Referencia de liquidez: ${money(finance.reference)}`
                  : "Sin referencia de liquidez",
              color: "green",
            },
            {
              title: "Deuda actual de crédito",
              value: finance.credit,
              max: finance.limit,
              detail: `Límite total: ${money(finance.limit)}`,
              color: "peach",
            },
            {
              title: "Ahorro acumulado",
              value: finance.savings,
              max: finance.target,
              detail: finance.target
                ? `Metas: ${money(finance.goalSaved)} de ${money(finance.target)}`
                : "Sin metas de ahorro configuradas",
              color: "blue",
            },
          ].map((item) => (
            <div className={`finance-summary ${item.color}`} key={item.title}>
              <p>{item.title}</p>
              <strong>
                {money(item.value)}
                <small> MXN</small>
              </strong>
              {item.max > 0 && (
                <Progress
                  value={Math.min(
                    item.title === "Ahorro acumulado"
                      ? finance.goalSaved
                      : item.value,
                    item.max,
                  )}
                  max={item.max}
                  label={item.title}
                />
              )}
              <span>{item.detail}</span>
            </div>
          ))}
          <Link className="text-link" to="/finanzas">
            Explorar finanzas <Icon name="arrow" size={15} />
          </Link>
        </Panel>
      </div>
      <Panel
        title="Tu agenda de hoy"
        icon="calendar"
        className="daily-agenda"
        action={
          <Link className="text-link" to="/agenda">
            Ver agenda <Icon name="arrow" size={15} />
          </Link>
        }
      >
        <div className="agenda-items">
          {[
            {
              time: "08:00",
              title: "Un buen comienzo",
              detail: "Desayuno",
              icon: "food" as const,
            },
            ...(appointment
              ? [
                  {
                    time: "17:30",
                    title: "Consulta de ejemplo",
                    detail: "Medicina general · demostración",
                    icon: "health" as const,
                  },
                ]
              : []),
            {
              time: training.target ? training.time : "Hoy",
              title: training.target
                ? (training.recordedRoutineName ??
                  training.routine?.name ??
                  "Entrenamiento")
                : "Día de descanso",
              detail: training.completed
                ? "Sesión completada"
                : training.active
                  ? "Entrenamiento en curso"
                  : training.scheduled
                    ? "Entrenamiento de ejemplo"
                    : "Sin entrenamiento programado",
              icon: "fitness" as const,
            },
            {
              time: sleep.bedtime,
              title: "Hora de desconectar",
              detail: "Preparar el descanso",
              icon: "moon" as const,
            },
          ].map((item) => (
            <div className="agenda-event" key={`${item.time}-${item.title}`}>
              <span className="soft-icon">
                <Icon name={item.icon} />
              </span>
              <div>
                <small>{item.time}</small>
                <strong>{item.title}</strong>
                <p>{item.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </Panel>
      <Panel
        title="Próximos compromisos financieros"
        icon="calendar"
        className="finance-agenda-home"
      >
        <FinanceDates personalOnly />
      </Panel>
    </>
  );
}

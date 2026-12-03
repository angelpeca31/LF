import { useState } from "react";
import { Link } from "react-router";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  Tooltip,
  AreaChart,
  Area,
  YAxis,
} from "recharts";
import { Avatar } from "../../shared/components/Avatar";
import {
  PageHeading,
  Panel,
  Ring,
  Action,
  Dialog,
} from "../../shared/components/Dashboard";
import { Icon } from "../../shared/components/Icon";
import type { IconName } from "../../shared/components/Icon";
import { useDemo, durationMinutes, formatDuration } from "../../shared/demo";
export function HealthPage() {
  const {
    avatar,
    appointment,
    setAppointment,
    menstrual,
    setMenstrual,
    symptom,
    setSymptom,
  } = useDemo();
  const [dialog, setDialog] = useState<string | null>(null);
  const [month, setMonth] = useState(0);
  return (
    <>
      <PageHeading
        title="Salud"
        subtitle="Un espacio para cuidar de ti y organizar tu bienestar."
        icon="health"
      />
      <div className="health-top">
        <section className="card health-profile">
          <div className="health-avatar">
            <Avatar style={avatar} />
          </div>
          <div>
            <p className="section-caption">TU BIENESTAR PRIMERO</p>
            <h2>Mi salud</h2>
            <span className="positive-badge">
              <Icon name="health" size={18} /> Perfil de ejemplo
            </span>
            <p className="fine-print">
              Sin evaluación médica.
              <br />
              Indicadores ilustrativos.
            </p>
            <Link className="text-link" to="/salud/sueno">
              <Icon name="moon" size={16} /> Mi descanso{" "}
              <Icon name="arrow" size={14} />
            </Link>
          </div>
        </section>
        <Panel title="Próxima consulta" icon="calendar">
          <div className="appointment-card">
            <span className="soft-icon">
              <Icon name="health" size={27} />
            </span>
            <h3>{appointment ? "Medicina general" : "Tu próximo cuidado"}</h3>
            <p>
              <Icon name="calendar" size={17} />
              {appointment
                ? "Hoy · 17:30 h · ejemplo"
                : "Sin consultas registradas"}
            </p>
            <p>
              <Icon name="people" size={17} />
              {appointment
                ? "Profesional de demostración"
                : "Organiza tus citas en un solo lugar"}
            </p>
            <button
              className="text-link"
              onClick={() => setDialog("Nueva cita")}
            >
              {appointment
                ? "Editar cita de ejemplo"
                : "Agregar cita de ejemplo"}
              <Icon name="plus" size={15} />
            </button>
          </div>
        </Panel>
        <Panel title="Indicadores de salud" icon="health">
          <div className="biometrics">
            {[
              { icon: "health", label: "Frecuencia cardiaca", value: "72 ppm" },
              {
                icon: "drop",
                label: "Presión arterial",
                value: "118 / 76 mmHg",
              },
              { icon: "fitness", label: "Peso", value: "69.0 kg" },
              { icon: "height", label: "Estatura", value: "1.73 m" },
            ].map((item) => (
              <div key={item.label}>
                <Icon name={item.icon as IconName} size={21} />
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </div>
            ))}
          </div>
          <p className="fine-print">
            Datos ficticios · no son una valoración médica.
          </p>
        </Panel>
      </div>
      <div className="health-bottom">
        <Panel title="Mis registros" icon="file">
          <div className="record-list">
            {[
              {
                title: "Consultas",
                detail: "Historial y próximas citas",
                icon: "health",
              },
              {
                title: "Recetas",
                detail: "Medicamentos e indicaciones",
                icon: "file",
              },
              {
                title: "Estudios",
                detail: "Resultados y análisis",
                icon: "drop",
              },
              {
                title: "Diagnósticos",
                detail: "Padecimientos y seguimiento",
                icon: "file",
              },
            ].map((item) => (
              <button key={item.title} onClick={() => setDialog(item.title)}>
                <Icon name={item.icon as IconName} />
                <span>
                  <strong>{item.title}</strong>
                  <small>{item.detail}</small>
                </span>
                <Icon name="arrow" size={17} />
              </button>
            ))}
          </div>
        </Panel>
        <Panel title="Historial de salud" icon="calendar">
          <div className="calendar-key">
            <span>
              <i />
              Padecimiento de ejemplo
            </span>
            <span>
              <i />
              Recuperación
            </span>
          </div>
          <div className="month-switch">
            <button
              className="icon-button"
              aria-label="Mes anterior"
              onClick={() => setMonth((value) => value - 1)}
            >
              ‹
            </button>
            <strong>
              {new Intl.DateTimeFormat("es-MX", {
                month: "long",
                year: "numeric",
              }).format(new Date(2026, 11 + month, 1))}
            </strong>
            <button
              className="icon-button"
              aria-label="Mes siguiente"
              onClick={() => setMonth((value) => value + 1)}
            >
              ›
            </button>
          </div>
          <div className="health-calendar" aria-label="Calendario ilustrativo">
            {["L", "M", "X", "J", "V", "S", "D"].map((day, index) => (
              <b key={`day-${index}`} className="calendar-day">
                {day}
              </b>
            ))}
            {Array.from(
              { length: (new Date(2026, 11 + month, 1).getDay() + 6) % 7 },
              (_, index) => (
                <i aria-hidden="true" key={`blank-${index}`} />
              ),
            )}
            {Array.from(
              { length: new Date(2026, 12 + month, 0).getDate() },
              (_, index) => (
                <span
                  className={
                    month === 0 && index >= 9 && index <= 13
                      ? "ill"
                      : month === 0 && index > 13 && index < 21
                        ? "recovered"
                        : ""
                  }
                  key={index}
                >
                  {index + 1}
                </span>
              ),
            )}
          </div>
          <div className="history-summary">
            <div>
              <strong>
                {month === 0
                  ? "Resfriado · ejemplo"
                  : "Sin registros de ejemplo"}
              </strong>
              <p>
                {month === 0
                  ? "10–14 dic · 5 días"
                  : "Selecciona diciembre para ver la muestra."}
              </p>
            </div>
            {month === 0 && (
              <span className="positive-badge">
                <Icon name="check" size={15} />
                Recuperado
              </span>
            )}
          </div>
        </Panel>
        <Panel title="Acciones rápidas" icon="spark">
          <div className="quick-grid">
            <Action icon="calendar" onClick={() => setDialog("Nueva cita")}>
              Nueva cita
            </Action>
            <Action icon="file" onClick={() => setDialog("Recetas")}>
              Ver recetas
            </Action>
            <Action icon="file" onClick={() => setDialog("Estudios")}>
              Ver estudios
            </Action>
            <Action icon="health" onClick={() => setDialog("Síntomas")}>
              Registrar síntoma
            </Action>
          </div>
        </Panel>
      </div>
      <div className="health-footer">
        <Link to="/salud/sueno" className="sleep-link">
          <span className="soft-icon">
            <Icon name="moon" />
          </span>
          <div>
            <strong>Tu descanso también importa</strong>
            <p>Explora tu horario y tu historial de sueño.</p>
          </div>
          <Icon name="arrow" />
        </Link>
        <button
          className="text-link"
          onClick={() => setDialog("Seguimiento menstrual")}
        >
          Seguimiento menstrual opcional <Icon name="arrow" size={15} />
        </button>
      </div>
      {dialog && (
        <Dialog title={dialog} onClose={() => setDialog(null)}>
          {dialog === "Nueva cita" ? (
            <>
              <p>
                Agrega una cita ficticia de medicina general para hoy a las
                17:30. No se contactará a ningún profesional.
              </p>
              <div className="dialog-actions">
                {appointment && (
                  <button
                    className="secondary-button"
                    onClick={() => {
                      setAppointment(false);
                      setDialog(null);
                    }}
                  >
                    Quitar cita
                  </button>
                )}
                <button
                  className="primary-button"
                  onClick={() => {
                    setAppointment(true);
                    setDialog(null);
                  }}
                >
                  Agregar cita de ejemplo
                </button>
              </div>
            </>
          ) : dialog === "Síntomas" ? (
            <>
              <p>
                {symptom
                  ? "Cansancio de ejemplo registrado en esta sesión."
                  : "Puedes simular un registro de cansancio, sin introducir información médica real."}
              </p>
              <button
                className="primary-button"
                onClick={() => setSymptom((value) => !value)}
              >
                {symptom ? "Quitar registro de ejemplo" : "Registrar ejemplo"}
              </button>
              <p role="status" className="fine-print">
                {symptom
                  ? "1 registro de demostración."
                  : "Sin registros de demostración."}
              </p>
            </>
          ) : dialog === "Seguimiento menstrual" ? (
            <>
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={menstrual}
                  onChange={(event) => setMenstrual(event.target.checked)}
                />
                Mostrar vista opcional
              </label>
              {menstrual && (
                <p className="notice">
                  Vista habilitada para esta sesión. El registro de ciclos
                  permanece pendiente del diseño de privacidad.
                </p>
              )}
            </>
          ) : (
            <div className="empty-state">
              <Icon name="file" size={42} />
              <h3>Todo empieza con tu primer registro</h3>
              <p>
                No hay {dialog.toLowerCase()} en esta demostración. La carga de
                documentos y los datos médicos se habilitarán en una fase
                posterior.
              </p>
            </div>
          )}
        </Dialog>
      )}
    </>
  );
}
const previousNights = [
  { day: "Vie", minutes: 435 },
  { day: "Sáb", minutes: 410 },
  { day: "Dom", minutes: 460 },
  { day: "Lun", minutes: 485 },
  { day: "Mar", minutes: 450 },
  { day: "Mié", minutes: 475 },
];
export function SleepPage() {
  const { avatar, sleep, setSleep } = useDemo();
  const [dialog, setDialog] = useState<"schedule" | "goal" | "history" | null>(
    null,
  );
  const minutes = durationMinutes(sleep.bedtime, sleep.wake);
  const data = [...previousNights, { day: "Jue", minutes }];
  return (
    <>
      <PageHeading
        title="Sueño"
        subtitle="Haz espacio para un descanso que te haga bien."
        icon="moon"
      />
      <Link className="text-link back-link" to="/salud">
        ← Volver a Salud
      </Link>
      <div className="sleep-top">
        <section className="card sleep-overview">
          <div className="sleep-avatar">
            <span className="zzz">z Z</span>
            <Avatar style={avatar} sleeping />
          </div>
          <Ring
            value={minutes}
            max={sleep.goal * 60}
            label={formatDuration(minutes)}
            detail={`de ${sleep.goal} h de objetivo`}
          />
          <div className="sleep-stats">
            <h2>Tu descanso</h2>
            <span className="positive-badge">Registro de ejemplo</span>
            {[
              {
                icon: "moon",
                label: "Tiempo de sueño",
                value: formatDuration(minutes),
              },
              {
                icon: "clock",
                label: "Objetivo diario",
                value: `${sleep.goal} h`,
              },
              { icon: "health", label: "Frecuencia media", value: "56 ppm" },
              { icon: "drop", label: "Respiración media", value: "14 rpm" },
            ].map((item) => (
              <div key={item.label}>
                <Icon name={item.icon as IconName} size={21} />
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </div>
            ))}
            <p className="fine-print">
              Biometría ficticia. Duración calculada del horario.
            </p>
          </div>
        </section>
        <Panel title="Últimas 7 noches" icon="moon">
          <div
            className="sleep-chart"
            role="img"
            aria-label={`Duraciones de ejemplo de las siete noches: ${data.map((item) => `${item.day}: ${formatDuration(item.minutes)}`).join(", ")}`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                margin={{ top: 20, right: 0, bottom: 0, left: 0 }}
              >
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "#59647A" }}
                />
                <YAxis hide domain={[0, 600]} />
                <Tooltip
                  formatter={(value) => formatDuration(Number(value))}
                  labelFormatter={(label) => `Noche del ${label}`}
                />
                <Bar
                  dataKey="minutes"
                  name="Tiempo"
                  fill="#AE85EE"
                  radius={[9, 9, 0, 0]}
                  maxBarSize={32}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <button className="text-link" onClick={() => setDialog("history")}>
            Ver historial completo <Icon name="arrow" size={14} />
          </button>
        </Panel>
      </div>
      <div className="sleep-bottom">
        <Panel
          title="Horario de sueño"
          icon="clock"
          action={
            <button className="text-link" onClick={() => setDialog("schedule")}>
              Editar
            </button>
          }
        >
          <div className="schedule-row">
            <Icon name="moon" />
            <span>Hora de dormir</span>
            <strong>{sleep.bedtime}</strong>
          </div>
          <div className="schedule-row">
            <Icon name="clock" />
            <span>Hora de despertar</span>
            <strong>{sleep.wake}</strong>
          </div>
        </Panel>
        <Panel title="Tendencia de duración" icon="spark">
          <div className="trend-layout">
            <div
              className="trend-chart"
              role="img"
              aria-label="Tendencia de duración de sueño de las siete noches de ejemplo"
            >
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data}>
                  <YAxis hide domain={[360, 540]} />
                  <Area
                    dataKey="minutes"
                    type="monotone"
                    stroke="#8B5CF6"
                    strokeWidth={3}
                    fill="#F0E9FF"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="trend-note">
              <strong>
                {formatDuration(
                  Math.round(
                    data.reduce((sum, item) => sum + item.minutes, 0) /
                      data.length,
                  ),
                )}
              </strong>
              <span>promedio ilustrativo</span>
            </div>
          </div>
        </Panel>
        <Panel title="Acciones rápidas" icon="spark">
          <div className="quick-grid three">
            <Action icon="moon" onClick={() => setDialog("schedule")}>
              Registrar sueño
            </Action>
            <Action icon="file" onClick={() => setDialog("history")}>
              Ver historial
            </Action>
            <Action icon="settings" onClick={() => setDialog("goal")}>
              Ajustar objetivo
            </Action>
          </div>
        </Panel>
      </div>
      <Panel
        title="Un momento para desconectar"
        icon="spark"
        className="sleep-tip"
      >
        <div className="tip-content">
          <span className="tip-illustration">
            <Icon name="moon" size={34} />
          </span>
          <p>
            Haz de tu rutina nocturna un momento tranquilo. Puedes empezar por
            reservar unos minutos para desconectar antes de acostarte.
          </p>
        </div>
      </Panel>
      {dialog && (
        <Dialog
          title={
            dialog === "history"
              ? "Historial de ejemplo"
              : dialog === "goal"
                ? "Objetivo de descanso"
                : "Registrar horario de ejemplo"
          }
          onClose={() => setDialog(null)}
        >
          {dialog === "history" ? (
            <div className="sleep-history">
              {data.map((item) => (
                <div key={item.day}>
                  <span>{item.day}</span>
                  <strong>{formatDuration(item.minutes)}</strong>
                </div>
              ))}
            </div>
          ) : (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                const values = new FormData(event.currentTarget);
                setSleep((previous) => ({
                  ...previous,
                  ...(dialog === "goal"
                    ? { goal: Number(values.get("goal")) }
                    : {
                        bedtime: String(values.get("bedtime")),
                        wake: String(values.get("wake")),
                      }),
                }));
                setDialog(null);
              }}
            >
              {dialog === "goal" ? (
                <label>
                  Objetivo ilustrativo
                  <select name="goal" defaultValue={sleep.goal}>
                    {[6, 7, 8, 9, 10].map((value) => (
                      <option value={value} key={value}>
                        {value} horas
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <>
                  <label>
                    Hora de dormir
                    <input
                      type="time"
                      name="bedtime"
                      required
                      defaultValue={sleep.bedtime}
                    />
                  </label>
                  <label>
                    Hora de despertar
                    <input
                      type="time"
                      name="wake"
                      required
                      defaultValue={sleep.wake}
                    />
                  </label>
                </>
              )}
              <p className="fine-print">
                El horario calcula una duración, sin descontar despertares. No
                mide calidad ni eficiencia del sueño.
              </p>
              <button className="primary-button" type="submit">
                Guardar ejemplo
              </button>
            </form>
          )}
        </Dialog>
      )}
    </>
  );
}

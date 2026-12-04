import { useState } from "react";
import { useFitness } from "../data/FitnessProvider";
import { analytics } from "../engine/TrainingAnalyticsService";
import { exerciseCatalog, exerciseProgress } from "../domain/training";
import { ExerciseLibrary } from "../data/exerciseLibrary";
import { Panel, Progress } from "../../../shared/components/Dashboard";
import { MetricChart } from "./MetricChart";
export function TrainingAnalytics() {
  const { state } = useFitness();
  const [days, setDays] = useState(30);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [exercise, setExercise] = useState("squat");
  const stats = analytics(
    state,
    days,
    days === 0 ? from : undefined,
    days === 0 && to ? to : undefined,
  );
  const records = exerciseProgress(state, exercise).filter(
    (item) => item.date >= stats.from && item.date <= stats.to,
  );
  const muscles = ExerciseLibrary.flatMap((item) => item.primary)
    .filter((item, index, all) => all.indexOf(item) === index)
    .map((name) => ({
      name,
      sets: stats.strength
        .flatMap((session) => session.exercises)
        .filter(
          (item) =>
            !item.skipped &&
            ExerciseLibrary.find(
              (row) => row.id === item.exerciseId,
            )?.primary.includes(name),
        )
        .reduce(
          (sum, item) => sum + item.sets.filter((row) => row.done).length,
          0,
        ),
    }))
    .filter((item) => item.sets > 0);
  const distribution = [
    { name: "Fuerza", value: stats.strength.length },
    ...Array.from(new Set(stats.cardio.map((item) => item.modality))).map(
      (name) => ({
        name,
        value: stats.cardio.filter((item) => item.modality === name).length,
      }),
    ),
  ];
  return (
    <section>
      <div className="plan-toolbar">
        <label>
          Periodo
          <select
            value={days}
            onChange={(event) => setDays(Number(event.target.value))}
          >
            {[
              [7, "Últimos 7 días"],
              [30, "Últimos 30 días"],
              [90, "Últimos 90 días"],
              [183, "Últimos 6 meses"],
              [365, "Último año"],
              [0, "Personalizado"],
            ].map(([value, label]) => (
              <option value={value} key={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        {days === 0 && (
          <>
            <label>
              Desde
              <input
                type="date"
                value={from}
                onInput={(event) => setFrom(event.currentTarget.value)}
              />
            </label>
            <label>
              Hasta
              <input
                type="date"
                value={to}
                onInput={(event) => setTo(event.currentTarget.value)}
              />
            </label>
          </>
        )}
      </div>
      {days === 0 && (!from || !to || from > to) ? (
        <p className="notice">
          Elige un periodo válido para mostrar resultados.
        </p>
      ) : (
        <>
          <div className="fitness-kpis">
            {[
              { label: "Sesiones registradas", value: stats.count },
              { label: "Tiempo acumulado", value: `${stats.minutes} min` },
              {
                label: "Volumen externo",
                value: `${stats.volume.toLocaleString("es-MX")} kg·rep`,
              },
              {
                label: "Distancia registrada",
                value: `${stats.distance.toLocaleString("es-MX")} km`,
              },
              {
                label: "Plan completado",
                value: stats.scheduled
                  ? `${stats.completed}/${stats.scheduled}`
                  : "Sin plan en el periodo",
              },
              { label: "Pendientes del plan", value: stats.pending },
            ].map((item) => (
              <div className="card" key={item.label}>
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </div>
            ))}
          </div>
          {!stats.count && (
            <div className="empty-state">
              <h3>Todavía no hay resultados en este periodo</h3>
              <p>
                Registra sesiones para comparar carga, tiempo, distancia y
                objetivos. No se dibujan tendencias ficticias.
              </p>
            </div>
          )}
          <div className="fitness-history-grid">
            <Panel title="Distribución de actividades" icon="fitness">
              {distribution
                .filter((item) => item.value > 0)
                .map((item) => (
                  <div className="category-report" key={item.name}>
                    <div>
                      <span>{item.name}</span>
                      <strong>{item.value} sesiones</strong>
                    </div>
                    <Progress
                      value={item.value}
                      max={stats.count}
                      label={`Sesiones de ${item.name}`}
                    />
                  </div>
                ))}
            </Panel>
            <Panel title="Distribución muscular" icon="people">
              {muscles.map((item) => (
                <div className="category-report" key={item.name}>
                  <div>
                    <span>{item.name}</span>
                    <strong>{item.sets} series</strong>
                  </div>
                  <Progress
                    value={item.sets}
                    max={Math.max(...muscles.map((row) => row.sets))}
                    label={`Series de ${item.name}`}
                  />
                </div>
              ))}
              <p className="fine-print">
                Series por músculo principal; una serie puede involucrar varios
                grupos y no representa fatiga estimada.
              </p>
            </Panel>
          </div>
          <Panel
            title="Evolución de cargas y repeticiones"
            icon="spark"
            className="fitness-section"
          >
            <label>
              Ejercicio
              <select
                value={exercise}
                onChange={(event) => setExercise(event.target.value)}
              >
                {exerciseCatalog.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            {records.length ? (
              <div className="exercise-records">
                <MetricChart
                  label="Carga máxima externa registrada"
                  unit="kg"
                  values={records.map((item) => ({
                    date: item.date,
                    value: item.maxWeight,
                  }))}
                />
                <MetricChart
                  label="Repeticiones registradas"
                  unit="reps"
                  values={records.map((item) => ({
                    date: item.date,
                    value: item.reps,
                  }))}
                />
                <table>
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Carga máxima externa</th>
                      <th>Repeticiones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((item) => (
                      <tr key={item.id}>
                        <td>{item.date}</td>
                        <td>{item.maxWeight} kg</td>
                        <td>{item.reps}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="fine-print">
                  Marca registrada en el periodo:{" "}
                  {Math.max(...records.map((item) => item.maxWeight))} kg
                  externos. No equivale a una prueba de 1RM.
                </p>
              </div>
            ) : (
              <p className="notice">Sin registros de este ejercicio.</p>
            )}
          </Panel>
          <Panel
            title="Actividades cardiovasculares"
            icon="health"
            className="fitness-section"
          >
            {stats.cardio.map((item) => (
              <div className="history-exercise" key={item.id}>
                <strong>
                  {item.date} · {item.modality}
                </strong>
                <p>
                  {item.minutes} min ·{" "}
                  {item.distance === null
                    ? "Sin distancia"
                    : `${item.distance} km`}
                  {item.distance && item.distance > 0
                    ? ` · ritmo medio ${(item.minutes / item.distance).toFixed(2)} min/km`
                    : ""}{" "}
                  ·{" "}
                  {item.heartRate === null
                    ? "Frecuencia no registrada"
                    : `${item.heartRate} ppm`}{" "}
                  · RPE {item.rpe}
                </p>
              </div>
            ))}
          </Panel>
        </>
      )}
    </section>
  );
}

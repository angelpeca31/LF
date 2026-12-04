import { useState } from "react";
import { useFitness } from "../data/FitnessProvider";
import { localDate } from "../domain/training";
export function CardioRecorder() {
  const { state, update } = useFitness();
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const plan = state.workspace!.plans.find(
    (item) => item.id === state.workspace!.activePlanId,
  );
  const planned =
    plan?.sessions.filter(
      (item) =>
        item.date === localDate() &&
        item.modality !== "Fuerza" &&
        item.status === "pending",
    ) ?? [];
  return (
    <div className="card cardio-recorder">
      <h2>Registrar cardio o movilidad</h2>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const data = new FormData(form);
          const minutes = Number(data.get("minutes")),
            distance =
              data.get("distance") === "" ? null : Number(data.get("distance")),
            heartRate =
              data.get("heart") === "" ? null : Number(data.get("heart")),
            rpe = Number(data.get("rpe"));
          const id = String(data.get("planned"));
          try {
            if (
              !Number.isFinite(minutes) ||
              minutes < 1 ||
              minutes > 600 ||
              !Number.isInteger(minutes) ||
              (distance !== null &&
                (!Number.isFinite(distance) ||
                  distance < 0 ||
                  distance > 1000)) ||
              (heartRate !== null &&
                (!Number.isFinite(heartRate) ||
                  heartRate < 25 ||
                  heartRate > 240)) ||
              !Number.isFinite(rpe) ||
              rpe < 0 ||
              rpe > 10
            )
              throw new Error(
                "Revisa duración, distancia, frecuencia y esfuerzo.",
              );
            if (
              id &&
              state.workspace!.cardio.some((item) => item.planSessionId === id)
            )
              throw new Error("Esta sesión ya tiene un registro.");
            const session = planned.find((item) => item.id === id);
            const modality = String(data.get("modality"));
            if (session && session.modality !== modality)
              throw new Error(
                "La modalidad debe coincidir con la sesión programada.",
              );
            update((previous) => ({
              ...previous,
              workspace: {
                ...previous.workspace!,
                cardio: [
                  ...previous.workspace!.cardio,
                  {
                    id: crypto.randomUUID(),
                    ownerId: previous.workspace!.ownerId,
                    date: localDate(),
                    modality,
                    minutes,
                    distance,
                    heartRate,
                    rpe,
                    planSessionId: id || undefined,
                    notes: String(data.get("notes")),
                  },
                ],
                plans: previous.workspace!.plans.map((item) =>
                  item.id === previous.workspace!.activePlanId
                    ? {
                        ...item,
                        sessions: item.sessions.map((row) =>
                          row.id === id ? { ...row, status: "completed" } : row,
                        ),
                      }
                    : item,
                ),
              },
            }));
            form.reset();
            setError("");
            setSaved(
              "Actividad registrada; el plan y las estadísticas se actualizaron.",
            );
          } catch (reason) {
            setError((reason as Error).message);
          }
        }}
      >
        <label>
          Vincular sesión de hoy
          <select name="planned">
            <option value="">Actividad fuera del plan</option>
            {planned.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Modalidad
          <select name="modality">
            {[
              "Running",
              "Ciclismo",
              "Natación",
              "Caminata",
              "Movilidad",
              "Básquetbol",
              "Fútbol",
              "Yoga",
              "Otros deportes",
            ].map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <div className="form-columns">
          <label>
            Duración (min)
            <input name="minutes" type="number" min="1" max="600" required />
          </label>
          <label>
            Distancia (km, opcional)
            <input
              name="distance"
              type="number"
              min="0"
              max="1000"
              step="0.01"
            />
          </label>
          <label>
            Frecuencia media (ppm, opcional)
            <input name="heart" type="number" min="25" max="240" />
          </label>
          <label>
            RPE (0–10)
            <input
              name="rpe"
              type="number"
              min="0"
              max="10"
              step="0.5"
              required
            />
          </label>
        </div>
        <label>
          Notas (opcional)
          <input name="notes" maxLength={300} />
        </label>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <p role="status" className="fine-print">
          {saved}
        </p>
        <button className="primary-button" type="submit">
          Guardar actividad
        </button>
      </form>
      <p className="fine-print">
        Registro manual. No hay captura GPS ni sincronización con dispositivos.
        El ritmo se calcula únicamente cuando hay distancia y duración
        registradas.
      </p>
    </div>
  );
}

import { Link } from "react-router";
import { useFitness } from "../data/FitnessProvider";
import { dailyTraining } from "../domain/training";
export function TrainingAgenda() {
  const { state } = useFitness();
  const today = dailyTraining(state);
  return (
    <div className="training-agenda">
      <span>
        {today.target
          ? `${state.preferences.time} · ${today.recordedRoutineName ?? today.routine?.name ?? "Entrenamiento"}`
          : "Hoy · Día de descanso"}
      </span>
      <Link className="text-link" to="/fitness">
        {today.completed
          ? "Sesión completada"
          : today.active
            ? "Continuar sesión"
            : today.target
              ? "Ver entrenamiento"
              : "Ver plan semanal"}
      </Link>
    </div>
  );
}

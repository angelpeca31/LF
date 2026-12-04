import { useFitness } from "../data/FitnessProvider";
export function ActivitySummary() {
  const { state } = useFitness();
  const w = state.workspace!;
  if (!w.shareActivity) return null;
  const plan = w.plans.find((item) => item.id === w.activePlanId);
  return (
    <div className="notice">
      <strong>Contexto deportivo compartido</strong>
      <p>
        Objetivo: {String(w.draft.answers.P07 ?? "Sin definir")} ·{" "}
        {w.draft.availability.filter((day) => day.enabled).length} días
        disponibles ·{" "}
        {plan
          ? `${plan.sessions.length} sesiones en 28 días`
          : "Sin plan aprobado"}
        .
      </p>
      <p className="fine-print">
        Solo contexto autorizado. El menú de ejemplo no se modifica
        automáticamente ni estima requerimientos energéticos.
      </p>
    </div>
  );
}

import type { FitnessState } from "../domain/training";
import { sessionVolume, localDate } from "../domain/training";
import { plusDays } from "../domain/workspace";
export function analytics(
  state: FitnessState,
  days = 30,
  from?: string,
  to = localDate(),
) {
  const start = from ?? plusDays(to, -days + 1);
  const strength = state.sessions.filter(
    (item) =>
      item.status === "completed" && item.date >= start && item.date <= to,
  );
  const cardio = (state.workspace?.cardio ?? []).filter(
    (item) => item.date >= start && item.date <= to,
  );
  const plan = state.workspace?.plans.find(
    (item) => item.id === state.workspace?.activePlanId,
  );
  const planned =
    plan?.sessions.filter((item) => item.date >= start && item.date <= to) ??
    [];
  const completed = planned.filter(
    (item) => item.status === "completed",
  ).length;
  return {
    from: start,
    to,
    count: strength.length + cardio.length,
    minutes:
      strength.reduce((sum, item) => sum + item.minutes, 0) +
      cardio.reduce((sum, item) => sum + item.minutes, 0),
    volume: strength.reduce((sum, item) => sum + sessionVolume(item), 0),
    distance: cardio.reduce((sum, item) => sum + (item.distance ?? 0), 0),
    scheduled: planned.length,
    completed,
    pending: planned.filter((item) => item.status === "pending").length,
    strength,
    cardio,
  };
}

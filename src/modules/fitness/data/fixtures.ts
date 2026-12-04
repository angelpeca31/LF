import { localDate, weekday } from "../domain/training";
import type { FitnessState } from "../domain/training";
import { createWorkspace } from "../domain/workspace";
export function initialFitness(): FitnessState {
  const day = weekday(localDate());
  return {
    workspace: createWorkspace(),
    preferences: {
      goal: "Constancia",
      level: "Principiante",
      equipment: "Mancuernas",
      days: [day, ((day + 1) % 7) + 1, ((day + 3) % 7) + 1].sort(
        (a, b) => a - b,
      ),
      minutes: 35,
      time: "18:00",
      routineId: "full",
    },
    routines: [
      {
        id: "full",
        name: "Cuerpo completo · ejemplo",
        exercises: [
          {
            id: "squat-row",
            exerciseId: "squat",
            sets: 2,
            reps: 10,
            weight: 0,
            rest: 60,
          },
          {
            id: "row-row",
            exerciseId: "row",
            sets: 2,
            reps: 10,
            weight: 5,
            rest: 60,
          },
          {
            id: "press-row",
            exerciseId: "press",
            sets: 2,
            reps: 10,
            weight: 5,
            rest: 60,
          },
        ],
      },
      {
        id: "body",
        name: "Peso corporal · ejemplo",
        exercises: [
          {
            id: "bridge-row",
            exerciseId: "bridge",
            sets: 2,
            reps: 12,
            weight: 0,
            rest: 45,
          },
          {
            id: "push-row",
            exerciseId: "pushup",
            sets: 2,
            reps: 8,
            weight: 0,
            rest: 60,
          },
        ],
      },
    ],
    sessions: [],
  };
}

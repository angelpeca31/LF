import { createContext, useContext, useState } from "react";
import type { ReactNode } from "react";
import { initialAvatar } from "./components/Avatar";
import type { AvatarStyle } from "./components/Avatar";
export const meals = [
  {
    name: "Desayuno",
    detail: "Avena, yogur y frutos rojos",
    kcal: 480,
    protein: 25,
    carbs: 62,
    fat: 15,
  },
  {
    name: "Comida",
    detail: "Bowl de pollo, arroz y aguacate",
    kcal: 720,
    protein: 48,
    carbs: 82,
    fat: 22,
  },
  {
    name: "Cena",
    detail: "Tostadas con huevo y ensalada",
    kcal: 520,
    protein: 28,
    carbs: 48,
    fat: 24,
  },
];
export function durationMinutes(bedtime: string, wake: string) {
  const toMinutes = (value: string) => {
    const [h, m] = value.split(":").map(Number);
    return h * 60 + m;
  };
  return (toMinutes(wake) - toMinutes(bedtime) + 1440) % 1440;
}
export function formatDuration(minutes: number) {
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}
function useDemoState() {
  const [avatar, setAvatar] = useState<AvatarStyle>(initialAvatar);
  const [completed, setCompleted] = useState<number[]>([0, 1]);
  const [sleep, setSleep] = useState({
    bedtime: "22:45",
    wake: "06:30",
    goal: 8,
  });
  const [appointment, setAppointment] = useState(false);
  const [goal, setGoal] = useState("Ganar masa muscular");
  const [shopping, setShopping] = useState<string[]>([]);
  const [vegetarian, setVegetarian] = useState(false);
  const [menstrual, setMenstrual] = useState(false);
  const [symptom, setSymptom] = useState(false);
  return {
    avatar,
    setAvatar,
    completed,
    setCompleted,
    sleep,
    setSleep,
    appointment,
    setAppointment,
    goal,
    setGoal,
    shopping,
    setShopping,
    vegetarian,
    setVegetarian,
    menstrual,
    setMenstrual,
    symptom,
    setSymptom,
  };
}
const DemoContext = createContext<ReturnType<typeof useDemoState> | null>(null);
export function DemoProvider({ children }: { children: ReactNode }) {
  const state = useDemoState();
  return <DemoContext.Provider value={state}>{children}</DemoContext.Provider>;
}
export function useDemo() {
  const state = useContext(DemoContext);
  if (!state) throw new Error("DemoProvider requerido");
  return state;
}

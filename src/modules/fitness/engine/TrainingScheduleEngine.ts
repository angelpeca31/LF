import type { AssessmentDraft } from "../domain/workspace";
import { plusDays } from "../domain/workspace";
import { weekday } from "../domain/training";
export function scheduleDays(draft: AssessmentDraft, start: string) {
  return Array.from({ length: 28 }, (_, i) => plusDays(start, i)).flatMap(
    (date) => {
      const day = draft.availability.find(
        (item) => item.day === weekday(date) && item.enabled,
      );
      return day ? [{ date, day }] : [];
    },
  );
}
export function overlaps(
  date: string,
  time: string,
  minutes: number,
  events: { date: string; time: string; minutes: number; id?: string }[],
  ignoreId?: string,
) {
  const n = (value: string) =>
    Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
  return events.some(
    (event) =>
      (ignoreId === undefined || event.id !== ignoreId) &&
      event.date === date &&
      n(time) < n(event.time) + event.minutes &&
      n(event.time) < n(time) + minutes,
  );
}

import { Icon } from "../../../shared/components/Icon";
import type { IconName } from "../../../shared/components/Icon";
const icons: IconName[] = [
  "fitness",
  "drop",
  "settings",
  "fitness",
  "health",
  "clock",
  "spark",
  "spark",
  "moon",
  "check",
  "health",
  "calendar",
];
export function GoalCards({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="goal-cards" role="group" aria-label="Objetivos deportivos">
      {options.map((option, index) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          className={value === option ? "selected" : ""}
          onClick={() => onChange(option)}
        >
          <Icon name={icons[index % icons.length]} />
          <span>{option}</span>
        </button>
      ))}
    </div>
  );
}

import type { ReactNode } from "react";
export function MuscleHighlight({
  name,
  primary,
  secondary = [],
  enabled,
  children,
}: {
  name: string;
  primary: string[];
  secondary?: string[];
  enabled: boolean;
  children: ReactNode;
}) {
  const category = primary.includes(name)
    ? "primary"
    : secondary.includes(name)
      ? "secondary"
      : null;
  if (!enabled || !category) return null;
  return (
    <g
      data-muscle={name}
      data-muscle-role={category}
      fill={category === "primary" ? "#b765dc" : "#edaf65"}
      fillOpacity=".68"
      stroke={category === "primary" ? "#9251b7" : "#c78a45"}
      strokeWidth=".6"
    >
      {children}
    </g>
  );
}

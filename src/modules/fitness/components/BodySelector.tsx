import { useState } from "react";
export const bodyAreas = [
  "Cuello",
  "Hombros",
  "Codos",
  "Muñecas",
  "Espalda alta",
  "Espalda baja",
  "Cadera",
  "Rodillas",
  "Tobillos",
  "Otras zonas",
];
export const muscleGroups = [
  "Pecho",
  "Espalda",
  "Hombros",
  "Bíceps",
  "Tríceps",
  "Antebrazos",
  "Abdomen",
  "Glúteos",
  "Cuádriceps",
  "Isquiotibiales",
  "Pantorrillas",
];
export function BodySelector({
  selected,
  onChange,
  muscles = false,
}: {
  selected: string[];
  onChange: (values: string[]) => void;
  muscles?: boolean;
}) {
  const [back, setBack] = useState(false);
  const names = muscles ? muscleGroups : bodyAreas;
  const points = muscles
    ? [
        [90, 88],
        [90, 110],
        [50, 80],
        [48, 118],
        [132, 118],
        [40, 154],
        [90, 150],
        [90, 187],
        [70, 230],
        [110, 230],
        [90, 275],
      ]
    : [
        [90, 54],
        [48, 82],
        [42, 122],
        [38, 160],
        [90, 95],
        [90, 140],
        [90, 178],
        [70, 237],
        [70, 290],
        [140, 315],
      ];
  function toggle(name: string) {
    onChange(
      selected.includes(name)
        ? selected.filter((value) => value !== name)
        : [...selected, name],
    );
  }
  return (
    <div className="body-selector">
      <button
        type="button"
        className="text-link"
        onClick={() => setBack((value) => !value)}
      >
        Vista {back ? "posterior" : "frontal"} · cambiar
      </button>
      <div>
        <svg
          viewBox="0 0 180 345"
          role="group"
          aria-label={
            muscles
              ? "Mapa de grupos musculares"
              : "Selector de zonas corporales"
          }
        >
          <path
            d="M74 60h32l24 21 16 81-14 5-20-62 7 70-10 122H93l-3-94-4 94H70L61 175l7-70-20 62-14-5 16-81Z"
            fill="#E5DBF4"
            stroke="#B8A4D6"
          />
          <circle cx="90" cy="31" r="24" fill="#E5DBF4" stroke="#B8A4D6" />
          <path
            d={
              back
                ? "M90 65v104M65 91q25 17 50 0M73 180q17-12 34 0"
                : "M68 84q22 10 44 0M90 94v70M71 124h38"
            }
            fill="none"
            stroke="#B8A4D6"
            strokeWidth="2"
          />
          {names.map((name, index) => (
            <g
              key={name}
              role="button"
              tabIndex={0}
              aria-label={name}
              aria-pressed={selected.includes(name)}
              onClick={() => toggle(name)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  toggle(name);
                }
              }}
            >
              <circle
                cx={points[index][0]}
                cy={points[index][1]}
                r="12"
                fill={selected.includes(name) ? "#9A61DF" : "#fff"}
                stroke="#9A61DF"
              />
              <text
                x={points[index][0]}
                y={points[index][1] + 4}
                textAnchor="middle"
                fontSize="10"
                fill={selected.includes(name) ? "#fff" : "#725389"}
              >
                {index + 1}
              </text>
            </g>
          ))}
        </svg>
        <div className="body-options">
          {names.map((name, index) => (
            <button
              key={name}
              type="button"
              className={selected.includes(name) ? "selected" : ""}
              aria-pressed={selected.includes(name)}
              onClick={() => toggle(name)}
            >
              {index + 1}. {name}
            </button>
          ))}
        </div>
      </div>
      <p className="fine-print">
        Selección orientativa; no representa un diagnóstico ni modifica el
        cuerpo del avatar.
      </p>
    </div>
  );
}

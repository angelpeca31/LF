export function MetricChart({
  values,
  label,
  unit,
}: {
  values: { date: string; value: number }[];
  label: string;
  unit: string;
}) {
  if (!values.length) return null;
  const max = Math.max(1, ...values.map((item) => item.value));
  const points = values.map((item, index) => ({
    x: 30 + (values.length === 1 ? 155 : (index / (values.length - 1)) * 310),
    y: 130 - (item.value / max) * 95,
    ...item,
  }));
  return (
    <figure className="metric-chart">
      <figcaption>{label}</figcaption>
      <svg
        viewBox="0 0 370 165"
        role="img"
        aria-label={values
          .map((item) => `${item.date}: ${item.value} ${unit}`)
          .join("; ")}
      >
        <path d="M30 20v115h310" stroke="#CEBCE0" fill="none" />
        {points.length > 1 && (
          <polyline
            points={points.map((item) => `${item.x},${item.y}`).join(" ")}
            fill="none"
            stroke="#9B68D2"
            strokeWidth="3"
          />
        )}
        {points.map((item, index) => (
          <g key={index}>
            <circle cx={item.x} cy={item.y} r="5" fill="#9B68D2">
              <title>
                {item.date}: {item.value} {unit}
              </title>
            </circle>
            {(index === 0 || index === points.length - 1) && (
              <>
                <text
                  x={item.x}
                  y="155"
                  textAnchor="middle"
                  fontSize="10"
                  fill="#81708E"
                >
                  {item.date.slice(5)}
                </text>
                <text
                  x={item.x}
                  y={Math.max(16, item.y - 12)}
                  textAnchor="middle"
                  fontSize="10"
                  fill="#81708E"
                >
                  {item.value} {unit}
                </text>
              </>
            )}
          </g>
        ))}
      </svg>
    </figure>
  );
}

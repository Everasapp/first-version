export function SimpleLineChart({
  points,
  caption,
  unit = "sessioni",
}: {
  points: Array<{ label: string; value: number }>;
  caption?: string;
  unit?: string;
}) {
  const max = Math.max(...points.map((point) => point.value), 1);
  const width = 360;
  const height = 168;
  const padL = 28;
  const padR = 12;
  const padT = 16;
  const padB = 28;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;

  const coords = points.map((point, index) => {
    const x = padL + (index / Math.max(points.length - 1, 1)) * chartW;
    const y = padT + chartH - (point.value / max) * chartH;
    return { ...point, x, y };
  });

  const line = coords
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
    .join(" ");

  const area =
    coords.length > 1
      ? `${line} L ${coords[coords.length - 1].x.toFixed(1)} ${(padT + chartH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + chartH).toFixed(1)} Z`
      : "";

  return (
    <figure className="w-full">
      <div className="mb-2 flex items-end justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ef-text-secondary)]">
          Andamento demo
        </p>
        <p className="text-xs text-[var(--ef-text-secondary)]">Unità: {unit}</p>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label={caption ?? `Grafico ${unit}`}
      >
        <defs>
          <linearGradient id="ef-chart-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#22D3C5" stopOpacity="0.45" />
            <stop offset="55%" stopColor="#8B5CF6" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0.02" />
          </linearGradient>
          <linearGradient id="ef-chart-stroke" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#22D3C5" />
            <stop offset="100%" stopColor="#8B5CF6" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75, 1].map((step) => {
          const y = padT + chartH - step * chartH;
          return (
            <line
              key={step}
              x1={padL}
              x2={width - padR}
              y1={y}
              y2={y}
              stroke="#293550"
              strokeDasharray="4 6"
              strokeWidth="1"
            />
          );
        })}

        {area ? <path d={area} fill="url(#ef-chart-fill)" /> : null}
        <path
          d={line}
          fill="none"
          stroke="url(#ef-chart-stroke)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {coords.map((point) => (
          <g key={point.label}>
            <circle cx={point.x} cy={point.y} r="5" fill="#0B1026" stroke="#F8FAFC" strokeWidth="2" />
            <text
              x={point.x}
              y={height - 8}
              textAnchor="middle"
              fill="#A4AEC4"
              fontSize="11"
              fontFamily="Inter, sans-serif"
            >
              {point.label}
            </text>
            <text
              x={point.x}
              y={point.y - 10}
              textAnchor="middle"
              fill="#F8FAFC"
              fontSize="11"
              fontWeight="700"
              fontFamily="Inter, sans-serif"
            >
              {point.value}
            </text>
          </g>
        ))}
      </svg>
      {caption ? (
        <figcaption className="mt-2 text-[11px] leading-relaxed text-[var(--ef-text-secondary)]">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}

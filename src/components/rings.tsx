export function Rings({ weeks, spot, size, label = "#f1f3f5" }: { weeks: number[]; spot: string; size: number; label?: string }) {
  const c = size / 2;
  const outer = size * 0.488;
  const inner = size * 0.2;
  const gap = (outer - inner) / Math.max(1, weeks.length);
  const max = Math.max(1, ...weeks);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={c} cy={c} r={outer + size * 0.01} fill="#000" />
      {weeks.map((v, w) => (
        <circle
          key={w}
          cx={c}
          cy={c}
          r={outer - gap * (w + 0.5)}
          fill="none"
          stroke={v > 0 ? spot : "#262626"}
          strokeOpacity={v > 0 ? 0.2 + 0.8 * Math.sqrt(v / max) : 1}
          strokeWidth={gap * 0.72}
        />
      ))}
      <circle cx={c} cy={c} r={inner - size * 0.014} fill={label} />
      <circle cx={c} cy={c} r={size * 0.012} fill="#000" />
    </svg>
  );
}

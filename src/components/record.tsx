import type { CSSProperties, ReactNode } from "react";

type Props = {
  calendar: number[];
  spot: string;
  activeBar?: number | null;
  spinning?: boolean;
  rpm?: string;
  label?: ReactNode;
  labelColor?: string;
  className?: string;
  title?: string;
  hole?: number;
  reveal?: boolean;
};

const SIZE = 1000;
const C = SIZE / 2;
const OUTER = 488;

function arc(r: number, a0: number, a1: number) {
  const p = (a: number) => [C + r * Math.cos(a), C + r * Math.sin(a)].map((v) => v.toFixed(1)).join(" ");
  return `M ${p(a0)} A ${r} ${r} 0 0 1 ${p(a1)}`;
}

export function grooves(calendar: number[], hole = 0.19) {
  const INNER = hole * SIZE + 14;
  const weeks = Math.max(1, Math.floor(calendar.length / 7));
  const gap = (OUTER - INNER) / weeks;
  const max = Math.max(1, ...calendar);
  const out: { d: string; level: number; week: number; width: number }[] = [];
  for (let w = 0; w < weeks; w++) {
    const r = OUTER - gap * (w + 0.5);
    for (let day = 0; day < 7; day++) {
      const v = calendar[w * 7 + day];
      if (v === undefined || v < 0) continue;
      const a0 = (day / 7) * Math.PI * 2 - Math.PI / 2 + 0.006;
      const a1 = ((day + 1) / 7) * Math.PI * 2 - Math.PI / 2 - 0.006;
      out.push({ d: arc(r, a0, a1), level: v === 0 ? 0 : Math.sqrt(v / max), week: w, width: gap * 0.72 });
    }
  }
  return { paths: out, gap, weeks };
}

export function Record({ calendar, spot, activeBar = null, spinning = true, rpm, label, labelColor, className, title, hole = 0.19, reveal = false }: Props) {
  const { paths, gap, weeks } = grooves(calendar, hole);
  const style = {
    "--rpm": rpm ?? "16s",
    "--spin-state": spinning ? "running" : "paused",
  } as CSSProperties;
  const needleR = activeBar === null ? null : OUTER - gap * (Math.min(activeBar, weeks - 1) + 0.5);

  return (
    <div className={`relative aspect-square ${className ?? ""}`} style={style}>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 h-full w-full" role="img" aria-label={title ?? "Contribution calendar pressed as a record"}>
        <defs>
          <linearGradient id="sheen" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0.3" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.48" stopColor="#fff" stopOpacity="0.16" />
            <stop offset="0.52" stopColor="#fff" stopOpacity="0.16" />
            <stop offset="0.7" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <circle cx={C} cy={C} r={OUTER + 10} fill="#000" />
        <g className="spin">
          {paths.map((p, i) => (
            <path
              key={i}
              d={p.d}
              fill="none"
              strokeWidth={p.width}
              stroke={p.level === 0 ? "#262626" : spot}
              strokeOpacity={p.level === 0 ? 1 : 0.2 + p.level * 0.8}
              strokeLinecap="butt"
              className={reveal ? "groove-in" : undefined}
              style={reveal ? { animationDelay: `${p.week * 22}ms` } : undefined}
            />
          ))}
        </g>
        {needleR !== null && (
          <circle cx={C} cy={C} r={needleR} fill="none" stroke="#fff" strokeOpacity="0.85" strokeWidth={Math.max(2, gap * 0.3)} />
        )}
        <circle cx={C} cy={C} r={OUTER + 10} fill="url(#sheen)" pointerEvents="none" />
        <circle cx={C} cy={C} r={hole * SIZE} fill={labelColor ?? spot} />
        {!label && <circle cx={C} cy={C} r={9} fill="#000" />}
      </svg>
      {label && (
        <div
          className="absolute flex items-center justify-center rounded-full text-center text-ink"
          style={{ inset: `${(0.5 - hole) * 100}%` }}
        >
          {label}
        </div>
      )}
    </div>
  );
}

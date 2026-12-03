import type { CSSProperties, ReactNode } from "react";

type Props = {
  stripe: string;
  progress?: number;
  spinning?: boolean;
  side?: "A" | "B";
  label?: ReactNode;
  title?: string;
  className?: string;
  uid?: string;
};

const HUB_TEETH = Array.from({ length: 6 }, (_, i) => i * 60);

function Hub({ cx, cy, pack }: { cx: number; cy: number; pack: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={pack} fill="#3b2a22" />
      <circle cx={cx} cy={cy} r={pack} fill="none" stroke="#000" strokeOpacity="0.35" strokeWidth="1.5" />
      <g className="spin">
        <circle cx={cx} cy={cy} r={19} fill="#eceef0" />
        {HUB_TEETH.map((deg) => (
          <rect key={deg} x={cx - 3} y={cy - 19} width={6} height={9} fill="#2a2f3c" transform={`rotate(${deg} ${cx} ${cy})`} />
        ))}
        <circle cx={cx} cy={cy} r={7} fill="#2a2f3c" />
      </g>
    </g>
  );
}

export function Cassette({ stripe, progress = 0, spinning = false, side = "A", label, title, className, uid = "tape" }: Props) {
  const p = Math.min(1, Math.max(0, progress));
  const left = 24 + 40 * (1 - p);
  const right = 24 + 40 * p;
  const style = { "--spin-state": spinning ? "running" : "paused" } as CSSProperties;

  return (
    <div className={`relative aspect-[640/400] w-full ${className ?? ""}`} style={style}>
      <svg viewBox="0 0 640 400" className="absolute inset-0 h-full w-full" role="img" aria-label={title ?? "A cassette tape"}>
        <defs>
          <linearGradient id={`${uid}-shell`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#353b4a" />
            <stop offset="1" stopColor="#1d212b" />
          </linearGradient>
          <clipPath id={`${uid}-window`}>
            <rect x="170" y="128" width="300" height="74" rx="37" />
          </clipPath>
        </defs>
        <rect x="4" y="4" width="632" height="392" rx="22" fill={`url(#${uid}-shell)`} stroke="#0b0d12" strokeWidth="3" />
        <rect x="14" y="14" width="612" height="372" rx="16" fill="none" stroke="#fff" strokeOpacity="0.06" strokeWidth="2" />
        {[
          [26, 26],
          [614, 26],
          [26, 374],
          [614, 374],
          [320, 372],
        ].map(([x, y]) => (
          <g key={`${x}-${y}`}>
            <circle cx={x} cy={y} r={7} fill="#11141b" />
            <path d={`M ${x - 4} ${y} H ${x + 4} M ${x} ${y - 4} V ${y + 4}`} stroke="#4a5163" strokeWidth="1.6" />
          </g>
        ))}

        <rect x="40" y="32" width="560" height="254" rx="10" fill="#faf8f2" />
        <path d="M 64 92 H 576 M 64 118 H 576" stroke="#a9bde6" strokeWidth="1.5" />
        <rect x="40" y="214" width="560" height="30" fill={stripe} />
        <rect x="40" y="250" width="560" height="8" fill={stripe} opacity="0.6" />
        <text x="66" y="186" fontFamily="var(--font-michroma)" fontSize="42" fill="#1b2440">
          {side}
        </text>
        <text x="574" y="186" textAnchor="end" fontFamily="var(--font-michroma)" fontSize="15" fill="#1b2440" opacity="0.7">
          C-60
        </text>

        <rect x="166" y="124" width="308" height="82" rx="41" fill="#faf8f2" stroke="#1b2440" strokeOpacity="0.25" strokeWidth="2" />
        <rect x="170" y="128" width="300" height="74" rx="37" fill="#0d1017" />
        <g clipPath={`url(#${uid}-window)`}>
          <Hub cx={240} cy={165} pack={left} />
          <Hub cx={400} cy={165} pack={right} />
          <rect x="170" y="128" width="300" height="74" fill={`url(#${uid}-shell)`} opacity="0.12" />
        </g>

        <path d="M 150 396 L 176 312 H 464 L 490 396 Z" fill="#2b303d" stroke="#0b0d12" strokeWidth="2" />
        {[214, 426].map((x) => (
          <circle key={x} cx={x} cy={356} r={10} fill="#0b0d12" />
        ))}
        {[268, 352].map((x) => (
          <rect key={x} x={x} y={346} width={20} height={20} rx={3} fill="#0b0d12" />
        ))}
      </svg>
      {label && (
        <div className="absolute flex items-center" style={{ left: "10%", right: "10%", top: "9.5%", height: "21%" }}>
          {label}
        </div>
      )}
    </div>
  );
}

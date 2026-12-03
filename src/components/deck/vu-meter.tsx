const TICKS = [
  { at: 0, label: "20" },
  { at: 0.2, label: "10" },
  { at: 0.4, label: "5" },
  { at: 0.58, label: "3" },
  { at: 0.72, label: "0" },
  { at: 0.86, label: "+2" },
  { at: 1, label: "+3" },
];

const SWEEP = 96;

function point(t: number, r: number) {
  const a = ((-SWEEP / 2 + SWEEP * t - 90) * Math.PI) / 180;
  return [Math.round((100 + r * Math.cos(a)) * 100) / 100, Math.round((140 + r * Math.sin(a)) * 100) / 100];
}

export function VuMeter({ level, channel }: { level: number; channel: "L" | "R" }) {
  const v = Math.min(1, Math.max(0, level));
  const [ax, ay] = point(0, 104);
  const [bx, by] = point(0.72, 104);
  const [cx, cy] = point(1, 104);
  return (
    <svg viewBox="0 0 200 118" className="block w-full" aria-hidden>
      <defs>
        <radialGradient id={`vu-${channel}`} cx="0.5" cy="1" r="1">
          <stop offset="0" stopColor="#ffe2a6" />
          <stop offset="1" stopColor="#ffb43a" />
        </radialGradient>
      </defs>
      <rect x="1" y="1" width="198" height="116" rx="6" fill={`url(#vu-${channel})`} stroke="#0b0d12" strokeWidth="2" />
      <path d={`M ${ax} ${ay} A 104 104 0 0 1 ${bx} ${by}`} fill="none" stroke="#1b2440" strokeWidth="2" />
      <path d={`M ${bx} ${by} A 104 104 0 0 1 ${cx} ${cy}`} fill="none" stroke="#d6311f" strokeWidth="5" />
      {TICKS.map((t) => {
        const [x1, y1] = point(t.at, 104);
        const [x2, y2] = point(t.at, 92);
        const [lx, ly] = point(t.at, 79);
        return (
          <g key={t.label}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={t.at > 0.72 ? "#d6311f" : "#1b2440"} strokeWidth="2" />
            <text x={lx} y={ly + 4} textAnchor="middle" fontSize="11" fontFamily="var(--font-michroma)" fill={t.at > 0.72 ? "#d6311f" : "#1b2440"}>
              {t.label}
            </text>
          </g>
        );
      })}
      <text x="100" y="99" textAnchor="middle" fontSize="15" fontFamily="var(--font-michroma)" fill="#1b2440">
        VU
      </text>
      <text x="12" y="22" fontSize="12" fontFamily="var(--font-michroma)" fill="#1b2440" opacity="0.7">
        {channel}
      </text>
      <line
        x1="100"
        y1="140"
        x2="100"
        y2="34"
        stroke="#14161c"
        strokeWidth="2"
        style={{ transform: `rotate(${-SWEEP / 2 + SWEEP * v}deg)`, transformOrigin: "100px 140px", transition: "transform 90ms linear" }}
      />
      <rect x="0" y="104" width="200" height="14" fill="#0b0d12" />
    </svg>
  );
}

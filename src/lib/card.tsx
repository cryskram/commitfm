import "server-only";
import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { ReactNode } from "react";
import type { AlbumStats } from "./types";
import { formatTime, liner } from "./liner";
import { highlights } from "./persona";
import { ACCENTS } from "./palette";
import { SITE_URL } from "./season";
import { hashString, rng } from "./sound/score";

export type CardFormat = "story" | "wide";

export const CARD_SIZE: Record<CardFormat, { width: number; height: number }> = {
  story: { width: 1080, height: 1920 },
  wide: { width: 1200, height: 630 },
};

const fonts = Promise.all(
  ["jetbrains-mono-400.ttf", "jetbrains-mono-700.ttf", "martian-wide-800.ttf"].map((f) => readFile(join(process.cwd(), "src/assets/fonts", f))),
);

const C = {
  bg: "#0f0d18",
  sleeve: "#15121f",
  line: "#2b2540",
  fg: "#e4def5",
  dim: "#948cb3",
  paper: "#efe9fb",
  amber: "#ffb86b",
  violet: "#b9a1ff",
  lime: "#c6f36b",
};

const n = (v: number) => v.toLocaleString("en-US");
const hh = (h: number | null) => (h === null ? "--:--" : `${String(h).padStart(2, "0")}:00`);

function Box({ children, style }: { children?: ReactNode; style?: React.CSSProperties }) {
  return <div style={{ display: "flex", ...style }}>{children}</div>;
}

function Waveform({ calendar, width, height, color }: { calendar: number[]; width: number; height: number; color: string }) {
  const raw = calendar.map((v) => Math.max(0, v));
  const smooth = raw.map((_, i) => {
    let sum = 0;
    let count = 0;
    for (let k = -2; k <= 2; k++) {
      const v = raw[i + k];
      if (v !== undefined) {
        sum += v;
        count++;
      }
    }
    return sum / count;
  });
  const max = Math.max(1, ...smooth);
  const mid = height / 2;
  const step = width / Math.max(1, smooth.length - 1);
  const amp = (v: number) => 1.5 + Math.sqrt(v / max) * (mid - 3);
  const top = smooth.map((v, i) => `${(i * step).toFixed(1)},${(mid - amp(v)).toFixed(1)}`);
  const bottom = smooth.map((v, i) => `${(i * step).toFixed(1)},${(mid + amp(v)).toFixed(1)}`).reverse();
  const recorded = calendar.findLastIndex((v) => v >= 0);
  const cut = recorded >= 0 && recorded < calendar.length - 1 ? (recorded + 1) * step : width;
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <defs>
        <linearGradient id="wave" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="1" />
          <stop offset="0.5" stopColor={color} stopOpacity="0.55" />
          <stop offset="1" stopColor={color} stopOpacity="1" />
        </linearGradient>
      </defs>
      <line x1="0" y1={mid} x2={width} y2={mid} stroke={color} strokeOpacity="0.35" strokeWidth="1.5" />
      <polygon points={[...top, ...bottom].join(" ")} fill="url(#wave)" />
      {cut < width && <rect x={cut} y="0" width={width - cut} height={height} fill={C.sleeve} fillOpacity="0.7" />}
    </svg>
  );
}

function Vinyl({ weeks, accent, size }: { weeks: number[]; accent: string; size: number }) {
  const max = Math.max(1, ...weeks);
  const c = size / 2;
  const outer = size * 0.49;
  const inner = size * 0.165;
  const gap = (outer - inner) / Math.max(1, weeks.length);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <defs>
        <radialGradient id="sheen" cx="0.3" cy="0.25" r="0.8">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.16" />
          <stop offset="0.45" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={c} cy={c} r={outer + size * 0.01} fill="#07060b" />
      {weeks.map((v, i) => (
        <circle
          key={i}
          cx={c}
          cy={c}
          r={outer - gap * (i + 0.5)}
          fill="none"
          stroke={v > 0 ? accent : "#1d1929"}
          strokeOpacity={v > 0 ? 0.2 + 0.8 * Math.sqrt(v / max) : 1}
          strokeWidth={gap * 0.72}
        />
      ))}
      <circle cx={c} cy={c} r={outer + size * 0.01} fill="url(#sheen)" />
      <circle cx={c} cy={c} r={inner} fill={accent} />
      <circle cx={c} cy={c} r={inner * 0.78} fill="none" stroke={C.bg} strokeOpacity={0.25} strokeWidth={2} />
      <circle cx={c} cy={c} r={inner * 0.5} fill="none" stroke={C.bg} strokeOpacity={0.15} strokeWidth={1.5} />
      <circle cx={c} cy={c} r={size * 0.013} fill={C.bg} />
    </svg>
  );
}

function Barcode({ weeks, height, width, color }: { weeks: number[]; height: number; width: number; color: string }) {
  const max = Math.max(1, ...weeks);
  const unit = width / (weeks.length * 3.2);
  return (
    <Box style={{ alignItems: "flex-end", height, gap: unit * 1.2 }}>
      {weeks.map((v, i) => (
        <div key={i} style={{ width: Math.max(1, unit * (1 + Math.round((v / max) * 3))), height: v > 0 ? height : height * 0.82, background: color }} />
      ))}
    </Box>
  );
}

function Sticker({ tier, score, accent, size }: { tier: string; score: number; accent: string; size: number }) {
  const [a, ...rest] = tier.split(" ");
  return (
    <Box
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        background: C.paper,
        color: C.bg,
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        transform: "rotate(-14deg)",
        border: `${Math.round(size * 0.035)}px solid ${accent}`,
        boxShadow: "0 10px 30px rgba(0,0,0,0.45)",
      }}
    >
      <span style={{ fontSize: size * 0.15, fontFamily: "MonoBold" }}>{a}</span>
      <span style={{ fontSize: size * 0.12, fontFamily: "MonoBold" }}>{rest.join(" ")}</span>
      <span style={{ fontSize: size * 0.09, marginTop: size * 0.02 }}>{`${score}/100`}</span>
    </Box>
  );
}

function Stat({ label, value, color, divider, children }: { label: string; value: string; color?: string; divider?: boolean; children: ReactNode }) {
  return (
    <Box style={{ flex: 1, flexDirection: "column", gap: 10, padding: "20px 24px", borderLeft: divider ? `2px solid ${C.line}` : "none" }}>
      <Box style={{ justifyContent: "space-between", alignItems: "baseline" }}>
        <span style={{ fontSize: 20, color: C.dim }}>{label}</span>
        <span style={{ fontFamily: "Wide", fontSize: Math.min(42, Math.floor(260 / Math.max(5, value.length))), color: color ?? C.fg }}>{value}</span>
      </Box>
      {children}
    </Box>
  );
}

function MonthBars({ months, accent }: { months: number[]; accent: string }) {
  const max = Math.max(1, ...months);
  const best = months.indexOf(max);
  return (
    <Box style={{ alignItems: "flex-end", gap: 6, height: 54 }}>
      {months.map((v, i) => (
        <div key={i} style={{ flex: 1, height: Math.max(3, (v / max) * 54), borderRadius: 3, background: i === best ? accent : C.line }} />
      ))}
    </Box>
  );
}

function Dots({ value, accent }: { value: number; accent: string }) {
  const filled = value > 0 ? Math.max(1, Math.round(Math.min(1, value / 60) * 15)) : 0;
  return (
    <Box style={{ gap: 7, alignItems: "center", height: 54 }}>
      {Array.from({ length: 15 }, (_, i) => (
        <div key={i} style={{ width: 20, height: 20, borderRadius: 10, background: i < filled ? accent : "transparent", border: `2px solid ${i < filled ? accent : C.line}` }} />
      ))}
    </Box>
  );
}

function HourStrip({ hours, accent }: { hours: number[]; accent: string }) {
  const max = Math.max(1, ...hours);
  const peak = hours.indexOf(max);
  return (
    <Box style={{ flexDirection: "column", gap: 4 }}>
      <Box style={{ alignItems: "flex-end", gap: 3, height: 40 }}>
        {hours.map((v, i) => (
          <div key={i} style={{ flex: 1, height: Math.max(3, (v / max) * 40), borderRadius: 2, background: i === peak ? accent : C.line }} />
        ))}
      </Box>
      <Box style={{ justifyContent: "space-between", fontSize: 14, color: C.dim }}>
        <span>00</span>
        <span>06</span>
        <span>12</span>
        <span>18</span>
        <span>23</span>
      </Box>
    </Box>
  );
}

function ShareBar({ share, accent }: { share: number; accent: string }) {
  return (
    <Box style={{ flexDirection: "column", gap: 8, height: 54, justifyContent: "center" }}>
      <Box style={{ height: 16, borderRadius: 8, background: C.line, overflow: "hidden" }}>
        <div style={{ width: `${Math.round(share * 100)}%`, height: 16, background: accent }} />
      </Box>
      <span style={{ fontSize: 18, color: C.dim }}>{`${Math.round(share * 100)}% of the year`}</span>
    </Box>
  );
}

function WeekBars({ weeks, max, accent, height, bar }: { weeks: number[]; max: number; accent: string; height: number; bar: number }) {
  return (
    <Box style={{ gap: 2, alignItems: "flex-end", height }}>
      {weeks.map((v, i) => (
        <div
          key={i}
          style={{ width: bar, height: v < 0 ? 2 : Math.max(2, Math.round(Math.sqrt(v / max) * height)), borderRadius: 1, background: v > 0 ? accent : C.line }}
        />
      ))}
    </Box>
  );
}

function RoleTag({ role, accent, size }: { role: string; accent: string; size: number }) {
  const drop = role === "drop";
  return (
    <span
      style={{
        fontFamily: "MonoBold",
        fontSize: size,
        padding: `${Math.round(size * 0.15)}px ${Math.round(size * 0.45)}px`,
        borderRadius: 4,
        color: drop ? C.bg : C.dim,
        background: drop ? accent : "transparent",
        border: `1px solid ${drop ? accent : C.line}`,
      }}
    >
      {drop ? "DROP" : role}
    </span>
  );
}

function titleLines(name: string) {
  const words = name.split(" ");
  if (words.length <= 2) return [name];
  return [words.slice(0, -1).join(" "), words[words.length - 1]];
}

function clip(text: string, max: number) {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

export async function renderCard(stats: AlbumStats, format: CardFormat) {
  const [mono, monoBold, wide] = await fonts;
  const meta = liner(stats);
  const h = highlights(stats);
  const { accent } = ACCENTS[meta.genre.preset];
  const weeks = Array.from({ length: Math.floor(stats.calendar.length / 7) }, (_, i) =>
    stats.calendar.slice(i * 7, i * 7 + 7).reduce((s, v) => s + Math.max(0, v), 0),
  );
  const catalog = `CFM-${stats.year}-${String(hashString(stats.login) % 10000).padStart(4, "0")}`;
  const url = `${SITE_URL.replace(/^https?:\/\//, "")}/@${stats.login}`;
  const lines = titleLines(meta.persona.name);
  const longest = Math.max(...lines.map((l) => l.length));
  const size = CARD_SIZE[format];
  const score = meta.score;
  const weekMax = Math.max(1, ...weeks);
  const rows = meta.tracks.map((t, i) => ({
    ...t,
    role: meta.score.sections[i]?.role ?? "verse",
    hash: t.unreleased ? "·······" : Math.floor(rng(hashString(`${stats.login}:${stats.year}:${i}`))() * 0xfffffff).toString(16).padStart(7, "0"),
    name: t.unreleased ? `// TODO: ${t.months}` : t.title,
    span: weeks.map((v, w) => (score.future[w] ? -1 : v)).slice(t.startBar, t.endBar),
  }));

  const sleeve = (w: number, pad: number, titleMax: number, waveH: number) => (
    <Box
      style={{
        width: w,
        height: w,
        background: C.sleeve,
        flexDirection: "column",
        justifyContent: "space-between",
        padding: pad,
        border: `2px solid ${C.line}`,
        boxShadow: "0 40px 80px rgba(0,0,0,0.65)",
        position: "relative",
      }}
    >
      <Box style={{ position: "absolute", left: 0, top: 0, width: w, height: w * 0.62, background: `linear-gradient(180deg, ${accent}33 0%, ${accent}00 100%)` }} />
      <Box style={{ flexDirection: "column", fontSize: pad * 0.5, fontFamily: "MonoBold", color: accent }}>
        <span>commitFM records</span>
        <span style={{ fontFamily: "Mono", fontSize: pad * 0.42, color: C.dim }}>{`${catalog}  side a/b`}</span>
      </Box>
      <Box style={{ marginLeft: -pad + 2, marginRight: -pad + 2 }}>
        <Waveform calendar={stats.calendar} width={w - 4} height={waveH} color={accent} />
      </Box>
      <Box style={{ flexDirection: "column" }}>
        {lines.map((l) => (
          <span key={l} style={{ fontFamily: "Wide", fontSize: Math.min(titleMax, Math.floor((w - pad * 2) / (longest * 0.82))), lineHeight: 1.02, color: C.fg }}>
            {l}
          </span>
        ))}
        <Box style={{ justifyContent: "space-between", alignItems: "flex-end", marginTop: pad * 0.4, fontSize: pad * 0.55 }}>
          <span style={{ fontFamily: "MonoBold" }}>{`@${stats.login}`}</span>
          <span style={{ color: accent }}>{`${stats.year}`}</span>
        </Box>
      </Box>
    </Box>
  );

  const body =
    format === "story" ? (
      <Box style={{ width: "100%", height: "100%", flexDirection: "column", background: C.bg, color: C.fg, fontFamily: "Mono", position: "relative" }}>
        <Box style={{ position: "absolute", left: 300, top: 0, width: 900, height: 920, background: `radial-gradient(circle at 60% 50%, ${accent}40 0%, ${accent}00 60%)` }} />
        <Box style={{ position: "relative", width: 1080, height: 900 }}>
          <Box style={{ position: "absolute", left: 450, top: 112, width: 700, height: 700 }}>
            <Vinyl weeks={weeks} accent={accent} size={700} />
          </Box>
          <Box style={{ position: "absolute", left: 56, top: 100 }}>{sleeve(720, 48, 84, 220)}</Box>
          <Box style={{ position: "absolute", left: 650, top: 42 }}>
            <Sticker tier={meta.power.tier} score={meta.power.score} accent={accent} size={176} />
          </Box>
        </Box>

        <Box style={{ flexDirection: "column", padding: "0 56px", gap: 26, flex: 1 }}>
          <Box style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
            <Box style={{ flexDirection: "column", gap: 6 }}>
              <span style={{ fontFamily: "MonoBold", fontSize: 32, color: accent }}>{meta.genre.label}</span>
              <span style={{ fontSize: 23, color: C.dim }}>{meta.persona.tagline}</span>
            </Box>
            <span style={{ fontSize: 24, color: C.dim }}>{`${meta.score.keyName}  ${meta.score.bpm}bpm  ${formatTime(meta.score.duration)}`}</span>
          </Box>

          <Box style={{ flexDirection: "column", borderTop: `2px solid ${C.line}`, borderBottom: `2px solid ${C.line}` }}>
            <Box style={{ borderBottom: `2px solid ${C.line}` }}>
              <Stat label="contributions" value={n(stats.totals.contributions)} color={accent}>
                <MonthBars months={h.months} accent={accent} />
              </Stat>
              <Stat label="days in a row" value={`${stats.streak.longest}`} divider>
                <Dots value={stats.streak.longest} accent={accent} />
              </Stat>
            </Box>
            <Box>
              <Stat label="peak hour" value={hh(h.peakHour)}>
                <HourStrip hours={stats.hours} accent={accent} />
              </Stat>
              <Stat label="top language" value={stats.languages[0]?.name ?? "none"} divider>
                <ShareBar share={stats.languages[0]?.share ?? 0} accent={accent} />
              </Stat>
            </Box>
          </Box>

          <Box style={{ flexDirection: "column", gap: 2 }}>
            {rows.map((t) => {
              const drop = t.role === "drop";
              return (
                <Box
                  key={`${t.side}${t.number}`}
                  style={{
                    alignItems: "center",
                    gap: 18,
                    padding: "5px 14px",
                    borderRadius: 8,
                    borderLeft: `4px solid ${drop ? accent : "transparent"}`,
                    background: drop ? `${accent}1f` : "transparent",
                    color: t.unreleased ? C.dim : C.fg,
                  }}
                >
                  <span style={{ color: accent, width: 40, fontSize: 22, fontFamily: "MonoBold" }}>{`${t.side}${t.number}`}</span>
                  <span style={{ color: C.amber, width: 100, fontSize: 20 }}>{t.hash}</span>
                  <Box style={{ flex: 1, flexDirection: "column", gap: 4 }}>
                    <span style={{ fontFamily: "MonoBold", fontSize: 23 }}>{clip(t.name, 32)}</span>
                    <Box style={{ gap: 10, alignItems: "center", fontSize: 16, color: C.dim }}>
                      <RoleTag role={t.role} accent={accent} size={15} />
                      <span>{t.unreleased ? "not pushed yet" : clip(t.feat ? `feat. ${t.feat}` : `${n(t.contributions)} contributions`, 30)}</span>
                    </Box>
                  </Box>
                  <Box style={{ flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
                    <WeekBars weeks={t.span} max={weekMax} accent={accent} height={26} bar={6} />
                    <span style={{ fontSize: 17, color: C.dim }}>{formatTime(t.length)}</span>
                  </Box>
                </Box>
              );
            })}
          </Box>

          <Box style={{ marginTop: "auto", justifyContent: "space-between", alignItems: "flex-end", paddingBottom: 52 }}>
            <Box style={{ flexDirection: "column", gap: 10 }}>
              <Barcode weeks={weeks} height={70} width={340} color={C.fg} />
              <span style={{ fontSize: 19, color: C.dim }}>{`${catalog}  ${n(stats.totals.contributions)} contributions`}</span>
            </Box>
            <Box style={{ flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
              <Box style={{ fontFamily: "MonoBold", fontSize: 34 }}>
                <span>commit</span>
                <span style={{ color: "#ff5fa2" }}>FM</span>
              </Box>
              <span style={{ fontSize: 21, color: C.dim }}>{url}</span>
            </Box>
          </Box>
        </Box>
      </Box>
    ) : (
      <Box style={{ width: "100%", height: "100%", background: C.bg, color: C.fg, fontFamily: "Mono", position: "relative" }}>
        <Box style={{ position: "absolute", left: 60, top: 0, width: 800, height: 630, background: `radial-gradient(circle at 55% 50%, ${accent}40 0%, ${accent}00 55%)` }} />
        <Box style={{ position: "absolute", left: 236, top: 80, width: 470, height: 470 }}>
          <Vinyl weeks={weeks} accent={accent} size={470} />
        </Box>
        <Box style={{ position: "absolute", left: 36, top: 65 }}>{sleeve(500, 32, 56, 146)}</Box>
        <Box style={{ position: "absolute", left: 452, top: 40 }}>
          <Sticker tier={meta.power.tier} score={meta.power.score} accent={accent} size={120} />
        </Box>
        <Box style={{ position: "absolute", left: 742, top: 40, width: 422, bottom: 36, flexDirection: "column", justifyContent: "space-between" }}>
          <Box style={{ flexDirection: "column", gap: 4 }}>
            <span style={{ fontFamily: "MonoBold", fontSize: 21, color: accent }}>{clip(meta.genre.label, 34)}</span>
            <span style={{ fontSize: 15, color: C.dim }}>{`${meta.score.keyName}  ${meta.score.bpm}bpm  ${formatTime(meta.score.duration)}`}</span>
          </Box>
          <Box style={{ flexDirection: "column", gap: 3, borderTop: `1px solid ${C.line}`, borderBottom: `1px solid ${C.line}`, padding: "10px 0" }}>
            {rows.map((t) => {
              const drop = t.role === "drop";
              return (
                <Box
                  key={`${t.side}${t.number}`}
                  style={{
                    gap: 8,
                    alignItems: "center",
                    fontSize: 15,
                    padding: "4px 6px",
                    borderRadius: 4,
                    background: drop ? `${accent}1f` : "transparent",
                    color: t.unreleased ? C.dim : C.fg,
                  }}
                >
                  <span style={{ color: C.amber, width: 64 }}>{t.hash}</span>
                  <span style={{ flex: 1 }}>{clip(t.name, 22 - (t.role === "drop" ? 4 : t.role.length) / 2)}</span>
                  <RoleTag role={t.role} accent={accent} size={11} />
                  <WeekBars weeks={t.span} max={weekMax} accent={accent} height={16} bar={3} />
                </Box>
              );
            })}
          </Box>
          <Box style={{ justifyContent: "space-between" }}>
            {[
              { label: "contributions", value: n(stats.totals.contributions), color: accent },
              { label: "streak", value: `${stats.streak.longest}d`, color: C.fg },
              { label: "peak hour", value: hh(h.peakHour), color: C.fg },
              { label: "top lang", value: clip(stats.languages[0]?.name ?? "none", 10), color: C.fg },
            ].map((x) => (
              <Box key={x.label} style={{ flexDirection: "column", gap: 2 }}>
                <span style={{ fontFamily: "MonoBold", fontSize: 21, color: x.color }}>{x.value}</span>
                <span style={{ fontSize: 12, color: C.dim }}>{x.label}</span>
              </Box>
            ))}
          </Box>
          <Box style={{ justifyContent: "space-between", alignItems: "flex-end", borderTop: `1px solid ${C.line}`, paddingTop: 12 }}>
            <Box style={{ flexDirection: "column", gap: 2 }}>
              <Box style={{ fontFamily: "MonoBold", fontSize: 18 }}>
                <span>commit</span>
                <span style={{ color: "#ff5fa2" }}>FM</span>
              </Box>
              <span style={{ fontSize: 13, color: C.dim }}>{clip(url, 34)}</span>
            </Box>
            <Barcode weeks={weeks} height={34} width={150} color={C.fg} />
          </Box>
        </Box>
      </Box>
    );

  return new ImageResponse(body, {
    ...size,
    fonts: [
      { name: "Mono", data: mono, weight: 400, style: "normal" },
      { name: "MonoBold", data: monoBold, weight: 700, style: "normal" },
      { name: "Wide", data: wide, weight: 800, style: "normal" },
    ],
  });
}

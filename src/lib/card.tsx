import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { ReactNode } from "react";
import type { AlbumStats } from "./types";
import { liner } from "./liner";
import { highlights } from "./persona";
import { ACCENTS } from "./palette";
import { SITE_URL } from "./season";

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
  panel: "#15121f",
  line: "#2b2540",
  fg: "#e4def5",
  dim: "#948cb3",
  pink: "#ff5fa2",
  lime: "#c6f36b",
  amber: "#ffb86b",
  cyan: "#6be3ff",
  violet: "#b9a1ff",
};

const LANG_COLORS = [C.lime, C.pink, C.violet, C.amber, C.cyan, C.fg];

const n = (v: number) => v.toLocaleString("en-US");
const hh = (h: number | null) => (h === null ? "--:--" : `${String(h).padStart(2, "0")}:00`);

function Box({ children, style }: { children: ReactNode; style?: React.CSSProperties }) {
  return <div style={{ display: "flex", ...style }}>{children}</div>;
}

function Tile({ bg, label, value, foot, valueSize, style }: { bg: string; label: string; value: string; foot?: ReactNode; valueSize: number; style?: React.CSSProperties }) {
  return (
    <Box style={{ flexDirection: "column", justifyContent: "space-between", background: bg, color: C.bg, borderRadius: 28, padding: "26px 30px", ...style }}>
      <Box style={{ fontSize: valueSize * 0.3, opacity: 0.75 }}>{`// ${label}`}</Box>
      <Box style={{ flexDirection: "column" }}>
        <Box style={{ fontFamily: "Wide", fontSize: valueSize, lineHeight: 1 }}>{value}</Box>
        {foot}
      </Box>
    </Box>
  );
}

function Vinyl({ weeks, accent, size }: { weeks: number[]; accent: string; size: number }) {
  const max = Math.max(1, ...weeks);
  const c = size / 2;
  const outer = size * 0.48;
  const inner = size * 0.17;
  const gap = (outer - inner) / Math.max(1, weeks.length);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={c} cy={c} r={outer + size * 0.015} fill="#08070d" stroke={C.line} strokeWidth={2} />
      {weeks.map((v, i) => (
        <circle
          key={i}
          cx={c}
          cy={c}
          r={outer - gap * (i + 0.5)}
          fill="none"
          stroke={v > 0 ? accent : "#221d33"}
          strokeOpacity={v > 0 ? 0.25 + 0.75 * Math.sqrt(v / max) : 1}
          strokeWidth={gap * 0.7}
        />
      ))}
      <circle cx={c} cy={c} r={inner} fill={accent} />
      <circle cx={c} cy={c} r={size * 0.014} fill={C.bg} />
    </svg>
  );
}

function Heatmap({ calendar, accent, width }: { calendar: number[]; accent: string; width: number }) {
  const weeks = Math.floor(calendar.length / 7);
  const max = Math.max(1, ...calendar);
  const gap = Math.max(2, Math.round(width / 260));
  const cell = Math.floor((width - gap * (weeks - 1)) / weeks);
  return (
    <Box style={{ gap }}>
      {Array.from({ length: weeks }, (_, w) => (
        <Box key={w} style={{ flexDirection: "column", gap }}>
          {Array.from({ length: 7 }, (_, d) => {
            const v = calendar[w * 7 + d];
            const future = v === undefined || v < 0;
            return (
              <div
                key={d}
                style={{
                  width: cell,
                  height: cell,
                  borderRadius: Math.max(1, cell * 0.2),
                  background: future ? "transparent" : v === 0 ? "#1f1a2e" : accent,
                  opacity: future || v === 0 ? 1 : 0.3 + 0.7 * Math.sqrt(v / max),
                  border: future ? `1px solid ${C.line}` : "none",
                }}
              />
            );
          })}
        </Box>
      ))}
    </Box>
  );
}

function MonthBars({ months, height, width, color }: { months: number[]; height: number; width: number; color: string }) {
  const max = Math.max(1, ...months);
  const best = months.indexOf(max);
  const bar = Math.floor((width - 11 * 6) / 12);
  return (
    <Box style={{ alignItems: "flex-end", gap: 6, height, marginTop: 14 }}>
      {months.map((v, i) => (
        <div key={i} style={{ width: bar, height: Math.max(4, (v / max) * height), borderRadius: 4, background: i === best ? C.bg : color, opacity: i === best ? 1 : 0.45 }} />
      ))}
    </Box>
  );
}

function Languages({ stats, fontSize, barHeight }: { stats: AlbumStats; fontSize: number; barHeight: number }) {
  const langs = stats.languages.slice(0, 5);
  return (
    <Box style={{ flexDirection: "column", gap: 14 }}>
      <Box style={{ height: barHeight, borderRadius: barHeight / 2, overflow: "hidden", background: "#1f1a2e" }}>
        {langs.map((l, i) => (
          <div key={l.name} style={{ width: `${l.share * 100}%`, height: "100%", background: LANG_COLORS[i] }} />
        ))}
      </Box>
      <Box style={{ flexWrap: "wrap", gap: "8px 26px", fontSize }}>
        {langs.map((l, i) => (
          <Box key={l.name} style={{ alignItems: "center", gap: 10 }}>
            <div style={{ width: fontSize * 0.7, height: fontSize * 0.7, borderRadius: 4, background: LANG_COLORS[i] }} />
            <span>{`${l.name} ${Math.round(l.share * 100)}%`}</span>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

export async function renderCard(stats: AlbumStats, format: CardFormat) {
  const [mono, monoBold, wide] = await fonts;
  const meta = liner(stats);
  const h = highlights(stats);
  const { accent } = ACCENTS[meta.genre.preset];
  const weeks = Array.from({ length: Math.floor(stats.calendar.length / 7) }, (_, i) =>
    stats.calendar.slice(i * 7, i * 7 + 7).reduce((s, v) => s + Math.max(0, v), 0),
  );
  const url = `${SITE_URL.replace(/^https?:\/\//, "")}/@${stats.login}`;
  const size = CARD_SIZE[format];

  const body =
    format === "story" ? (
      <Box style={{ flexDirection: "column", width: "100%", height: "100%", background: C.bg, color: C.fg, fontFamily: "Mono", padding: 56, gap: 26 }}>
        <Box style={{ alignItems: "center", gap: 12, fontSize: 24, color: C.dim }}>
          <div style={{ width: 16, height: 16, borderRadius: 8, background: "#ff5f57" }} />
          <div style={{ width: 16, height: 16, borderRadius: 8, background: "#febc2e" }} />
          <div style={{ width: 16, height: 16, borderRadius: 8, background: "#28c840" }} />
          <span style={{ marginLeft: 10 }}>{`~/records/@${stats.login}/${stats.year}.mix`}</span>
        </Box>

        <Box style={{ alignItems: "center", gap: 30 }}>
          <img src={stats.avatarUrl} width={150} height={150} style={{ borderRadius: 36, border: `3px solid ${C.line}` }} alt="" />
          <Box style={{ flexDirection: "column", gap: 12 }}>
            <Box style={{ fontFamily: "Wide", fontSize: 76, lineHeight: 1 }}>{`My ${stats.year}`}</Box>
            <Box style={{ alignItems: "center", gap: 18, fontSize: 32 }}>
              <span style={{ fontFamily: "MonoBold" }}>{`@${stats.login}`}</span>
              <Box style={{ background: C.fg, color: C.bg, borderRadius: 40, padding: "6px 20px", fontSize: 26, fontFamily: "MonoBold" }}>{meta.power.tier}</Box>
            </Box>
          </Box>
        </Box>

        <Box style={{ background: C.panel, border: `2px solid ${C.line}`, borderRadius: 32, padding: 34, alignItems: "center", gap: 30 }}>
          <Vinyl weeks={weeks} accent={accent} size={230} />
          <Box style={{ flexDirection: "column", flex: 1, gap: 12 }}>
            <Box style={{ fontSize: 26, color: accent }}>{"// you are"}</Box>
            <Box style={{ fontFamily: "Wide", fontSize: meta.persona.name.length > 24 ? 50 : 58, lineHeight: 1.02 }}>{meta.persona.name}</Box>
            <Box style={{ fontSize: 26, color: C.dim }}>{meta.persona.tagline}</Box>
          </Box>
        </Box>

        <Box style={{ gap: 22 }}>
          <Tile
            bg={C.lime}
            label="contributions"
            value={n(stats.totals.contributions)}
            valueSize={96}
            style={{ flex: 1.45 }}
            foot={<MonthBars months={h.months} height={70} width={500} color={C.bg} />}
          />
          <Tile
            bg={C.pink}
            label="longest streak"
            value={String(stats.streak.longest)}
            valueSize={96}
            style={{ flex: 1 }}
            foot={<Box style={{ fontSize: 30, fontFamily: "MonoBold", marginTop: 8 }}>days in a row</Box>}
          />
        </Box>

        <Box style={{ gap: 22 }}>
          <Tile bg={C.violet} label="best month" value={(h.bestMonth ?? "none").slice(0, 3)} valueSize={64} style={{ flex: 1, height: 200 }} />
          <Tile bg={C.amber} label="best day" value={(h.bestDay ?? "none").slice(0, 3)} valueSize={64} style={{ flex: 1, height: 200 }} />
          <Tile bg={C.cyan} label="peak hour" value={hh(h.peakHour)} valueSize={56} style={{ flex: 1, height: 200 }} />
        </Box>

        <Box style={{ border: `2px solid ${C.line}`, borderRadius: 28, padding: "26px 32px", justifyContent: "space-between", alignItems: "center" }}>
          <Box style={{ flexDirection: "column", gap: 6 }}>
            <Box style={{ fontSize: 24, color: C.dim }}>{"// my year sounds like"}</Box>
            <Box style={{ fontFamily: "MonoBold", fontSize: 36, color: accent }}>{meta.genre.label}</Box>
          </Box>
          <Box style={{ flexDirection: "column", alignItems: "flex-end", gap: 6, fontSize: 28 }}>
            <span style={{ color: C.amber }}>{`${meta.score.bpm} bpm`}</span>
            <span style={{ color: C.violet }}>{meta.score.keyName}</span>
          </Box>
        </Box>

        <Languages stats={stats} fontSize={26} barHeight={30} />

        <Box style={{ gap: 18 }}>
          {(
            [
              ["days active", n(stats.activeDays)],
              ["repos", n(stats.totals.repos)],
              ["prs+reviews", n(stats.totals.pullRequests + stats.totals.reviews)],
              ["stars", n(h.stars)],
            ] as const
          ).map(([label, value]) => (
            <Box key={label} style={{ flex: 1, flexDirection: "column", gap: 6, border: `2px solid ${C.line}`, borderRadius: 22, padding: "18px 22px" }}>
              <span style={{ fontSize: 20, color: C.dim }}>{`// ${label}`}</span>
              <span style={{ fontFamily: "Wide", fontSize: 42 }}>{value}</span>
            </Box>
          ))}
        </Box>

        <Heatmap calendar={stats.calendar} accent={accent} width={968} />

        <Box style={{ marginTop: "auto", justifyContent: "space-between", alignItems: "center", fontSize: 30 }}>
          <Box style={{ alignItems: "center", gap: 14 }}>
            <span style={{ fontFamily: "MonoBold" }}>commit</span>
            <span style={{ fontFamily: "MonoBold", color: C.pink, marginLeft: -14 }}>FM</span>
            <span style={{ color: C.dim, marginLeft: 8 }}>{url}</span>
          </Box>
          <span style={{ color: C.dim, fontSize: 24 }}>press yours</span>
        </Box>
      </Box>
    ) : (
      <Box style={{ width: "100%", height: "100%", background: C.bg, color: C.fg, fontFamily: "Mono", padding: 40, gap: 34 }}>
        <Box style={{ flexDirection: "column", justifyContent: "space-between", width: 300, alignItems: "center" }}>
          <Vinyl weeks={weeks} accent={accent} size={300} />
          <Box style={{ background: C.fg, color: C.bg, borderRadius: 30, padding: "6px 18px", fontSize: 22, fontFamily: "MonoBold" }}>{meta.power.tier}</Box>
        </Box>
        <Box style={{ flexDirection: "column", flex: 1, gap: 16 }}>
          <Box style={{ alignItems: "center", gap: 16 }}>
            <img src={stats.avatarUrl} width={56} height={56} style={{ borderRadius: 14 }} alt="" />
            <Box style={{ flexDirection: "column" }}>
              <span style={{ fontFamily: "MonoBold", fontSize: 26 }}>{`@${stats.login}`}</span>
              <span style={{ fontSize: 18, color: C.dim }}>{`my ${stats.year}, pressed to vinyl`}</span>
            </Box>
          </Box>
          <Box style={{ fontFamily: "Wide", fontSize: meta.persona.name.length > 24 ? 44 : 52, lineHeight: 1.02 }}>{meta.persona.name}</Box>
          <Box style={{ fontSize: 20, color: C.dim }}>{meta.persona.tagline}</Box>
          <Box style={{ gap: 14, marginTop: 6 }}>
            <Tile bg={C.lime} label="contributions" value={n(stats.totals.contributions)} valueSize={44} style={{ flex: 1.3, borderRadius: 20, padding: "16px 20px" }} />
            <Tile bg={C.pink} label="streak" value={`${stats.streak.longest}d`} valueSize={44} style={{ flex: 1, borderRadius: 20, padding: "16px 20px" }} />
            <Tile bg={C.cyan} label="peak" value={hh(h.peakHour)} valueSize={40} style={{ flex: 1, borderRadius: 20, padding: "16px 20px" }} />
          </Box>
          <Box style={{ justifyContent: "space-between", fontSize: 22, marginTop: 4 }}>
            <span style={{ color: accent }}>{meta.genre.label}</span>
            <span style={{ color: C.amber }}>{`${meta.score.bpm}bpm ${meta.score.keyName}`}</span>
          </Box>
          <Heatmap calendar={stats.calendar} accent={accent} width={780} />
          <Box style={{ marginTop: "auto", fontSize: 20, color: C.dim }}>{url}</Box>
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

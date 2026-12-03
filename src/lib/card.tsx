import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { ReactNode } from "react";
import type { AlbumStats } from "./types";
import { formatTime, liner } from "./liner";
import { ACCENTS } from "./palette";
import { SITE_URL } from "./season";
import { hashString } from "./sound/score";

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
  sleeveDark: "#15121f",
  line: "#2b2540",
  fg: "#e4def5",
  dim: "#948cb3",
  paper: "#efe9fb",
};

const n = (v: number) => v.toLocaleString("en-US");

function Box({ children, style }: { children?: ReactNode; style?: React.CSSProperties }) {
  return <div style={{ display: "flex", ...style }}>{children}</div>;
}

function Vinyl({ weeks, accent, size }: { weeks: number[]; accent: string; size: number }) {
  const max = Math.max(1, ...weeks);
  const c = size / 2;
  const outer = size * 0.49;
  const inner = size * 0.16;
  const gap = (outer - inner) / Math.max(1, weeks.length);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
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
      <circle cx={c} cy={c} r={inner} fill={accent} />
      <circle cx={c} cy={c} r={inner * 0.72} fill="none" stroke={C.bg} strokeOpacity={0.3} strokeWidth={2} />
      <circle cx={c} cy={c} r={size * 0.012} fill={C.bg} />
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

function Leader({ left, right, size, color, dots }: { left: string; right: string; size: number; color: string; dots: string }) {
  return (
    <Box style={{ fontSize: size, color, alignItems: "flex-end", gap: 10 }}>
      <span>{left}</span>
      <span style={{ flex: 1, color: dots, overflow: "hidden", whiteSpace: "nowrap" }}>{"·".repeat(80)}</span>
      <span>{right}</span>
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
      }}
    >
      <span style={{ fontSize: size * 0.15, fontFamily: "MonoBold" }}>{a}</span>
      <span style={{ fontSize: size * 0.12, fontFamily: "MonoBold" }}>{rest.join(" ")}</span>
      <span style={{ fontSize: size * 0.09, marginTop: size * 0.02 }}>{`${score}/100`}</span>
    </Box>
  );
}

function titleLines(name: string) {
  const words = name.split(" ");
  if (words.length <= 2) return [name];
  return [words.slice(0, -1).join(" "), words[words.length - 1]];
}

export async function renderCard(stats: AlbumStats, format: CardFormat) {
  const [mono, monoBold, wide] = await fonts;
  const meta = liner(stats);
  const { accent } = ACCENTS[meta.genre.preset];
  const weeks = Array.from({ length: Math.floor(stats.calendar.length / 7) }, (_, i) =>
    stats.calendar.slice(i * 7, i * 7 + 7).reduce((s, v) => s + Math.max(0, v), 0),
  );
  const catalog = `CFM-${stats.year}-${String(hashString(stats.login) % 10000).padStart(4, "0")}`;
  const url = `${SITE_URL.replace(/^https?:\/\//, "")}/@${stats.login}`;
  const lines = titleLines(meta.persona.name);
  const longest = Math.max(...lines.map((l) => l.length));
  const size = CARD_SIZE[format];

  const sleeveBg = `linear-gradient(150deg, ${accent} 0%, ${accent} 38%, ${C.sleeveDark} 38.2%, ${C.sleeveDark} 100%)`;

  const body =
    format === "story" ? (
      <Box style={{ width: "100%", height: "100%", flexDirection: "column", background: C.bg, color: C.fg, fontFamily: "Mono" }}>
        <Box style={{ position: "relative", width: 1080, height: 1000 }}>
          <Box style={{ position: "absolute", left: 470, top: 130, width: 740, height: 740 }}>
            <Vinyl weeks={weeks} accent={accent} size={740} />
          </Box>
          <Box
            style={{
              position: "absolute",
              left: 56,
              top: 110,
              width: 780,
              height: 780,
              background: sleeveBg,
              flexDirection: "column",
              justifyContent: "space-between",
              padding: 52,
              boxShadow: "0 30px 60px rgba(0,0,0,0.6)",
            }}
          >
            <Box style={{ justifyContent: "space-between", alignItems: "flex-start", color: C.bg }}>
              <Box style={{ flexDirection: "column", fontSize: 26, fontFamily: "MonoBold" }}>
                <span>commitFM records</span>
                <span style={{ fontFamily: "Mono", fontSize: 22 }}>{catalog}</span>
              </Box>
            </Box>
            <Box style={{ flexDirection: "column" }}>
              {lines.map((l) => (
                <span key={l} style={{ fontFamily: "Wide", fontSize: Math.min(92, Math.floor(700 / (longest * 0.82))), lineHeight: 1.02, color: C.fg }}>
                  {l}
                </span>
              ))}
              <span style={{ fontSize: 28, color: C.dim, marginTop: 18 }}>{meta.persona.tagline}</span>
            </Box>
            <Box style={{ justifyContent: "space-between", alignItems: "flex-end", fontSize: 30 }}>
              <span style={{ fontFamily: "MonoBold" }}>{`@${stats.login}`}</span>
              <span style={{ color: accent }}>{`${stats.year}`}</span>
            </Box>
          </Box>
          <Box style={{ position: "absolute", left: 700, top: 54 }}>
            <Sticker tier={meta.power.tier} score={meta.power.score} accent={accent} size={190} />
          </Box>
        </Box>

        <Box style={{ flexDirection: "column", padding: "0 56px", gap: 30, flex: 1 }}>
          <Box style={{ justifyContent: "space-between", alignItems: "flex-end", borderBottom: `2px solid ${C.line}`, paddingBottom: 16 }}>
            <span style={{ fontFamily: "MonoBold", fontSize: 30, color: accent }}>{meta.genre.label}</span>
            <span style={{ fontSize: 26, color: C.dim }}>{`${meta.score.keyName}  ${meta.score.bpm} bpm  ${formatTime(meta.score.duration)}`}</span>
          </Box>

          <Box style={{ gap: 48 }}>
            {(["A", "B"] as const).map((side) => (
              <Box key={side} style={{ flex: 1, flexDirection: "column", gap: 14 }}>
                <span style={{ fontSize: 24, color: C.dim }}>{`side ${side.toLowerCase()}`}</span>
                {meta.tracks
                  .filter((t) => t.side === side)
                  .map((t) => (
                    <Leader
                      key={t.title}
                      left={`${t.side}${t.number} ${t.title}`}
                      right={t.unreleased ? "soon" : n(t.contributions)}
                      size={27}
                      color={t.unreleased ? C.dim : C.fg}
                      dots={C.line}
                    />
                  ))}
              </Box>
            ))}
          </Box>

          <Box style={{ flexDirection: "column", gap: 10, fontSize: 24 }}>
            {meta.credits.slice(0, 8).map((c) => (
              <Box key={c.role} style={{ gap: 16 }}>
                <span style={{ color: accent, width: 290 }}>{c.role.toLowerCase()}</span>
                <span style={{ flex: 1, color: C.dim }}>{c.credit}</span>
              </Box>
            ))}
          </Box>

          <Box style={{ marginTop: "auto", justifyContent: "space-between", alignItems: "flex-end", paddingBottom: 56 }}>
            <Box style={{ flexDirection: "column", gap: 10 }}>
              <Barcode weeks={weeks} height={90} width={420} color={C.fg} />
              <span style={{ fontSize: 20, color: C.dim }}>{`${catalog}  ${n(stats.totals.contributions)} contributions`}</span>
            </Box>
            <Box style={{ flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
              <Box style={{ fontFamily: "MonoBold", fontSize: 34 }}>
                <span>commit</span>
                <span style={{ color: "#ff5fa2" }}>FM</span>
              </Box>
              <span style={{ fontSize: 22, color: C.dim }}>{url}</span>
            </Box>
          </Box>
        </Box>
      </Box>
    ) : (
      <Box style={{ width: "100%", height: "100%", background: C.bg, color: C.fg, fontFamily: "Mono", position: "relative" }}>
        <Box style={{ position: "absolute", left: 250, top: 60, width: 510, height: 510 }}>
          <Vinyl weeks={weeks} accent={accent} size={510} />
        </Box>
        <Box
          style={{
            position: "absolute",
            left: 40,
            top: 40,
            width: 550,
            height: 550,
            background: sleeveBg,
            flexDirection: "column",
            justifyContent: "space-between",
            padding: 38,
            boxShadow: "0 24px 50px rgba(0,0,0,0.6)",
          }}
        >
          <Box style={{ flexDirection: "column", color: C.bg, fontSize: 20, fontFamily: "MonoBold" }}>
            <span>commitFM records</span>
            <span style={{ fontFamily: "Mono", fontSize: 17 }}>{catalog}</span>
          </Box>
          <Box style={{ flexDirection: "column" }}>
            {lines.map((l) => (
              <span key={l} style={{ fontFamily: "Wide", fontSize: Math.min(64, Math.floor(480 / (longest * 0.82))), lineHeight: 1.02 }}>
                {l}
              </span>
            ))}
          </Box>
          <Box style={{ justifyContent: "space-between", fontSize: 22 }}>
            <span style={{ fontFamily: "MonoBold" }}>{`@${stats.login}`}</span>
            <span style={{ color: accent }}>{`${stats.year}`}</span>
          </Box>
        </Box>
        <Box style={{ position: "absolute", left: 500, top: 18 }}>
          <Sticker tier={meta.power.tier} score={meta.power.score} accent={accent} size={130} />
        </Box>
        <Box style={{ position: "absolute", left: 800, top: 48, width: 360, bottom: 40, flexDirection: "column", gap: 14 }}>
          <span style={{ fontFamily: "MonoBold", fontSize: 22, color: accent }}>{meta.genre.label}</span>
          <span style={{ fontSize: 18, color: C.dim }}>{meta.persona.tagline}</span>
          <Box style={{ flexDirection: "column", gap: 8, marginTop: 8 }}>
            {meta.tracks.map((t) => (
              <Leader key={t.title} left={`${t.side}${t.number} ${t.title}`} right={t.unreleased ? "soon" : n(t.contributions)} size={18} color={t.unreleased ? C.dim : C.fg} dots={C.line} />
            ))}
          </Box>
          <Box style={{ marginTop: "auto", flexDirection: "column", gap: 8 }}>
            <Barcode weeks={weeks} height={54} width={300} color={C.fg} />
            <span style={{ fontSize: 15, color: C.dim }}>{url}</span>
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

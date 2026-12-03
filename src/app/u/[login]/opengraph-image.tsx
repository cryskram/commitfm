import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { asciiDisc } from "@/lib/ascii-disc";
import { shareCard } from "@/lib/share-card";
import { normalizeLogin, SEASON } from "@/lib/season";

export const alt = "A commitFM record: a year of GitHub commits pressed into an ASCII vinyl";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const fonts = Promise.all(
  ["jetbrains-mono-400.ttf", "jetbrains-mono-700.ttf", "martian-wide-800.ttf"].map((f) => readFile(join(process.cwd(), "src/assets/fonts", f))),
);

const DEMO_WEEKS = Array.from({ length: 53 }, (_, i) => Math.round(6 + 5 * Math.sin(i / 4) + (i % 7)));

export default async function Image({ params }: { params: Promise<{ login: string }> }) {
  const login = normalizeLogin((await params).login) ?? "unknown";
  const [mono, monoBold, wide] = await fonts;
  const card = await shareCard(login);
  const accent = card?.accent ?? "#ff5fa2";
  const title = card?.summary.title ?? "Your year in code";
  const disc = asciiDisc(card?.summary.weeks ?? DEMO_WEEKS, 68, 31, card?.vocabulary ?? "feat fix merge chore wip", 0.5, 0.6);
  const longest = Math.max(...title.split(" ").map((w) => w.length));
  const titleSize = Math.min(60, Math.floor(520 / (Math.max(5, longest) * 0.78)));

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#0f0d18", color: "#e4def5", fontFamily: "Mono" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, height: 52, padding: "0 24px", background: "#15121f", borderBottom: "1px solid #2b2540", fontSize: 20 }}>
          <div style={{ width: 14, height: 14, borderRadius: 7, background: "#ff5f57" }} />
          <div style={{ width: 14, height: 14, borderRadius: 7, background: "#febc2e" }} />
          <div style={{ width: 14, height: 14, borderRadius: 7, background: "#28c840" }} />
          <div style={{ display: "flex", marginLeft: 14, fontFamily: "MonoBold" }}>
            commit<span style={{ color: "#ff5fa2" }}>FM</span>
          </div>
          <div style={{ display: "flex", color: "#948cb3", marginLeft: 8 }}>{`~/records/@${login}/${SEASON}.mix`}</div>
        </div>
        <div style={{ display: "flex", flex: 1, alignItems: "center", padding: "0 40px", gap: 28 }}>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 13, lineHeight: "15px", color: accent, whiteSpace: "pre" }}>
            {disc.map((line, i) => (
              <div key={i} style={{ display: "flex" }}>
                {line}
              </div>
            ))}
          </div>
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <div style={{ display: "flex", fontSize: 22, color: accent }}>{`// ${card?.summary.genreLabel ?? "pressed to vinyl"}`}</div>
            <div style={{ display: "flex", fontFamily: "Wide", fontSize: titleSize, lineHeight: 1.02, marginTop: 14 }}>{title}</div>
            <div style={{ display: "flex", fontSize: 28, marginTop: 22, fontFamily: "MonoBold" }}>{`@${login}`}</div>
            <div style={{ display: "flex", gap: 18, fontSize: 22, marginTop: 10 }}>
              {card ? (
                <>
                  <span style={{ color: "#ffb86b" }}>{`${card.summary.bpm}bpm`}</span>
                  <span style={{ color: "#b9a1ff" }}>{card.summary.keyName}</span>
                  <span style={{ color: "#c6f36b" }}>{`${card.summary.contributions.toLocaleString("en-US")} commits`}</span>
                </>
              ) : (
                <span style={{ color: "#948cb3" }}>{`$ commitfm press @${login}`}</span>
              )}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", height: 36, padding: "0 24px", background: "#ff5fa2", color: "#0f0d18", fontSize: 17 }}>
          <span>⎇ main  ● ready</span>
          <span>{`commitfm.vercel.app/@${login}`}</span>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Mono", data: mono, weight: 400, style: "normal" },
        { name: "MonoBold", data: monoBold, weight: 700, style: "normal" },
        { name: "Wide", data: wide, weight: 800, style: "normal" },
      ],
    },
  );
}

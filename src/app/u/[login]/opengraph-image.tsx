import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { Rings } from "@/components/rings";
import { shareCard } from "@/lib/share-card";
import { normalizeLogin, SEASON } from "@/lib/season";

export const alt = "A commitFM record pressed from a year of GitHub commits";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const fonts = Promise.all([
  readFile(join(process.cwd(), "src/assets/fonts/anybody-wide-800.ttf")),
  readFile(join(process.cwd(), "src/assets/fonts/newsreader-400.ttf")),
]);

export default async function Image({ params }: { params: Promise<{ login: string }> }) {
  const login = normalizeLogin((await params).login) ?? "unknown";
  const [display, text] = await fonts;
  const card = await shareCard(login);
  const ink = card?.inks.ink ?? "#3255a4";
  const spot = card?.inks.spot ?? "#ff48b0";
  const weeks = card?.summary.weeks ?? new Array(53).fill(0);
  const title = card?.summary.title ?? `Press @${login}`;
  const longest = Math.max(...title.split(" ").map((w) => w.length));
  const titleSize = Math.min(92, Math.floor(530 / (Math.max(5, longest) * 1.14)));

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", background: ink, color: "#f1f3f5", padding: 56, gap: 56, fontFamily: "Newsreader" }}>
        <Rings weeks={weeks} spot={spot} size={500} />
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ fontSize: 30, color: spot }}>{card?.summary.genreLabel ?? "Your year in code, pressed to vinyl"}</div>
          <div style={{ fontFamily: "Anybody", fontSize: titleSize, lineHeight: 0.95, marginTop: 14, color: spot, display: "flex" }}>
            {title}
          </div>
          <div style={{ fontSize: 36, marginTop: 22 }}>{`@${login}`}</div>
          <div style={{ fontSize: 26, marginTop: 6, opacity: 0.85 }}>
            {card ? `${card.summary.keyName}, ${card.summary.bpm} BPM, ${card.summary.contributions.toLocaleString("en-US")} contributions in ${SEASON}` : `commitFM, ${SEASON}`}
          </div>
          <div style={{ fontFamily: "Anybody", fontSize: 30, marginTop: "auto" }}>commitFM</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Anybody", data: display, weight: 800, style: "normal" },
        { name: "Newsreader", data: text, weight: 400, style: "normal" },
      ],
    },
  );
}

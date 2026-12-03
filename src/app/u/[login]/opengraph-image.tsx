import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cassetteSvg, svgDataUri } from "@/lib/cassette-art";
import { shareCard } from "@/lib/share-card";
import { normalizeLogin, SEASON } from "@/lib/season";

export const alt = "A commitFM mixtape recorded from a year of GitHub commits";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const fonts = Promise.all(
  ["archivo-wide-800.ttf", "michroma-400.ttf", "reenie-beanie-400.ttf"].map((f) => readFile(join(process.cwd(), "src/assets/fonts", f))),
);

export default async function Image({ params }: { params: Promise<{ login: string }> }) {
  const login = normalizeLogin((await params).login) ?? "unknown";
  const [archivo, michroma, reenie] = await fonts;
  const card = await shareCard(login);
  const stripe = card?.stripe ?? "#e8457c";
  const title = card?.summary.title ?? "Your year in code";
  const longest = Math.max(...title.split(" ").map((w) => w.length));
  const titleSize = Math.min(76, Math.floor(470 / (Math.max(5, longest) * 0.78)));

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          gap: 48,
          padding: 56,
          background: "radial-gradient(120% 90% at 30% 0%, #2b3866 0%, #1b2440 60%)",
          color: "#e9ecf2",
          fontFamily: "Archivo",
        }}
      >
        <div style={{ display: "flex", position: "relative", width: 600, height: 375 }}>
          <img src={svgDataUri(cassetteSvg(stripe))} width={600} height={375} alt="" />
          <div
            style={{
              position: "absolute",
              left: 62,
              right: 62,
              top: 34,
              height: 80,
              display: "flex",
              alignItems: "center",
              fontFamily: "Reenie",
              fontSize: title.length > 22 ? 40 : 54,
              color: "#1b2440",
            }}
          >
            {title}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ fontFamily: "Michroma", fontSize: 18, color: stripe }}>{card?.summary.genreLabel ?? "commitFM"}</div>
          <div style={{ fontSize: titleSize, lineHeight: 0.98, marginTop: 14, display: "flex" }}>{title}</div>
          <div style={{ fontSize: 30, marginTop: 20 }}>{`@${login}`}</div>
          <div style={{ fontFamily: "Michroma", fontSize: 16, marginTop: 14, color: "#ffb43a" }}>
            {card ? `${card.summary.bpm} BPM  ${card.summary.keyName}` : `On a mixtape, ${SEASON}`}
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Archivo", data: archivo, weight: 800, style: "normal" },
        { name: "Michroma", data: michroma, weight: 400, style: "normal" },
        { name: "Reenie", data: reenie, weight: 400, style: "normal" },
      ],
    },
  );
}

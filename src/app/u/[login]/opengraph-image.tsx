import { ImageResponse } from "next/og";
import { connection } from "next/server";
import { publicRecord, statsForViewer } from "@/lib/album";
import { CARD_SIZE, renderCard } from "@/lib/card";
import { normalizeLogin, SEASON } from "@/lib/season";

export const alt = "A commitFM overview card: a year of GitHub commits spinning on vinyl";
export const size = CARD_SIZE.wide;
export const contentType = "image/png";

async function statsFor(login: string) {
  await connection();
  const record = await publicRecord(login).catch(() => null);
  return record ? statsForViewer(record, null) : null;
}

export default async function Image({ params }: { params: Promise<{ login: string }> }) {
  const login = normalizeLogin((await params).login) ?? "unknown";
  const stats = await statsFor(login);
  if (stats) return renderCard(stats, "wide");
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "#0f0d18", color: "#e4def5", fontSize: 40 }}>
        <div style={{ display: "flex", color: "#ff5fa2", fontSize: 28 }}>{"// commitFM"}</div>
        <div style={{ display: "flex", fontSize: 72, marginTop: 20 }}>{`@${login}'s ${SEASON}, spinning on vinyl`}</div>
        <div style={{ display: "flex", color: "#948cb3", marginTop: 24 }}>{`$ commitfm spin @${login}`}</div>
      </div>
    ),
    size,
  );
}

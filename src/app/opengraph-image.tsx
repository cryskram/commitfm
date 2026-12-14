import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { SITE_URL } from "@/lib/season";

export const alt = "commitFM: your year in code, spinning on vinyl";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const WEEKS = Array.from({ length: 53 }, (_, i) => Math.max(0, Math.round(5 + 5 * Math.sin(i / 3.2) + ((i * 7) % 5))));

export default async function Image() {
  const [mono, wide] = await Promise.all(
    ["jetbrains-mono-400.ttf", "martian-wide-800.ttf"].map((f) => readFile(join(process.cwd(), "src/assets/fonts", f))),
  );
  const max = Math.max(...WEEKS);
  const s = 470;
  const c = s / 2;
  const outer = s * 0.49;
  const inner = s * 0.16;
  const gap = (outer - inner) / WEEKS.length;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", background: "#0f0d18", color: "#e4def5", fontFamily: "Mono", padding: "0 70px", gap: 60 }}>
        <div style={{ display: "flex", position: "relative", width: s, height: s }}>
          <svg width={s} height={s} viewBox={`0 0 ${s} ${s}`}>
            <circle cx={c} cy={c} r={outer + 5} fill="#07060b" />
            {WEEKS.map((v, i) => (
              <circle key={i} cx={c} cy={c} r={outer - gap * (i + 0.5)} fill="none" stroke={v > 0 ? "#ff5fa2" : "#1d1929"} strokeOpacity={0.2 + 0.8 * Math.sqrt(v / max)} strokeWidth={gap * 0.72} />
            ))}
            <circle cx={c} cy={c} r={inner} fill="#ff5fa2" />
            <circle cx={c} cy={c} r={6} fill="#0f0d18" />
          </svg>
        </div>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: 22 }}>
          <div style={{ display: "flex", fontSize: 26, color: "#ff5fa2" }}>{"// commitFM"}</div>
          <div style={{ display: "flex", flexDirection: "column", fontFamily: "Wide", fontSize: 64, lineHeight: 1.02 }}>
            <span>Your year</span>
            <span>in code,</span>
            <span style={{ color: "#ff5fa2" }}>on vinyl.</span>
          </div>
          <div style={{ display: "flex", fontSize: 26, color: "#948cb3" }}>
            <span style={{ color: "#ff5fa2" }}>$</span>
            <span style={{ marginLeft: 14 }}>commitfm spin</span>
            <span style={{ marginLeft: 14, color: "#c6f36b" }}>@you</span>
          </div>
          <div style={{ display: "flex", fontSize: 22, color: "#948cb3" }}>{SITE_URL.replace(/^https?:\/\//, "")}</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Mono", data: mono, weight: 400, style: "normal" },
        { name: "Wide", data: wide, weight: 800, style: "normal" },
      ],
    },
  );
}

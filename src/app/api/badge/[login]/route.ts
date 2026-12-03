import { shareCard } from "@/lib/share-card";
import { normalizeLogin } from "@/lib/season";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export async function GET(_req: Request, ctx: { params: Promise<{ login: string }> }) {
  const login = normalizeLogin((await ctx.params).login);
  const card = login ? await shareCard(login) : null;
  const accent = card?.accent ?? "#ff5fa2";
  const weeks = card?.summary.weeks ?? Array.from({ length: 53 }, (_, i) => 3 + (i % 5));
  const max = Math.max(1, ...weeks);
  const c = 60;
  const outer = 52;
  const inner = 18;
  const gap = (outer - inner) / weeks.length;
  const rings = weeks
    .map((v, i) => {
      const r = (outer - gap * (i + 0.5)).toFixed(2);
      const op = v > 0 ? (0.25 + 0.75 * Math.sqrt(v / max)).toFixed(2) : "1";
      return `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${v > 0 ? accent : "#221d33"}" stroke-opacity="${op}" stroke-width="${(gap * 0.7).toFixed(2)}"/>`;
    })
    .join("");
  const title = esc(card?.summary.title ?? "Your year in code");
  const line = esc(card ? `// ${card.summary.genreLabel}` : "// spinning on vinyl");
  const meta = esc(card ? `${card.summary.bpm}bpm  ${card.summary.keyName}` : "commitfm.vercel.app");
  const who = esc(login ? `@${login}` : "commitFM");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="460" height="120" viewBox="0 0 460 120" role="img" aria-label="${title} by ${who} on commitFM">
<rect width="460" height="120" rx="8" fill="#0f0d18" stroke="#2b2540"/>
<circle cx="${c}" cy="${c}" r="${outer + 2}" fill="#08070d" stroke="#2b2540"/>${rings}
<circle cx="${c}" cy="${c}" r="${inner}" fill="${accent}"/><circle cx="${c}" cy="${c}" r="2" fill="#0f0d18"/>
<g font-family="'JetBrains Mono',ui-monospace,Menlo,Consolas,monospace" fill="#e4def5">
<text x="128" y="34" font-size="11" fill="${accent}">${line}</text>
<text x="128" y="60" font-size="${title.length > 24 ? 15 : 18}" font-weight="700">${title}</text>
<text x="128" y="82" font-size="12">${who} <tspan fill="#948cb3">on commitFM</tspan></text>
<text x="128" y="102" font-size="11" fill="#ffb86b">${meta}</text>
</g></svg>`;

  return new Response(svg, {
    headers: {
      "content-type": "image/svg+xml; charset=utf-8",
      "cache-control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}

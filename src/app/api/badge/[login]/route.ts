import { asciiDisc } from "@/lib/ascii-disc";
import { shareCard } from "@/lib/share-card";
import { normalizeLogin } from "@/lib/season";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export async function GET(_req: Request, ctx: { params: Promise<{ login: string }> }) {
  const login = normalizeLogin((await ctx.params).login);
  const card = login ? await shareCard(login) : null;
  const accent = card?.accent ?? "#ff5fa2";
  const disc = asciiDisc(card?.summary.weeks ?? Array.from({ length: 53 }, (_, i) => 3 + (i % 5)), 34, 12, card?.vocabulary ?? "commit", 0.5, 0.6);
  const title = esc(card?.summary.title ?? "Your year in code");
  const line = esc(card ? `// ${card.summary.genreLabel}` : "// pressed to vinyl");
  const meta = esc(card ? `${card.summary.bpm}bpm  ${card.summary.keyName}` : "commitfm.vercel.app");
  const who = esc(login ? `@${login}` : "commitFM");
  const rows = disc.map((l, i) => `<text x="14" y="${18 + i * 7.6}" xml:space="preserve">${esc(l)}</text>`).join("");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="460" height="120" viewBox="0 0 460 120" role="img" aria-label="${title} by ${who} on commitFM">
<rect width="460" height="120" rx="8" fill="#0f0d18" stroke="#2b2540"/>
<g font-family="'JetBrains Mono',ui-monospace,Menlo,Consolas,monospace" font-size="7.4" fill="${accent}">${rows}</g>
<g font-family="'JetBrains Mono',ui-monospace,Menlo,Consolas,monospace" fill="#e4def5">
<text x="176" y="34" font-size="11" fill="${accent}">${line}</text>
<text x="176" y="60" font-size="${title.length > 22 ? 15 : 19}" font-weight="700">${title}</text>
<text x="176" y="82" font-size="12">${who} <tspan fill="#948cb3">on commitFM</tspan></text>
<text x="176" y="102" font-size="11" fill="#ffb86b">${meta}</text>
</g></svg>`;

  return new Response(svg, {
    headers: {
      "content-type": "image/svg+xml; charset=utf-8",
      "cache-control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}

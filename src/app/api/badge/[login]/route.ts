import { shareCard } from "@/lib/share-card";
import { normalizeLogin } from "@/lib/season";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export async function GET(_req: Request, ctx: { params: Promise<{ login: string }> }) {
  const login = normalizeLogin((await ctx.params).login);
  const card = login ? await shareCard(login) : null;
  const ink = card?.inks.ink ?? "#3255a4";
  const spot = card?.inks.spot ?? "#ff48b0";
  const weeks = card?.summary.weeks ?? new Array(53).fill(0);
  const max = Math.max(1, ...weeks);
  const size = 104;
  const c = size / 2;
  const outer = size * 0.488;
  const inner = size * 0.2;
  const gap = (outer - inner) / weeks.length;
  const rings = weeks
    .map((v, w) => {
      const r = (outer - gap * (w + 0.5)).toFixed(2);
      const color = v > 0 ? spot : "#262626";
      const op = v > 0 ? (0.2 + 0.8 * Math.sqrt(v / max)).toFixed(2) : "1";
      return `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${color}" stroke-opacity="${op}" stroke-width="${(gap * 0.72).toFixed(2)}"/>`;
    })
    .join("");
  const title = esc(card?.summary.title ?? "Press your year");
  const line = esc(card ? `${card.summary.genreLabel}` : "commitFM");
  const who = esc(login ? `@${login} on commitFM` : "commitFM");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="460" height="120" viewBox="0 0 460 120" role="img" aria-label="${title} by ${who}">
<rect width="460" height="120" rx="6" fill="${ink}"/>
<g transform="translate(8 8)"><circle cx="${c}" cy="${c}" r="${(outer + 1).toFixed(2)}" fill="#000"/>${rings}<circle cx="${c}" cy="${c}" r="${(inner - 1.5).toFixed(2)}" fill="#f1f3f5"/><circle cx="${c}" cy="${c}" r="1.6" fill="#000"/></g>
<g font-family="'Helvetica Neue',Arial,sans-serif" fill="#f1f3f5">
<text x="128" y="40" font-size="13" fill="${spot}">${line}</text>
<text x="128" y="70" font-size="${title.length > 22 ? 18 : 24}" font-weight="800">${title}</text>
<text x="128" y="96" font-size="14" opacity="0.85">${who}</text>
</g></svg>`;

  return new Response(svg, {
    headers: {
      "content-type": "image/svg+xml; charset=utf-8",
      "cache-control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}

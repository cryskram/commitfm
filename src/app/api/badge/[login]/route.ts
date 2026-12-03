import { cassetteSvg, svgDataUri } from "@/lib/cassette-art";
import { shareCard } from "@/lib/share-card";
import { normalizeLogin } from "@/lib/season";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export async function GET(_req: Request, ctx: { params: Promise<{ login: string }> }) {
  const login = normalizeLogin((await ctx.params).login);
  const card = login ? await shareCard(login) : null;
  const stripe = card?.stripe ?? "#e8457c";
  const title = esc(card?.summary.title ?? "Your year in code");
  const line = esc(card ? `${card.summary.genreLabel}, ${card.summary.bpm} BPM` : "On a mixtape");
  const who = esc(login ? `@${login} on commitFM` : "commitFM");
  const tape = svgDataUri(cassetteSvg(stripe));

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="460" height="120" viewBox="0 0 460 120" role="img" aria-label="${title} by ${who}">
<rect width="460" height="120" rx="8" fill="#1b2440"/>
<image x="12" y="12" width="154" height="96" href="${tape}" xlink:href="${tape}"/>
<g font-family="'Helvetica Neue',Arial,sans-serif" fill="#e9ecf2">
<text x="182" y="40" font-size="12" fill="${stripe}">${line}</text>
<text x="182" y="70" font-size="${title.length > 22 ? 17 : 22}" font-weight="800">${title}</text>
<text x="182" y="96" font-size="13" fill="#ffb43a">${who}</text>
</g></svg>`;

  return new Response(svg, {
    headers: {
      "content-type": "image/svg+xml; charset=utf-8",
      "cache-control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}

import { shareCard } from "@/lib/share-card";
import { normalizeLogin, SEASON, SITE_URL } from "@/lib/season";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const HOST = SITE_URL.replace(/^https?:\/\//, "");

const FONT = "'JetBrains Mono','SFMono-Regular',ui-monospace,Menlo,Consolas,monospace";

export async function GET(_req: Request, ctx: { params: Promise<{ login: string }> }) {
  const login = normalizeLogin((await ctx.params).login);
  const card = login ? await shareCard(login) : null;
  const accent = card?.accent ?? "#ff5fa2";
  const calendar = card?.stats.calendar ?? new Array(53 * 7).fill(0);
  const weeks = Array.from({ length: Math.floor(calendar.length / 7) }, (_, w) =>
    calendar.slice(w * 7, w * 7 + 7).reduce((s, v) => s + Math.max(0, v), 0),
  );
  const maxWeek = Math.max(1, ...weeks);
  const maxDay = Math.max(1, ...calendar);

  const c = 112;
  const outer = 92;
  const inner = 30;
  const gap = (outer - inner) / weeks.length;
  const rings = weeks
    .map((v, i) => {
      const op = v > 0 ? (0.22 + 0.78 * Math.sqrt(v / maxWeek)).toFixed(2) : "1";
      return `<circle cx="${c}" cy="${c + 3}" r="${(outer - gap * (i + 0.5)).toFixed(2)}" fill="none" stroke="${v > 0 ? accent : "#1d1929"}" stroke-opacity="${op}" stroke-width="${(gap * 0.72).toFixed(2)}"/>`;
    })
    .join("");

  const cell = 7.6;
  const step = 9;
  const hx = 236;
  const hy = 158;
  const cells = calendar
    .map((v, i) => {
      const w = Math.floor(i / 7);
      const d = i % 7;
      const x = (hx + w * step).toFixed(1);
      const y = (hy + d * step).toFixed(1);
      if (v < 0) return `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="1.5" fill="none" stroke="#2b2540"/>`;
      if (v === 0) return `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="1.5" fill="#1f1a2e"/>`;
      return `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="1.5" fill="${accent}" fill-opacity="${(0.3 + 0.7 * Math.sqrt(v / maxDay)).toFixed(2)}"/>`;
    })
    .join("");

  const persona = esc(card?.meta.persona.name ?? "Your year in code, on vinyl");
  const tagline = esc(card?.meta.persona.tagline ?? (login ? `no record yet: open ${HOST}/@${login} to spin it` : `spin yours on ${HOST}`));
  const tier = esc(card ? `${card.meta.power.tier} ${card.meta.power.score}/100` : "commitFM");
  const rawSound = card ? `${card.meta.score.keyName}  ${card.meta.score.bpm} bpm` : "";
  const tierChars = (card ? `${card.meta.power.tier} ${card.meta.power.score}/100` : "commitFM").length;
  const room = Math.floor((820 - (236 + tierChars * 7.3 + 22 + 14)) / 7.9) - rawSound.length - 1;
  const rawGenre = card?.meta.genre.label ?? "on vinyl";
  const genre = esc(rawGenre.length > room ? `${rawGenre.slice(0, Math.max(0, room - 1))}…` : rawGenre);
  const sound = esc(rawSound);
  const who = esc(login ? `@${login}` : "commitFM");
  const tierWidth = tier.length * 7.3 + 22;
  const personaSize = persona.length > 26 ? 24 : 30;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="230" viewBox="0 0 840 230" role="img" aria-label="${persona}: ${who}'s ${SEASON} on commitFM">
<defs><linearGradient id="fade" x1="0" x2="1"><stop offset="0" stop-color="${accent}" stop-opacity="0.16"/><stop offset="0.45" stop-color="${accent}" stop-opacity="0"/></linearGradient></defs>
<rect x="0.5" y="0.5" width="839" height="229" rx="14" fill="#0f0d18" stroke="#2b2540"/>
<rect x="0.5" y="0.5" width="839" height="229" rx="14" fill="url(#fade)"/>
<circle cx="${c}" cy="${c + 3}" r="${outer + 3}" fill="#07060b"/>${rings}
<circle cx="${c}" cy="${c + 3}" r="${inner}" fill="${accent}"/><circle cx="${c}" cy="${c + 3}" r="2.5" fill="#0f0d18"/>
<line x1="206" y1="24" x2="168" y2="96" stroke="#cfc8e6" stroke-width="3.5" stroke-linecap="round"/>
<circle cx="206" cy="24" r="8" fill="#2b2540"/><circle cx="206" cy="24" r="4" fill="#948cb3"/>
<rect x="161" y="92" width="13" height="10" rx="1.5" fill="#e4def5" transform="rotate(-62 167 97)"/>
<g font-family="${FONT}">
<text x="236" y="40" font-size="13" fill="${accent}">// ${who}'s ${SEASON} on commitFM</text>
<text x="236" y="76" font-size="${personaSize}" font-weight="700" fill="#e4def5">${persona}</text>
<text x="236" y="100" font-size="13" fill="#948cb3">${tagline}</text>
<rect x="236" y="114" width="${tierWidth.toFixed(0)}" height="24" rx="12" fill="${accent}"/>
<text x="${236 + 11}" y="130.5" font-size="12" font-weight="700" fill="#0f0d18">${tier}</text>
<text x="${(236 + tierWidth + 14).toFixed(0)}" y="131" font-size="13" fill="#e4def5">${genre} <tspan fill="#ffb86b">${sound}</tspan></text>
</g>
${cells}
<text x="820" y="40" text-anchor="end" font-family="${FONT}" font-size="11" fill="#948cb3">${esc(HOST)}</text>
</svg>`;

  return new Response(svg, {
    headers: {
      "content-type": "image/svg+xml; charset=utf-8",
      "cache-control": card ? "public, max-age=600, s-maxage=600" : "no-cache, no-store, max-age=0",
    },
  });
}

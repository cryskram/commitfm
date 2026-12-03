import type { AlbumStats } from "./types";
import { liner } from "./liner";
import { highlights } from "./persona";
import { SITE_URL } from "./season";

const n = (v: number) => v.toLocaleString("en-US");
const hh = (h: number | null) => (h === null ? "--:--" : `${String(h).padStart(2, "0")}:00`);

export function caption(stats: AlbumStats, platform: "long" | "short" = "long") {
  const meta = liner(stats);
  const h = highlights(stats);
  const url = `${SITE_URL}/@${stats.login}`;
  if (platform === "short") {
    return `My ${stats.year} in code, spinning on vinyl: I'm ${meta.persona.name} (${meta.power.tier}). ${n(stats.totals.contributions)} contributions, ${stats.streak.longest}-day streak, and it sounds like ${meta.genre.label}.`;
  }
  return [
    `My ${stats.year} in code, spinning on vinyl.`,
    "",
    `I'm ${meta.persona.name}: ${meta.persona.tagline}.`,
    `${n(stats.totals.contributions)} contributions, a ${stats.streak.longest}-day streak${h.bestMonth ? `, best month ${h.bestMonth}` : ""}${h.peakHour !== null ? `, peak hour ${hh(h.peakHour)}` : ""}.`,
    `My year sounds like ${meta.genre.label} in ${meta.score.keyName} at ${meta.score.bpm} BPM. Level: ${meta.power.tier}.`,
    "",
    `Spin yours: ${url}`,
    "",
    "#commitFM #GitHubWrapped #YearInCode",
  ].join("\n");
}

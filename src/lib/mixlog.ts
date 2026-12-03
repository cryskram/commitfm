import type { AlbumStats } from "./types";
import type { Score } from "./sound/score";

export function weekLabel(stats: AlbumStats, bar: number) {
  const d = new Date(`${stats.calendarStart}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + bar * 7);
  return d.toLocaleDateString("en-US", { month: "short", day: "2-digit", timeZone: "UTC" });
}

export function barLine(stats: AlbumStats, score: Score, bar: number) {
  const count = stats.calendar.slice(bar * 7, bar * 7 + 7).reduce((s, v) => s + Math.max(0, v), 0);
  const e = score.energy[bar] ?? 0;
  const wk = `wk ${String(bar + 1).padStart(2, "0")} ${weekLabel(stats, bar)}`;
  if (score.future[bar]) return { tone: "dim" as const, text: `${wk}  not recorded yet → outro fade` };
  const what =
    e > 0.7
      ? "DROP: full band, lead melody on"
      : e > 0.55
        ? "chorus: melody comes in"
        : e > 0.4
          ? "groove: bass + arp"
          : e > 0.12
            ? "kick + hats"
            : count > 0
              ? "near silence: pad only"
              : "breakdown: nobody committed";
  return { tone: e > 0.7 ? ("hot" as const) : e > 0.12 ? ("ok" as const) : ("dim" as const), text: `${wk}  ${String(count).padStart(3)} commits → ${what}` };
}

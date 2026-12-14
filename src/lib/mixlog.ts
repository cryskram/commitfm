import type { AlbumStats } from "./types";
import type { Score } from "./sound/score";

export function weekLabel(stats: AlbumStats, bar: number) {
  const d = new Date(`${stats.calendarStart}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + bar * 7);
  return d.toLocaleDateString("en-US", { month: "short", day: "2-digit", timeZone: "UTC" });
}

export function barLine(stats: AlbumStats, score: Score, bar: number) {
  const count = stats.calendar.slice(bar * 7, bar * 7 + 7).reduce((s, v) => s + Math.max(0, v), 0);
  const wk = `wk ${String(bar + 1).padStart(2, "0")} ${weekLabel(stats, bar)}`;
  if (score.future[bar]) return { tone: "dim" as const, text: `${wk}  not recorded yet → outro fade` };
  const role = score.sections[score.sectionOf[bar]]?.role ?? "verse";
  const what =
    count === 0
      ? `${role}: nobody committed, pad and melody`
      : role === "drop"
        ? "DROP: full band, lead doubled"
        : role === "build"
          ? "build: arp joins, snare rolls in"
          : role === "breakdown"
            ? "breakdown: pad and melody only"
            : role === "intro"
              ? "intro: melody first, drums later"
              : "verse: drums, bass, melody";
  return { tone: role === "drop" ? ("hot" as const) : count > 0 ? ("ok" as const) : ("dim" as const), text: `${wk}  ${String(count).padStart(3)} commits → ${what}` };
}

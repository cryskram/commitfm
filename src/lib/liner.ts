import type { AlbumStats } from "./types";
import { genreFor } from "./genre";
import { buildScore, hashString, nightShare, peakHour, rng, type Score } from "./sound/score";

export type Track = {
  side: "A" | "B";
  number: number;
  title: string;
  months: string;
  startBar: number;
  endBar: number;
  start: number;
  length: number;
  contributions: number;
  unreleased: boolean;
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const TITLES = {
  quiet: ["Cold start", "Idle loop", "Standby", "Low tide", "Read-only", "Away message", "Sleep mode"],
  steady: ["Steady state", "Daily standup", "Green squares", "Small diffs", "Keep-alive", "Background job"],
  busy: ["Crunch", "Hotfix season", "Release candidate", "Heavy rotation", "Merge train", "On call"],
  peak: ["The big push", "Ship it", "Main branch energy", "Force of habit", "Throughput", "No days off"],
  unreleased: ["Unreleased", "Coming soon", "Not yet pushed"],
};

const pick = <T,>(list: T[], r: () => number) => list[Math.floor(r() * list.length)];

const plural = (n: number, one: string, many: string) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;

export function formatTime(seconds: number) {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function hourLabel(h: number) {
  return `${String(h).padStart(2, "0")}:00`;
}

export function tracklist(stats: AlbumStats, score: Score): Track[] {
  const r = rng(score.seed ^ 0x9e3779b9);
  const start = Date.parse(`${stats.calendarStart}T00:00:00Z`);
  const barOfMonth = (m: number) =>
    Math.max(0, Math.min(score.bars, Math.floor((Date.UTC(stats.year, m, 1) - start) / (7 * 86_400_000))));

  const groups = Array.from({ length: 6 }, (_, i) => {
    const startBar = barOfMonth(i * 2);
    const endBar = i === 5 ? score.bars : barOfMonth(i * 2 + 2);
    const contributions = stats.calendar.slice(startBar * 7, endBar * 7).reduce((s, v) => s + Math.max(0, v), 0);
    const unreleased = score.future.slice(startBar, endBar).every(Boolean);
    return { startBar, endBar, contributions, unreleased };
  });

  const nonZero = groups.filter((g) => !g.unreleased).map((g) => g.contributions);
  const max = Math.max(1, ...nonZero);
  const used = new Set<string>();

  return groups.map((g, i) => {
    const ratio = g.contributions / max;
    const bucket = g.unreleased ? "unreleased" : ratio >= 0.85 ? "peak" : ratio >= 0.5 ? "busy" : ratio >= 0.15 ? "steady" : "quiet";
    let title = pick(TITLES[bucket], r);
    for (let tries = 0; used.has(title) && tries < 8; tries++) title = pick(TITLES[bucket], r);
    used.add(title);
    return {
      side: i < 3 ? "A" : "B",
      number: (i % 3) + 1,
      title,
      months: `${MONTHS[i * 2]}–${MONTHS[i * 2 + 1]}`,
      startBar: g.startBar,
      endBar: g.endBar,
      start: g.startBar * score.barSeconds,
      length: (g.endBar - g.startBar) * score.barSeconds,
      contributions: g.contributions,
      unreleased: g.unreleased,
    };
  });
}

export function albumTitle(stats: AlbumStats, score: Score) {
  const r = rng(hashString(`title:${stats.login}`));
  const peak = peakHour(stats.hours);
  const word = stats.sample.topWords[0]?.[0];
  const options: string[] = ["Works on My Machine", `Songs in ${score.keyName}`];
  if (peak !== null && nightShare(stats.hours) > 0.25) options.push(`Live at ${hourLabel(peak)}`);
  if (word) options.push(`${word[0].toUpperCase()}${word.slice(1)} (Deluxe Edition)`);
  if (stats.streak.longest >= 14) options.push(`${stats.streak.longest} Days Straight`);
  if (stats.sample.deletions > stats.sample.additions) options.push("Less Is More");
  if (stats.sample.kinds.fix > stats.sample.kinds.feat) options.push("Patch Notes");
  if (stats.totals.contributions === 0) options.push("Silence Is a Feature");
  return options[Math.floor(r() * options.length)];
}

export function shift(stats: AlbumStats) {
  const peak = peakHour(stats.hours);
  if (peak === null) return "No fixed hours";
  if (peak >= 22 || peak < 5) return "Night shift";
  if (peak < 9) return "Early riser";
  if (peak < 17) return "Office hours";
  return "After hours";
}

export function credits(stats: AlbumStats, score: Score) {
  const name = stats.name || stats.login;
  const peak = peakHour(stats.hours);
  const pct = (n: number) => `${Math.round(n * 100)}%`;
  const langs = stats.languages.slice(0, 3);
  const lines: { role: string; credit: string }[] = [{ role: "Produced by", credit: name }];

  if (langs.length) {
    lines.push({ role: "Featuring", credit: langs.map((l) => `${l.name} (${pct(l.share)})`).join(", ") });
  }
  if (stats.languages.length > 3) {
    lines.push({ role: "Additional bugs by", credit: stats.languages.slice(3).map((l) => l.name).join(", ") });
  }
  if (peak !== null) {
    lines.push({
      role: "Recorded",
      credit: `mostly between ${hourLabel(peak)} and ${hourLabel((peak + 2) % 24)}, ${stats.timeZone.replace(/_/g, " ")}`,
    });
  }
  if (stats.totals.reviews + stats.totals.pullRequests > 0) {
    lines.push({
      role: "Session players",
      credit: `${plural(stats.totals.pullRequests, "pull request", "pull requests")}, ${plural(stats.totals.reviews, "code review", "code reviews")}`,
    });
  }
  if (stats.sample.deletions > 0) {
    lines.push({ role: "Mastered with", credit: plural(stats.sample.deletions, "deleted line", "deleted lines") });
  }
  if (stats.sample.kinds.fix > 0) {
    lines.push({ role: "Repairs", credit: `${plural(stats.sample.kinds.fix, "commit", "commits")} starting with fix` });
  }
  if (stats.sample.wip > 0) {
    lines.push({ role: "Still in progress", credit: `${plural(stats.sample.wip, "commit", "commits")} marked wip` });
  }
  if (stats.totals.privateContributions > 0) {
    lines.push({
      role: "Closed sessions",
      credit: `${plural(stats.totals.privateContributions, "private contribution", "private contributions")}, heard but not shown`,
    });
  }
  if (score.motifLetters.length) {
    lines.push({ role: "Melody", credit: `spelled from ${score.motifLetters.join(" ")}` });
  }
  lines.push({
    role: "Advisory",
    credit:
      stats.sample.swears > 0
        ? `${plural(stats.sample.swears, "commit message contains", "commit messages contain")} explicit language`
        : "no commit messages were sworn at in the making of this record",
  });
  return lines;
}

export function liner(stats: AlbumStats) {
  const score = buildScore(stats);
  const genre = genreFor(stats);
  return {
    score,
    genre,
    title: albumTitle(stats, score),
    shift: shift(stats),
    tracks: tracklist(stats, score),
    credits: credits(stats, score),
  };
}

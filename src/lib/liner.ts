import type { AlbumStats } from "./types";
import { genreFor } from "./genre";
import { persona, powerScore } from "./persona";
import { buildScore, peakHour, rng, type Score } from "./sound/score";
import { weekLabel } from "./mixlog";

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
  feat: string | null;
  note: string;
  level: number;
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


const FULL_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

type Period = NonNullable<AlbumStats["periods"]>[number];

function songTitles(p: Period, i: number, ratio: number, stats: AlbumStats) {
  const m1 = FULL_MONTHS[i * 2];
  const m2 = FULL_MONTHS[i * 2 + 1];
  const repo = p.repo;
  const lang = stats.repos.find((r) => r.name === repo)?.language ?? stats.languages[0]?.name ?? "Code";
  const day = p.weekday !== null ? WEEKDAYS[p.weekday] : null;
  const hour = p.hour;
  const hh = hour !== null ? hourLabel(hour) : null;
  const night = hour !== null && (hour >= 22 || hour < 5);
  const dawn = hour !== null && hour >= 5 && hour < 9;
  const evening = hour !== null && hour >= 17 && hour < 22;
  const keep = (list: (string | false | null)[]) => list.filter((t): t is string => Boolean(t));

  const groups: string[][] = [];
  if (ratio >= 0.85) groups.push(keep([`${m2} Rush (Extended Mix)`, `The ${m1} Drop`, repo && `${repo} (Extended Mix)`, "Main Branch Energy"]));
  if (ratio < 0.15) groups.push(keep([`Silence in ${m1}`, `${m1} on Mute`, "Interlude", "Away Message", "Do Not Disturb"]));
  if (p.fixShare >= 0.3) groups.push(keep(["Merge Conflict Blues", "Hotfix Lullaby", repo && `${repo} Needs a Hug`, "Works on My Machine"]));
  if (p.weekendShare >= 0.4) groups.push(keep([`Saturday ${lang} Sessions`, repo && `Weekend at ${repo}`, "Sunday Scaries, Shipped"]));
  if (night) groups.push(keep([hh && day && `${hh} on a ${day}`, `Midnight ${lang}`, `Night Shift in ${m1}`, repo && `${repo} After Dark`]));
  if (dawn) groups.push(keep([`Sunrise ${lang}`, repo && `Coffee Before ${repo}`, `${m1} at Dawn`]));
  if (evening) groups.push(keep([day && `${day} Evening ${lang}`, `After Hours in ${m1}`, repo && `Sunset Over ${repo}`]));
  groups.push(
    keep([repo && `Ballad of ${repo}`, `${lang} Love Letter`, p.commits >= 5 && `${p.commits} Commits Later`, day && `${day}s in ${repo ?? m1}`, `Notes from ${m1}`]),
  );
  return groups;
}

function trackNote(p: Period | undefined, months: string, unreleased: boolean, contributions: number) {
  if (unreleased) return `${months}, not recorded yet`;
  if (!p || p.commits === 0) return contributions > 0 ? `${months}, ${contributions.toLocaleString("en-US")} contributions` : `${months}, nothing on record`;
  const parts = [months];
  if (p.repo) parts.push(`mostly ${p.repo}`);
  if (p.hour !== null && p.weekday !== null) parts.push(`peaks ${hourLabel(p.hour)} on ${WEEKDAYS[p.weekday]}s`);
  return parts.join(", ");
}

export function tracklist(stats: AlbumStats, score: Score): Track[] {
  const r = rng(score.seed ^ 0x9e3779b9);
  const groups = score.sections.map((x) => ({ ...x, unreleased: x.role === "outro" }));

  const nonZero = groups.filter((g) => !g.unreleased).map((g) => g.contributions);
  const max = Math.max(1, ...nonZero);
  const used = new Set<string>();

  return groups.map((g, i) => {
    const ratio = g.contributions / max;
    const bucket = g.unreleased ? "unreleased" : ratio >= 0.85 ? "peak" : ratio >= 0.5 ? "busy" : ratio >= 0.15 ? "steady" : "quiet";
    const period = stats.periods?.[i];
    const detailed = Boolean(period && "weekday" in period);
    let title: string | null = null;
    if (!g.unreleased && detailed && period) {
      for (const group of songTitles(period, i, ratio, stats)) {
        const options = group.filter((t) => !used.has(t));
        if (options.length) {
          title = options[Math.floor(r() * options.length)];
          break;
        }
      }
    }
    if (!title) {
      title = pick(TITLES[bucket], r);
      for (let tries = 0; used.has(title) && tries < 8; tries++) title = pick(TITLES[bucket], r);
    }
    used.add(title);
    const months = `${MONTHS[i * 2]}–${MONTHS[i * 2 + 1]}`;
    return {
      side: i < 3 ? "A" : "B",
      number: (i % 3) + 1,
      title,
      months,
      startBar: g.startBar,
      endBar: g.endBar,
      start: g.startBar * score.barSeconds,
      length: (g.endBar - g.startBar) * score.barSeconds,
      contributions: g.contributions,
      unreleased: g.unreleased,
      feat: g.unreleased ? null : (period?.repo ?? null),
      note: trackNote(detailed ? period : undefined, months, g.unreleased, g.contributions),
      level: g.unreleased ? 0 : ratio,
    };
  });
}

const VOICE_NAMES = { arp: "arpeggiator", bell: "bells", pluck: "pluck", keys: "keys" } as const;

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
  if (stats.activeDays > 0) {
    lines.push({ role: "Keyboard", credit: `one click per commit day, ${plural(stats.activeDays, "day", "days")} of them` });
  }
  if (score.streakBar !== null) {
    lines.push({ role: "Build passed", credit: `a chime for the ${stats.streak.longest}-day streak, week of ${weekLabel(stats, score.streakBar)}` });
  }
  const stutter = score.stutter.map((on, i) => (on ? `${MONTHS[i * 2]}–${MONTHS[i * 2 + 1]}` : null)).filter(Boolean);
  if (stutter.length) {
    lines.push({ role: "Stutter", credit: `${stutter.join(", ")}, when the fixes piled up` });
  }
  const lead = score.voicesByLanguage[0];
  if (lead) {
    lines.push({ role: "Voices", credit: `${lead.name} on the ${VOICE_NAMES[lead.voice]}` });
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
  const who = persona(stats);
  return {
    score,
    genre,
    persona: who,
    power: powerScore(stats),
    title: who.name,
    shift: shift(stats),
    tracks: tracklist(stats, score),
    credits: credits(stats, score),
  };
}

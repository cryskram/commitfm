import type { AlbumStats } from "./types";
import { nightShare, peakHour } from "./sound/score";

type Trait = { word: string; score: number; why: string };

const clamp = (v: number) => Math.max(0, Math.min(1, v));

export function weekdayTotals(stats: AlbumStats) {
  const out = new Array(7).fill(0);
  stats.calendar.forEach((v, i) => {
    if (v > 0) out[i % 7] += v;
  });
  return out as number[];
}

export function monthTotals(stats: AlbumStats) {
  const out = new Array(12).fill(0);
  const start = Date.parse(`${stats.calendarStart}T12:00:00Z`);
  stats.calendar.forEach((v, i) => {
    if (v <= 0) return;
    const d = new Date(start + i * 86_400_000);
    if (d.getUTCFullYear() === stats.year) out[d.getUTCMonth()] += v;
  });
  return out as number[];
}

function elapsedDays(stats: AlbumStats) {
  return Math.max(1, stats.calendar.filter((v) => v >= 0).length);
}

function burstiness(stats: AlbumStats) {
  const weeks: number[] = [];
  for (let w = 0; w * 7 < stats.calendar.length; w++) {
    const slice = stats.calendar.slice(w * 7, w * 7 + 7);
    if (slice.every((v) => v < 0)) continue;
    weeks.push(slice.reduce((s, v) => s + Math.max(0, v), 0));
  }
  const mean = weeks.reduce((s, v) => s + v, 0) / Math.max(1, weeks.length);
  if (mean === 0) return 0;
  const sd = Math.sqrt(weeks.reduce((s, v) => s + (v - mean) ** 2, 0) / Math.max(1, weeks.length));
  return sd / mean;
}

export function traits(stats: AlbumStats) {
  const hours = stats.hours;
  const hourTotal = hours.reduce((s, v) => s + v, 0) || 1;
  const office = hours.slice(9, 18).reduce((s, v) => s + v, 0) / hourTotal;
  const dawn = hours.slice(5, 9).reduce((s, v) => s + v, 0) / hourTotal;
  const night = nightShare(hours);
  const wd = weekdayTotals(stats);
  const weekend = (wd[0] + wd[6]) / (wd.reduce((s, v) => s + v, 0) || 1);
  const consistency = stats.activeDays / elapsedDays(stats);
  const burst = burstiness(stats);
  const langs = stats.languages.filter((l) => l.share >= 0.05).length;
  const topShare = stats.languages[0]?.share ?? 0;
  const stars = stats.repos.reduce((s, r) => s + r.stars, 0);
  const commits = stats.sample.commits || 1;
  const k = stats.sample.kinds;
  const churn = stats.sample.additions ? stats.sample.deletions / stats.sample.additions : 0;

  const vibe: Trait[] = [
    { word: "Midnight", score: clamp((night - 0.2) / 0.3), why: "commits after dark" },
    { word: "Dawn", score: clamp((dawn - 0.12) / 0.2), why: "commits before breakfast" },
    { word: "Nine-to-Five", score: clamp((office - 0.55) / 0.3), why: "keeps office hours" },
    { word: "Weekend", score: clamp((weekend - 0.25) / 0.25), why: "saves the best for Saturday" },
    { word: "Relentless", score: clamp((stats.streak.longest - 14) / 46), why: `${stats.streak.longest} days in a row` },
    { word: "Steady", score: clamp((consistency - 0.45) / 0.4), why: "shows up most days" },
    { word: "Bursty", score: clamp((burst - 0.9) / 0.9), why: "goes quiet, then ships everything" },
    { word: "Polyglot", score: clamp((langs - 3) / 3), why: `${langs} languages in rotation` },
    { word: "Prolific", score: clamp((stats.totals.contributions - 1500) / 2500), why: "an unreasonable amount of commits" },
    { word: "Starlit", score: clamp(Math.log10(stars + 1) / 3 - 0.3), why: `${stars} stars on the record` },
  ];

  const role: Trait[] = [
    { word: "Refactorer", score: clamp((churn - 0.55) / 0.5), why: "deletes almost as much as they write" },
    { word: "Firefighter", score: clamp((k.fix / commits - 0.18) / 0.25), why: "most commits start with fix" },
    { word: "Architect", score: clamp((k.feat / commits - 0.25) / 0.3), why: "ships features, not patches" },
    { word: "Scribe", score: clamp((k.docs / commits - 0.08) / 0.15), why: "writes the docs nobody else does" },
    { word: "Gatekeeper", score: clamp((stats.totals.reviews - 15) / 85), why: `${stats.totals.reviews} code reviews` },
    { word: "Collaborator", score: clamp((stats.totals.pullRequests - 20) / 80), why: `${stats.totals.pullRequests} pull requests` },
    { word: "Specialist", score: clamp((topShare - 0.7) / 0.25), why: `${Math.round(topShare * 100)}% ${stats.languages[0]?.name ?? ""}` },
    { word: "Tinkerer", score: clamp((stats.totals.repos - 8) / 17), why: `${stats.totals.repos} repos touched` },
    { word: "Maintainer", score: clamp((k.chore / commits - 0.12) / 0.2), why: "keeps the dependencies fed" },
  ];

  return { vibe, role };
}

const FALLBACK_VIBE: Trait = { word: "Quiet", score: 0, why: "a calm year" };
const FALLBACK_ROLE: Trait = { word: "Shipper", score: 0, why: "keeps shipping" };

export type Persona = {
  name: string;
  vibe: Trait;
  role: Trait;
  tagline: string;
};

export function persona(stats: AlbumStats): Persona {
  const { vibe, role } = traits(stats);
  const best = (list: Trait[], fallback: Trait) =>
    list.reduce((a, b) => (b.score > a.score ? b : a), { ...fallback, score: 0.05 });
  const quiet = stats.totals.contributions < 60;
  const v = quiet ? { ...FALLBACK_VIBE, why: "a quiet year on GitHub" } : best(vibe, FALLBACK_VIBE);
  const r = best(role, FALLBACK_ROLE);
  return { name: `The ${v.word} ${r.word}`, vibe: v, role: r, tagline: `${v.why}, ${r.why}` };
}

export const TIERS = [
  { min: 0, name: "Demo Tape" },
  { min: 20, name: "Garage EP" },
  { min: 38, name: "Debut Album" },
  { min: 55, name: "Gold Record" },
  { min: 72, name: "Platinum Record" },
  { min: 88, name: "Diamond Record" },
] as const;

export function powerScore(stats: AlbumStats) {
  const volume = clamp(Math.log10(stats.totals.contributions + 1) / Math.log10(4000));
  const consistency = clamp(stats.activeDays / elapsedDays(stats) / 0.8);
  const streak = clamp(Math.log2(stats.streak.longest + 1) / Math.log2(101));
  const collab = clamp(Math.log2(stats.totals.pullRequests + stats.totals.reviews + 1) / Math.log2(201));
  const reach = clamp(Math.log10(stats.repos.reduce((s, r) => s + r.stars, 0) + 1) / 3);
  const score = Math.round(100 * (0.35 * volume + 0.25 * consistency + 0.15 * streak + 0.15 * collab + 0.1 * reach));
  const tier = [...TIERS].reverse().find((t) => score >= t.min) ?? TIERS[0];
  return { score, tier: tier.name };
}

export function highlights(stats: AlbumStats) {
  const months = monthTotals(stats);
  const wd = weekdayTotals(stats);
  const bestMonth = months.indexOf(Math.max(...months));
  const bestDay = wd.indexOf(Math.max(...wd));
  const peak = peakHour(stats.hours);
  return {
    months,
    bestMonth: months[bestMonth] > 0 ? ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][bestMonth] : null,
    bestDay: wd[bestDay] > 0 ? ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][bestDay] : null,
    peakHour: peak,
    stars: stats.repos.reduce((s, r) => s + r.stars, 0),
  };
}

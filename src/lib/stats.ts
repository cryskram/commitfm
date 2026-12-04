import type { RawCommit, RawProfile } from "./github";
import type { AlbumStats, CommitKinds, LanguageShare } from "./types";
import { SEASON } from "./season";

const STOPWORDS = new Set(
  "the a an and or to of in on for with from by at is it this that be as into via use add update fix feat chore docs refactor test tests wip merge pull request branch main master readme".split(
    " ",
  ),
);

const SWEARS = /\b(fuck|fucking|shit|damn|crap|wtf|hell|ffs|bloody)\b/i;

function localHour(iso: string, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", hourCycle: "h23" }).formatToParts(
    new Date(iso),
  );
  return Number(parts.find((p) => p.type === "hour")?.value ?? 0) % 24;
}

function localWeekday(iso: string, timeZone: string) {
  const name = new Intl.DateTimeFormat("en-US", { timeZone, weekday: "short" }).format(new Date(iso));
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(name);
}

function classify(message: string): keyof CommitKinds {
  const head = message.trim().toLowerCase();
  if (/^feat(\(.+\))?!?:/.test(head) || /^(add|implement|introduce)\b/.test(head)) return "feat";
  if (/^fix(\(.+\))?!?:/.test(head) || /^(fix|hotfix|patch)\b/.test(head)) return "fix";
  if (/^(chore|build|ci|deps)(\(.+\))?!?:/.test(head) || /^bump\b/.test(head)) return "chore";
  if (/^docs(\(.+\))?!?:/.test(head) || /readme/.test(head)) return "docs";
  if (/^(refactor|perf|style)(\(.+\))?!?:/.test(head) || /^(clean|rename|move)\b/.test(head)) return "refactor";
  return "other";
}

function safeTimeZone(tz: string | undefined) {
  if (!tz) return "UTC";
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return tz;
  } catch {
    return "UTC";
  }
}


const FUN = /\b(again|finally|oops|wip|please|pls|maybe|hopefully|works|typo|revert|hack|temp|why|idk|lol|ugh|actually|for real|this time|try|magic|cursed|somehow|probably|sorry|forgot|oh no|whoops|yolo|tiny|big|massive|final)\b/i;

function cleanSubject(message: string) {
  return message
    .split("\n")[0]
    .replace(/^[a-z]+(\([^)]*\))?!?:\s*/i, "")
    .replace(/\s*\(#\d+\)\s*$/, "")
    .replace(/[.\s]+$/, "")
    .replace(/\s+/g, " ")
    .trim();
}

function trackTitle(subjects: string[], taken: Set<string>, seed: string) {
  let best: { text: string; score: number } | null = null;
  for (const raw of subjects) {
    const text = cleanSubject(raw);
    const words = text.split(" ").length;
    if (text.length < 4 || text.length > 34 || taken.has(text.toLowerCase())) continue;
    if (/^merge\b|^bump [\w@/.-]+ from|^v?\d+\.\d+/i.test(text) || /[/\\]\w+\.\w{1,4}\b/.test(text)) continue;
    let score = 0;
    if (FUN.test(text)) score += 3;
    if (words >= 2 && words <= 5) score += 2;
    if (text === text.toLowerCase()) score += 1;
    if (/^(release|publish|version|bump)\b|\bv?\d+\.\d+(\.\d+)?(-[\w.]+)?\b/i.test(text)) score -= 4;
    score += (hash(`${seed}:${text}`) % 100) / 1000;
    if (!best || score > best.score) best = { text, score };
  }
  if (best) taken.add(best.text.toLowerCase());
  return best?.text ?? null;
}

function hash(input: string) {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function localMonth(iso: string, timeZone: string) {
  const m = new Intl.DateTimeFormat("en-US", { timeZone, month: "numeric" }).format(new Date(iso));
  return Number(m) - 1;
}

export function buildStats(input: {
  user: RawProfile;
  commits: RawCommit[];
  source: "public" | "owner";
  timeZone?: string;
  now: Date;
}): AlbumStats {
  const { user, source, now } = input;
  const timeZone = safeTimeZone(input.timeZone);
  const cc = user.contributionsCollection;

  const days = cc.contributionCalendar.weeks.flatMap((w) => w.contributionDays);
  const first = days[0];
  const calendar: number[] = new Array(cc.contributionCalendar.weeks.length * 7).fill(-1);
  let calendarStart = `${SEASON}-01-01`;
  if (first) {
    const start = new Date(`${first.date}T00:00:00Z`);
    start.setUTCDate(start.getUTCDate() - first.weekday);
    calendarStart = start.toISOString().slice(0, 10);
    const today = now.toISOString().slice(0, 10);
    for (const d of days) {
      if (d.date > today) continue;
      const idx = Math.round((Date.parse(`${d.date}T00:00:00Z`) - start.getTime()) / 86_400_000);
      if (idx >= 0 && idx < calendar.length) calendar[idx] = d.contributionCount;
    }
  }

  let longest = 0;
  let longestEnd: string | null = null;
  let run = 0;
  let busiestDay: AlbumStats["busiestDay"] = null;
  let activeDays = 0;
  for (const d of days.filter((day) => day.date <= now.toISOString().slice(0, 10))) {
    if (d.contributionCount > 0) {
      activeDays++;
      run++;
      if (run > longest) {
        longest = run;
        longestEnd = d.date;
      }
    } else {
      run = 0;
    }
    if (!busiestDay || d.contributionCount > busiestDay.count) busiestDay = { date: d.date, count: d.contributionCount };
  }
  if (busiestDay && busiestDay.count === 0) busiestDay = null;

  const langWeights = new Map<string, { color: string; weight: number }>();
  for (const r of cc.commitContributionsByRepository) {
    const edges = r.repository.languages.edges;
    const total = edges.reduce((s, e) => s + e.size, 0);
    if (total === 0) continue;
    for (const e of edges) {
      const prev = langWeights.get(e.node.name) ?? { color: e.node.color ?? "#888888", weight: 0 };
      prev.weight += r.contributions.totalCount * (e.size / total);
      langWeights.set(e.node.name, prev);
    }
  }
  const langTotal = [...langWeights.values()].reduce((s, l) => s + l.weight, 0) || 1;
  const languages: LanguageShare[] = [...langWeights.entries()]
    .map(([name, l]) => ({ name, color: l.color, share: l.weight / langTotal }))
    .sort((a, b) => b.share - a.share)
    .filter((l) => l.share >= 0.02)
    .slice(0, 6);

  const repos = cc.commitContributionsByRepository.slice(0, 6).map((r) => ({
    name: r.repository.isPrivate ? "private repo" : r.repository.name,
    owner: r.repository.isPrivate ? "" : r.repository.owner.login,
    commits: r.contributions.totalCount,
    stars: r.repository.isPrivate ? 0 : r.repository.stargazerCount,
    language: r.repository.primaryLanguage?.name ?? null,
    color: r.repository.primaryLanguage?.color ?? null,
    description: r.repository.isPrivate ? null : r.repository.description,
    isPrivate: r.repository.isPrivate,
  }));

  const hours = new Array(24).fill(0);
  const weekdays = new Array(7).fill(0);
  const kinds: CommitKinds = { feat: 0, fix: 0, chore: 0, docs: 0, refactor: 0, other: 0 };
  const words = new Map<string, number>();
  let additions = 0;
  let deletions = 0;
  let wip = 0;
  let swears = 0;
  let shortest: string | null = null;
  let latest: AlbumStats["sample"]["latest"] = null;

  const commits = input.commits.filter((c) => !/^merge (pull request|branch)/i.test(c.message));
  for (const c of commits) {
    hours[localHour(c.committedDate, timeZone)]++;
    const wd = localWeekday(c.committedDate, timeZone);
    if (wd >= 0) weekdays[wd]++;
    additions += c.additions;
    deletions += c.deletions;
    const subject = c.message.split("\n")[0].trim();
    kinds[classify(subject)]++;
    if (/\bwip\b/i.test(subject)) wip++;
    if (SWEARS.test(c.message)) swears++;
    if (subject.length > 0 && (!shortest || subject.length < shortest.length)) shortest = subject;
    if (!latest || c.committedDate > latest.date) latest = { message: subject.slice(0, 120), date: c.committedDate };
    for (const w of subject.toLowerCase().replace(/^[a-z]+(\(.+?\))?!?:/, "").match(/[a-z][a-z'-]{2,}/g) ?? []) {
      if (!STOPWORDS.has(w)) words.set(w, (words.get(w) ?? 0) + 1);
    }
  }
  const topWords = [...words.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);

  const buckets = Array.from({ length: 6 }, () => ({ subjects: [] as string[], repos: new Map<string, number>() }));
  for (const c of commits) {
    const b = buckets[Math.min(5, Math.floor(localMonth(c.committedDate, timeZone) / 2))];
    b.subjects.push(c.message);
    if (c.repo) b.repos.set(c.repo, (b.repos.get(c.repo) ?? 0) + 1);
  }
  const taken = new Set<string>();
  const periods = buckets.map((b, i) => ({
    title: trackTitle(b.subjects, taken, `${user.login}:${i}`),
    repo: [...b.repos.entries()].sort((x, y) => y[1] - x[1])[0]?.[0] ?? null,
    commits: b.subjects.length,
  }));

  return {
    version: 1,
    login: user.login,
    name: user.name,
    avatarUrl: user.avatarUrl,
    year: SEASON,
    generatedAt: now.toISOString(),
    source,
    timeZone,
    calendarStart,
    calendar,
    totals: {
      contributions: cc.contributionCalendar.totalContributions,
      commits: cc.totalCommitContributions,
      privateContributions: cc.restrictedContributionsCount,
      pullRequests: cc.totalPullRequestContributions,
      reviews: cc.totalPullRequestReviewContributions,
      issues: cc.totalIssueContributions,
      repos: cc.totalRepositoriesWithContributedCommits,
    },
    languages,
    repos,
    hours,
    weekdays,
    sample: {
      commits: commits.length,
      additions,
      deletions,
      kinds,
      wip,
      swears,
      topWords,
      shortest: shortest ? shortest.slice(0, 80) : null,
      latest,
    },
    periods,
    streak: { longest, longestEnd },
    busiestDay,
    activeDays,
  };
}

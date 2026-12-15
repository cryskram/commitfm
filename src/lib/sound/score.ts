import type { AlbumStats } from "../types";
import { genreFor, type Preset } from "../genre";

export type Mode = "major" | "dorian" | "minor";

export type Role = "intro" | "verse" | "build" | "drop" | "breakdown" | "outro";

export type Voice = "arp" | "bell" | "pluck" | "keys";

export type Section = { startBar: number; endBar: number; role: Role; motif: number[]; contributions: number; rate: number };

export type Score = {
  seed: number;
  preset: Preset;
  bpm: number;
  beatsPerBar: 2 | 4;
  stepNote: "8n" | "16n";
  rootMidi: number;
  keyName: string;
  mode: Mode;
  scale: number[];
  swing: number;
  glitch: number;
  reverbDecay: number;
  reverbWet: number;
  voices: number;
  bars: number;
  energy: number[];
  hits: number[][];
  future: boolean[];
  progression: number[];
  motif: number[];
  motifLetters: string[];
  layers: { name: string; gain: number }[];
  sections: Section[];
  sectionOf: number[];
  streakBar: number | null;
  stutter: boolean[];
  voicesByLanguage: { name: string; voice: Voice; gain: number }[];
  makeup: number;
  barSeconds: number;
  duration: number;
};

const LEVEL: Record<Preset, number> = {
  synthwave: -18.9,
  lofi: -21.9,
  techno: -17.6,
  house: -17.7,
  chiptune: -18.1,
  jazz: -19.9,
  dreampop: -22.8,
  dnb: -20.1,
  ambient: -25.8,
};

export function makeupGain(preset: Preset, energy: number[], future: boolean[]) {
  const live = energy.filter((_, b) => !future[b]);
  const fill = live.reduce((s, v) => s + v, 0) / (live.length || 1);
  const predicted = LEVEL[preset] + 7 * Math.log10(Math.max(fill, 0.05) / 0.65);
  return 10 ** (clamp(-18 - predicted, 0, 8) / 20);
}

const SCALES: Record<Mode, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  minor: [0, 2, 3, 5, 7, 8, 10],
};

const NOTE_NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];

const TEMPO: Record<Preset, [number, number]> = {
  synthwave: [96, 118],
  lofi: [72, 88],
  techno: [124, 136],
  house: [118, 126],
  chiptune: [132, 150],
  jazz: [88, 112],
  dnb: [168, 176],
  ambient: [62, 74],
  dreampop: [84, 100],
};

const PROGRESSIONS: Record<Mode, number[][]> = {
  major: [
    [0, 4, 5, 3],
    [0, 5, 3, 4],
    [0, 3, 5, 4],
    [3, 4, 0, 5],
  ],
  dorian: [
    [0, 3, 0, 4],
    [1, 4, 0, 0],
    [0, 6, 3, 0],
  ],
  minor: [
    [0, 5, 2, 6],
    [0, 3, 5, 4],
    [0, 6, 5, 6],
    [5, 6, 0, 0],
  ],
};

export function hashString(input: string) {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function rng(seed: number) {
  let a = seed || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function nightShare(hours: number[]) {
  const total = hours.reduce((s, h) => s + h, 0) || 1;
  const night = [22, 23, 0, 1, 2, 3, 4].reduce((s, h) => s + hours[h], 0);
  return night / total;
}

export function peakHour(hours: number[]) {
  let best = 0;
  hours.forEach((v, i) => {
    if (v > hours[best]) best = i;
  });
  return hours[best] > 0 ? best : null;
}

export function buildScore(stats: AlbumStats): Score {
  const seed = hashString(`${stats.login}:${stats.year}`);
  const rand = rng(seed);
  const { preset } = genreFor(stats);

  const activity = Math.log10(stats.totals.contributions + 1) / Math.log10(4000);
  const [lo, hi] = TEMPO[preset];
  const bpm = Math.round(lo + (hi - lo) * clamp(activity, 0, 1));
  const beatsPerBar = bpm >= 100 ? 4 : 2;

  const night = nightShare(stats.hours);
  const mode: Mode = preset === "jazz" ? "dorian" : night > 0.33 ? "minor" : night > 0.18 ? "dorian" : "major";
  const rootPc = seed % 12;
  const rootMidi = 36 + rootPc + (rootPc < 4 ? 12 : 0);

  const weekend = (stats.weekdays[0] + stats.weekdays[6]) / (stats.weekdays.reduce((s, v) => s + v, 0) || 1);
  const swing = preset === "techno" || preset === "chiptune" ? 0 : clamp(weekend * 1.4, 0, 0.6);

  const fixRatio = stats.sample.commits ? stats.sample.kinds.fix / stats.sample.commits : 0;
  const glitch = clamp(fixRatio * 1.6 + stats.sample.wip * 0.01, 0, 0.6);

  const stars = stats.repos.reduce((s, r) => s + r.stars, 0);
  const stage = clamp(Math.log10(stars + 1) / 4, 0, 1);

  const collab = stats.totals.pullRequests + stats.totals.reviews;
  const voices = 2 + Math.round(clamp(Math.log2(collab + 1) / 2, 0, 3));

  const bars = Math.floor(stats.calendar.length / 7);
  const weekTotals = Array.from({ length: bars }, (_, b) =>
    stats.calendar.slice(b * 7, b * 7 + 7).reduce((s, v) => s + Math.max(0, v), 0),
  );
  const future = Array.from({ length: bars }, (_, b) => stats.calendar.slice(b * 7, b * 7 + 7).every((v) => v < 0));
  const sorted = [...weekTotals].filter((v) => v > 0).sort((a, b) => a - b);
  const ref = sorted[Math.floor(sorted.length * 0.9)] || 1;
  const energy = weekTotals.map((v) => clamp(Math.sqrt(v / ref), 0, 1));

  const dayRef = Math.max(1, ...stats.calendar);
  const hits = Array.from({ length: bars }, (_, b) => {
    const days = stats.calendar.slice(b * 7, b * 7 + 7).map((v) => (v > 0 ? clamp(Math.sqrt(v / dayRef) + 0.25, 0, 1) : 0));
    return [...days, days[6] > 0 && days[0] > 0 ? 0.5 : 0];
  });

  const choices = PROGRESSIONS[mode];
  const progression = choices[Math.floor(rand() * choices.length)];

  const motifLetters = stats.login.replace(/[^a-z0-9]/gi, "").toLowerCase().slice(0, 8).split("");
  const motif = Array.from({ length: 8 }, (_, i) =>
    motifLetters.length ? motifLetters[i % motifLetters.length].charCodeAt(0) % 9 : [0, 2, 4, 2, 0, 4, 3, 1][i],
  );

  const layers = stats.languages.slice(0, 4).map((l) => ({ name: l.name, gain: clamp(0.35 + l.share, 0.35, 1) }));
  const voicesByLanguage = layers.map((l) => ({ ...l, voice: VOICES[hashString(l.name) % VOICES.length] }));

  const sections = arrange(stats, bars, future, motif, seed);
  const sectionOf = Array.from({ length: bars }, (_, bar) => sections.findIndex((x) => bar >= x.startBar && bar < x.endBar));
  const streakWeek = stats.streak.longestEnd
    ? Math.floor((Date.parse(stats.streak.longestEnd) - Date.parse(stats.calendarStart)) / WEEK_MS)
    : NaN;
  const streakBar = streakWeek >= 0 && streakWeek < bars && !future[streakWeek] ? streakWeek : null;
  const stutter = sections.map((_, i) => (stats.periods?.[i]?.fixShare ?? 0) >= 0.3);

  const barSeconds = (beatsPerBar * 60) / bpm;

  return {
    seed,
    preset,
    bpm,
    beatsPerBar,
    stepNote: beatsPerBar === 4 ? "8n" : "16n",
    rootMidi,
    keyName: `${NOTE_NAMES[rootPc]} ${mode === "major" ? "major" : mode === "minor" ? "minor" : "dorian"}`,
    mode,
    scale: SCALES[mode],
    swing,
    glitch,
    reverbDecay: 1.5 + stage * 6,
    reverbWet: 0.18 + stage * 0.27,
    voices,
    bars,
    energy,
    hits,
    future,
    progression,
    motif,
    motifLetters,
    layers,
    sections,
    sectionOf,
    streakBar,
    stutter,
    voicesByLanguage,
    makeup: makeupGain(preset, energy, future),
    barSeconds,
    duration: bars * barSeconds + 4,
  };
}

const WEEK_MS = 7 * 86_400_000;

const VOICES: Voice[] = ["arp", "bell", "pluck", "keys"];

function vary(base: number[], i: number, seed: number) {
  if (i === 0) return base;
  const kind = (Math.floor(rng(seed + i * 101)() * 4) + i) % 4;
  if (kind === 0) return base.map((n) => n + 2);
  if (kind === 1) return [...base].reverse();
  if (kind === 2) return base.map((n, j) => (j % 2 ? -1 : n));
  return base.map((n, j) => (j < 4 ? n : 8 - base[j - 4]));
}

function arrange(stats: AlbumStats, bars: number, future: boolean[], motif: number[], seed: number): Section[] {
  const start = Date.parse(`${stats.calendarStart}T00:00:00Z`);
  const barOfMonth = (m: number) => clamp(Math.floor((Date.UTC(stats.year, m, 1) - start) / WEEK_MS), 0, bars);
  const parts = Array.from({ length: 6 }, (_, i) => {
    const startBar = i === 0 ? 0 : barOfMonth(i * 2);
    const endBar = i === 5 ? bars : barOfMonth(i * 2 + 2);
    const days = stats.calendar.slice(startBar * 7, endBar * 7);
    const contributions = days.reduce((s, v) => s + Math.max(0, v), 0);
    const recorded = days.filter((v) => v >= 0).length;
    const unreached = future.slice(startBar, endBar).every(Boolean);
    return { startBar, endBar, contributions, rate: recorded ? contributions / recorded : 0, unreached };
  });
  const live = parts.map((p, i) => (p.unreached ? -1 : i)).filter((i) => i >= 0);
  const max = Math.max(0, ...live.map((i) => parts[i].rate));
  const drop = max > 0 ? live.find((i) => parts[i].rate === max)! : -1;
  const intro = live.find((i) => i !== drop) === live[0] ? live[0] : -1;
  const rest = live.filter((i) => i !== drop && i !== intro);
  const quietest = rest.length ? rest.reduce((a, b) => (parts[b].rate < parts[a].rate ? b : a)) : -1;
  const breakdown = live.length >= 4 && quietest >= 0 && parts[quietest].rate < max * 0.5 ? quietest : -1;
  return parts.map((p, i) => {
    const role: Role = p.unreached
      ? "outro"
      : i === drop
        ? "drop"
        : i === intro
          ? "intro"
          : i === breakdown
            ? "breakdown"
            : max > 0 && p.rate / max >= 0.5
              ? "build"
              : "verse";
    return { startBar: p.startBar, endBar: p.endBar, role, motif: vary(motif, i, seed), contributions: p.contributions, rate: p.rate };
  });
}

export function degreeToMidi(score: Pick<Score, "rootMidi" | "scale">, degree: number, octave = 0) {
  const len = score.scale.length;
  const oct = Math.floor(degree / len);
  const idx = ((degree % len) + len) % len;
  return score.rootMidi + score.scale[idx] + 12 * (oct + octave);
}

export function chordAt(score: Score, bar: number, size = 3) {
  const root = score.progression[Math.floor(bar / 2) % score.progression.length];
  return Array.from({ length: size }, (_, i) => degreeToMidi(score, root + i * 2, 1));
}

export type Parts = {
  kick: boolean;
  snare: boolean;
  hat: boolean;
  bass: boolean;
  arp: boolean;
  lead: boolean;
  bell: boolean;
  double: boolean;
  roll: boolean;
  closed: boolean;
  leadVelocity: number;
};

export function parts(role: Role, e: number, barInSection: number, length: number): Parts {
  const last = barInSection === length - 1;
  const drums = role === "verse" || role === "build" || role === "drop" || (role === "intro" && barInSection >= length - 2);
  const scale = role === "outro" ? 0.5 : role === "intro" ? 0.8 : 1;
  return {
    kick: drums,
    snare: drums,
    hat: drums || role === "intro",
    bass: drums,
    arp: role === "build" || role === "drop",
    lead: true,
    bell: role === "drop",
    double: role === "drop",
    roll: role === "build" && last,
    closed: role === "breakdown" || role === "outro",
    leadVelocity: (0.3 + clamp(e, 0, 1) * 0.5) * scale,
  };
}

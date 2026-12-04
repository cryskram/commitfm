export type LanguageShare = {
  name: string;
  color: string;
  share: number;
};

export type RepoCut = {
  name: string;
  owner: string;
  commits: number;
  stars: number;
  language: string | null;
  color: string | null;
  description: string | null;
  isPrivate: boolean;
};

export type CommitKinds = {
  feat: number;
  fix: number;
  chore: number;
  docs: number;
  refactor: number;
  other: number;
};

export type AlbumStats = {
  version: 1;
  login: string;
  name: string | null;
  avatarUrl: string;
  year: number;
  generatedAt: string;
  source: "public" | "owner";
  timeZone: string;
  calendarStart: string;
  calendar: number[];
  totals: {
    contributions: number;
    commits: number;
    privateContributions: number;
    pullRequests: number;
    reviews: number;
    issues: number;
    repos: number;
  };
  languages: LanguageShare[];
  repos: RepoCut[];
  hours: number[];
  weekdays: number[];
  sample: {
    commits: number;
    additions: number;
    deletions: number;
    kinds: CommitKinds;
    wip: number;
    swears: number;
    topWords: [string, number][];
    shortest: string | null;
    latest: { message: string; date: string } | null;
  };
  streak: { longest: number; longestEnd: string | null };
  busiestDay: { date: string; count: number } | null;
  activeDays: number;
  periods?: { repo: string | null; commits: number; hour: number | null; weekday: number | null; fixShare: number; weekendShare: number }[];
};

export type AlbumSummary = {
  title: string;
  genreLabel: string;
  name: string | null;
  contributions: number;
  weeks: number[];
  keyName: string;
  bpm: number;
};

export type Visibility = "hidden" | "link" | "wall";

export type AlbumRecord = {
  login: string;
  year: number;
  publicStats: AlbumStats | null;
  ownerStats: AlbumStats | null;
  visibility: Visibility | null;
  likes: number;
  plays: number;
  genre: string | null;
  summary: AlbumSummary | null;
  updatedAt: Date;
};

import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import { albums, hasDatabase } from "./db";
import { redis, allow } from "./redis";
import { fetchGitHubYear, GitHubError } from "./github";
import { buildStats } from "./stats";
import { genreFor } from "./genre";
import { liner } from "./liner";
import { SEASON } from "./season";
import type { AlbumRecord, AlbumStats, AlbumSummary, Visibility } from "./types";

const FRESH_MS = 6 * 60 * 60 * 1000;
const CACHE_TTL = 60 * 60;

export class AlbumError extends Error {
  constructor(
    public kind: "hidden" | "throttled" | "capacity" | "busy" | GitHubError["kind"],
    message: string,
  ) {
    super(message);
  }
}

const cacheKey = (login: string) => `album:v1:${SEASON}:${login}`;

const memory = (globalThis as unknown as { _albums?: Map<string, { record: AlbumRecord; until: number }> })._albums ??
  new Map<string, { record: AlbumRecord; until: number }>();
(globalThis as unknown as { _albums?: typeof memory })._albums = memory;

function remember(login: string, record: AlbumRecord) {
  if (memory.size > 500) memory.delete(memory.keys().next().value!);
  memory.set(login, { record, until: Date.now() + CACHE_TTL * 1000 });
}

export async function loadRecord(login: string): Promise<AlbumRecord | null> {
  const hit = memory.get(login);
  const fallback = hit && hit.until > Date.now() ? hit.record : null;
  if (hasDatabase()) {
    try {
      const doc = await (await albums()).findOne({ login, year: SEASON }, { projection: { _id: 0 } });
      return doc ?? fallback;
    } catch (err) {
      console.error("mongo read failed, serving from memory", err);
      return fallback;
    }
  }
  const r = redis();
  if (!r) return fallback;
  try {
    return (await r.get<AlbumRecord>(cacheKey(login))) ?? fallback;
  } catch (err) {
    console.error("redis read failed", err);
    return fallback;
  }
}

export async function publicRecord(login: string): Promise<AlbumRecord | null> {
  "use cache";
  cacheTag(recordTag(login));
  cacheLife({ stale: 60, revalidate: 600, expire: 3600 });
  return loadRecord(login);
}

export const recordTag = (login: string) => `record:${SEASON}:${login}`;

function invalidate(tags: string[], immediate = false) {
  for (const tag of tags) {
    try {
      revalidateTag(tag, immediate ? { expire: 0 } : "max");
    } catch {
      continue;
    }
  }
}

async function saveRecord(login: string, patch: Partial<AlbumRecord>) {
  const keepLocally = () => {
    const prev = memory.get(login)?.record ?? emptyRecord(login);
    remember(login, { ...prev, ...patch, updatedAt: new Date() });
  };
  const r = redis();
  try {
    if (hasDatabase()) {
      await (await albums()).updateOne(
        { login, year: SEASON },
        {
          $set: { ...patch, updatedAt: new Date() },
          $setOnInsert: {
            ...Object.fromEntries(
              Object.entries(emptyRecord(login)).filter(([k]) => !(k in patch) && k !== "updatedAt" && k !== "login" && k !== "year"),
            ),
          },
        },
        { upsert: true },
      );
      memory.delete(login);
    } else if (r) {
      const prev = (await r.get<AlbumRecord>(cacheKey(login))) ?? emptyRecord(login);
      await r.set(cacheKey(login), { ...prev, ...patch, updatedAt: new Date() }, { ex: CACHE_TTL });
      memory.delete(login);
    } else {
      keepLocally();
    }
  } catch (err) {
    console.error("record store failed, keeping it in memory", err);
    keepLocally();
  }
  invalidate([recordTag(login)], "visibility" in patch);
  if ("visibility" in patch || "summary" in patch) invalidate(["wall"], "visibility" in patch);
}

function emptyRecord(login: string): AlbumRecord {
  return {
    login,
    year: SEASON,
    publicStats: null,
    ownerStats: null,
    visibility: null,
    likes: 0,
    plays: 0,
    genre: null,
    summary: null,
    updatedAt: new Date(),
  };
}

export function statsForViewer(record: AlbumRecord, viewerLogin: string | null): AlbumStats | null {
  const isOwner = viewerLogin === record.login;
  if (isOwner) return record.ownerStats ?? record.publicStats;
  if (record.visibility === "hidden") return null;
  if (record.visibility === "link" || record.visibility === "wall") return record.ownerStats ?? record.publicStats;
  return record.publicStats;
}

export function isFresh(stats: AlbumStats | null) {
  return Boolean(stats && stats.periods && "weekday" in stats.periods[0] && Date.now() - Date.parse(stats.generatedAt) < FRESH_MS);
}

export async function pressAlbum(opts: {
  login: string;
  viewer: { login: string; accessToken?: string } | null;
  timeZone?: string;
  clientId: string;
  force?: boolean;
}) {
  const { login, viewer } = opts;
  const asOwner = Boolean(viewer && viewer.login === login && viewer.accessToken);
  const record = await loadRecord(login);

  if (record?.visibility === "hidden" && !asOwner) {
    throw new AlbumError("hidden", "This album is private");
  }

  const existing = record ? (asOwner ? record.ownerStats : record.publicStats) : null;
  const betterZone = Boolean(existing && existing.timeZone === "UTC" && opts.timeZone && opts.timeZone !== "UTC");
  if (record && existing && isFresh(existing) && !opts.force && !betterZone) {
    return { record, stats: statsForViewer(record, viewer?.login ?? null) ?? existing };
  }

  const bucket = asOwner ? "generate-owner" : "generate";
  if (!(await allow(bucket, asOwner ? `u:${viewer!.login}` : opts.clientId))) {
    if (existing) return { record: record!, stats: existing };
    throw new AlbumError("throttled", "Too many new albums from this connection");
  }
  if (!asOwner && !(await allow("generate-global", "all"))) {
    if (existing) return { record: record!, stats: existing };
    throw new AlbumError("capacity", "Anonymous budget used up for this hour");
  }

  const r = redis();
  const lockKey = `lock:${SEASON}:${login}:${asOwner ? "o" : "p"}`;
  if (r && !(await r.set(lockKey, 1, { nx: true, ex: 40 }))) {
    throw new AlbumError("busy", "This album is already being cut");
  }

  try {
    const raw = await fetchGitHubYear(login, asOwner ? viewer!.accessToken : undefined);
    const stats = buildStats({ ...raw, timeZone: opts.timeZone, now: new Date() });
    const canonical = stats.login.toLowerCase();
    const patch: Partial<AlbumRecord> = asOwner ? { ownerStats: stats } : { publicStats: stats };
    const merged = { ...(record ?? emptyRecord(canonical)), ...patch };
    const shown = merged.ownerStats ?? merged.publicStats ?? stats;
    patch.genre = genreFor(shown).preset;
    patch.summary = summarize(shown);
    await saveRecord(canonical, patch);
    const next = { ...merged, ...patch };
    return { record: next, stats: statsForViewer(next, viewer?.login ?? null) ?? stats };
  } catch (err) {
    if (err instanceof GitHubError) throw new AlbumError(err.kind, err.message);
    throw err;
  } finally {
    if (r) await r.del(lockKey);
  }
}

export function summarize(stats: AlbumStats): AlbumSummary {
  const meta = liner(stats);
  const weeks = Array.from({ length: Math.floor(stats.calendar.length / 7) }, (_, w) =>
    stats.calendar.slice(w * 7, w * 7 + 7).reduce((s, v) => s + Math.max(0, v), 0),
  );
  return {
    title: meta.title,
    genreLabel: meta.genre.label,
    name: stats.name,
    contributions: stats.totals.contributions,
    weeks,
    keyName: meta.score.keyName,
    bpm: meta.score.bpm,
  };
}

export async function setVisibility(login: string, visibility: Visibility) {
  await saveRecord(login, { visibility });
}

const localLikes = (globalThis as unknown as { _likes?: Map<string, Set<string>> })._likes ?? new Map<string, Set<string>>();
(globalThis as unknown as { _likes?: typeof localLikes })._likes = localLikes;

export async function toggleLike(login: string, liker: string) {
  const r = redis();
  const key = `likes:${SEASON}:${login}`;
  let liked: boolean;
  let likes: number;
  if (r) {
    liked = Boolean(await r.sadd(key, liker));
    if (!liked) await r.srem(key, liker);
    likes = await r.scard(key);
  } else {
    const set = localLikes.get(key) ?? new Set<string>();
    liked = !set.has(liker);
    if (liked) set.add(liker);
    else set.delete(liker);
    localLikes.set(key, set);
    likes = set.size;
  }
  await saveRecord(login, { likes });
  return { liked, likes };
}

export async function hasLiked(login: string, liker: string) {
  const r = redis();
  const key = `likes:${SEASON}:${login}`;
  if (!r) return localLikes.get(key)?.has(liker) ?? false;
  return Boolean(await r.sismember(key, liker));
}

export async function countPlay(login: string) {
  if (!hasDatabase()) return;
  try {
    await (await albums()).updateOne({ login, year: SEASON }, { $inc: { plays: 1 } });
  } catch (err) {
    console.error("play count failed", err);
  }
}

export async function wall(opts: { genre?: string; limit?: number }) {
  "use cache";
  cacheTag("wall");
  cacheLife({ stale: 60, revalidate: 120, expire: 3600 });
  if (!hasDatabase()) return [];
  const filter: Record<string, unknown> = { year: SEASON, visibility: "wall" };
  if (opts.genre) filter.genre = opts.genre;
  try {
    return await (await albums())
      .find(filter, { projection: { _id: 0, login: 1, likes: 1, plays: 1, genre: 1, summary: 1 } })
      .sort({ likes: -1, plays: -1 })
      .limit(opts.limit ?? 60)
      .toArray();
  } catch (err) {
    console.error("wall read failed", err);
    return [];
  }
}

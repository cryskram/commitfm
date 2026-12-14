import "server-only";
import { cache } from "react";
import { albums, hasDatabase, likes as likeStore } from "./db";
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
  const r = redis();
  if (r) {
    try {
      const cached = await r.get<AlbumRecord>(cacheKey(login));
      if (cached) return cached;
    } catch (err) {
      console.error("redis read failed", err);
    }
  }
  if (!hasDatabase()) return fallback;
  try {
    const doc = await (await albums()).findOne({ login, year: SEASON }, { projection: { _id: 0 } });
    if (doc && r) await r.set(cacheKey(login), doc, { ex: CACHE_TTL }).catch(() => null);
    return doc ?? fallback;
  } catch (err) {
    console.error("mongo read failed, serving from memory", err);
    return fallback;
  }
}

export const getRecord = cache(loadRecord);

async function saveRecord(
  login: string,
  patch: Partial<AlbumRecord>,
  opts: { strict?: boolean; inc?: { likes?: number } } = {},
): Promise<AlbumRecord> {
  const applyInc = (rec: AlbumRecord): AlbumRecord => ({ ...rec, likes: Math.max(0, rec.likes + (opts.inc?.likes ?? 0)) });
  const keepLocally = () => {
    const next = applyInc({ ...(memory.get(login)?.record ?? emptyRecord(login)), ...patch, updatedAt: new Date() });
    remember(login, next);
    return next;
  };
  const r = redis();
  try {
    if (hasDatabase()) {
      const skip = new Set([...Object.keys(patch), ...Object.keys(opts.inc ?? {}), "updatedAt", "login", "year"]);
      const doc = await (await albums()).findOneAndUpdate(
        { login, year: SEASON },
        {
          $set: { ...patch, updatedAt: new Date() },
          ...(opts.inc ? { $inc: opts.inc } : {}),
          $setOnInsert: Object.fromEntries(Object.entries(emptyRecord(login)).filter(([k]) => !skip.has(k))),
        },
        { upsert: true, returnDocument: "after", projection: { _id: 0 } },
      );
      memory.delete(login);
      if (doc && r) await r.set(cacheKey(login), doc, { ex: CACHE_TTL }).catch(() => null);
      return doc ?? applyInc({ ...emptyRecord(login), ...patch });
    }
    if (r) {
      const next = applyInc({ ...((await r.get<AlbumRecord>(cacheKey(login))) ?? emptyRecord(login)), ...patch, updatedAt: new Date() });
      await r.set(cacheKey(login), next, { ex: CACHE_TTL });
      return next;
    }
    return keepLocally();
  } catch (err) {
    if (opts.strict) throw err;
    console.error("record store failed, keeping it in memory", err);
    return keepLocally();
  }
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
  const locked = r ? await r.set(lockKey, 1, { nx: true, ex: 90 }).catch(() => "OK") : "OK";
  if (!locked) throw new AlbumError("busy", "This album is already being cut");

  try {
    let raw: Awaited<ReturnType<typeof fetchGitHubYear>>;
    try {
      raw = await fetchGitHubYear(login, asOwner ? viewer!.accessToken : undefined);
    } catch (err) {
      if (!(asOwner && err instanceof GitHubError && err.kind === "unauthorized")) throw err;
      raw = await fetchGitHubYear(login);
    }
    const stats = buildStats({ ...raw, timeZone: opts.timeZone, now: new Date() });
    const canonical = stats.login.toLowerCase();
    const patch: Partial<AlbumRecord> = raw.source === "owner" ? { ownerStats: stats } : { publicStats: stats };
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
    if (r) await r.del(lockKey).catch(() => null);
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
  await saveRecord(login, { visibility }, { strict: true });
}

const localLikes = (globalThis as unknown as { _likes?: Map<string, Set<string>> })._likes ?? new Map<string, Set<string>>();
(globalThis as unknown as { _likes?: typeof localLikes })._likes = localLikes;

export async function toggleLike(login: string, liker: string) {
  if (!hasDatabase()) {
    const key = `${SEASON}:${login}`;
    const set = localLikes.get(key) ?? new Set<string>();
    const liked = !set.has(liker);
    if (liked) set.add(liker);
    else set.delete(liker);
    localLikes.set(key, set);
    await saveRecord(login, { likes: set.size }, { strict: true });
    return { liked, likes: set.size };
  }
  const col = await likeStore();
  let liked = true;
  try {
    await col.insertOne({ login, year: SEASON, liker, at: new Date() });
  } catch (err) {
    if ((err as { code?: number }).code !== 11000) throw err;
    await col.deleteOne({ login, year: SEASON, liker });
    liked = false;
  }
  const saved = await saveRecord(login, {}, { strict: true, inc: { likes: liked ? 1 : -1 } });
  return { liked, likes: Math.max(0, saved.likes) };
}

export async function hasLiked(login: string, liker: string) {
  if (!hasDatabase()) return localLikes.get(`${SEASON}:${login}`)?.has(liker) ?? false;
  return Boolean(await (await likeStore()).findOne({ login, year: SEASON, liker }, { projection: { _id: 1 } }));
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

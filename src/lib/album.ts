import { albums, hasDatabase } from "./db";
import { redis, allow } from "./redis";
import { fetchGitHubYear, GitHubError } from "./github";
import { buildStats } from "./stats";
import { genreFor } from "./genre";
import { SEASON } from "./season";
import type { AlbumRecord, AlbumStats, Visibility } from "./types";

const FRESH_MS = 6 * 60 * 60 * 1000;
const CACHE_TTL = 60 * 60;

export class AlbumError extends Error {
  constructor(
    public kind: "hidden" | "throttled" | "busy" | GitHubError["kind"],
    message: string,
  ) {
    super(message);
  }
}

const cacheKey = (login: string) => `album:v1:${SEASON}:${login}`;

export async function loadRecord(login: string): Promise<AlbumRecord | null> {
  const r = redis();
  if (r) {
    const cached = await r.get<AlbumRecord>(cacheKey(login));
    if (cached) return cached;
  }
  if (!hasDatabase()) return null;
  const doc = await (await albums()).findOne({ login, year: SEASON }, { projection: { _id: 0 } });
  if (doc && r) await r.set(cacheKey(login), doc, { ex: CACHE_TTL });
  return doc;
}

async function saveRecord(login: string, patch: Partial<AlbumRecord>) {
  const r = redis();
  if (!hasDatabase()) {
    if (!r) return;
    const prev = (await r.get<AlbumRecord>(cacheKey(login))) ?? emptyRecord(login);
    await r.set(cacheKey(login), { ...prev, ...patch, updatedAt: new Date() }, { ex: CACHE_TTL });
    return;
  }
  const col = await albums();
  await col.updateOne(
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
  if (r) await r.del(cacheKey(login));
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

function isFresh(stats: AlbumStats | null) {
  return Boolean(stats && Date.now() - Date.parse(stats.generatedAt) < FRESH_MS);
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
  if (record && existing && isFresh(existing) && !opts.force) {
    return { record, stats: statsForViewer(record, viewer?.login ?? null) ?? existing };
  }

  const bucket = asOwner ? "generate-owner" : "generate";
  if (!(await allow(bucket, asOwner ? `u:${viewer!.login}` : opts.clientId))) {
    if (existing) return { record: record!, stats: existing };
    throw new AlbumError("throttled", "Too many new albums from this connection");
  }

  const r = redis();
  const lockKey = `lock:${SEASON}:${login}:${asOwner ? "o" : "p"}`;
  if (r && !(await r.set(lockKey, 1, { nx: true, ex: 40 }))) {
    throw new AlbumError("busy", "This album is already being pressed");
  }

  try {
    const raw = await fetchGitHubYear(login, asOwner ? viewer!.accessToken : undefined);
    const stats = buildStats({ ...raw, timeZone: opts.timeZone, now: new Date() });
    const canonical = stats.login.toLowerCase();
    const patch: Partial<AlbumRecord> = asOwner ? { ownerStats: stats } : { publicStats: stats };
    patch.genre = genreFor(stats).preset;
    await saveRecord(canonical, patch);
    const next = { ...(record ?? emptyRecord(canonical)), ...patch };
    return { record: next, stats: statsForViewer(next, viewer?.login ?? null) ?? stats };
  } catch (err) {
    if (err instanceof GitHubError) throw new AlbumError(err.kind, err.message);
    throw err;
  } finally {
    if (r) await r.del(lockKey);
  }
}

export async function setVisibility(login: string, visibility: Visibility) {
  await saveRecord(login, { visibility });
}

export async function toggleLike(login: string, liker: string) {
  const r = redis();
  if (!r) throw new Error("Likes need Redis");
  const key = `likes:${SEASON}:${login}`;
  const added = await r.sadd(key, liker);
  if (!added) await r.srem(key, liker);
  const likes = await r.scard(key);
  if (hasDatabase()) {
    await (await albums()).updateOne({ login, year: SEASON }, { $set: { likes } });
  }
  await r.del(cacheKey(login));
  return { liked: Boolean(added), likes };
}

export async function hasLiked(login: string, liker: string) {
  const r = redis();
  if (!r) return false;
  return Boolean(await r.sismember(`likes:${SEASON}:${login}`, liker));
}

export async function countPlay(login: string) {
  const r = redis();
  if (r) await r.incr(`plays:${SEASON}:${login}`);
  if (hasDatabase()) await (await albums()).updateOne({ login, year: SEASON }, { $inc: { plays: 1 } });
}

export async function wall(opts: { genre?: string; limit?: number }) {
  if (!hasDatabase()) return [];
  const filter: Record<string, unknown> = { year: SEASON, visibility: "wall" };
  if (opts.genre) filter.genre = opts.genre;
  return (await albums())
    .find(filter, { projection: { _id: 0, login: 1, likes: 1, plays: 1, genre: 1, ownerStats: 1, publicStats: 1 } })
    .sort({ likes: -1, plays: -1 })
    .limit(opts.limit ?? 60)
    .toArray();
}

import "server-only";
import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";

let instance: Redis | null | undefined;

export function redis() {
  if (instance === undefined) {
    instance =
      process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN ? Redis.fromEnv({ retry: { retries: 0 }, signal: () => AbortSignal.timeout(1500) })
        : null;
  }
  return instance;
}

export type Bucket = "generate" | "generate-owner" | "generate-global" | "play" | "like";

const HOUR = 60 * 60 * 1000;

const LIMITS: Record<Bucket, number> = {
  generate: 12,
  "generate-owner": 30,
  "generate-global": Number(process.env.ANON_SPINS_PER_HOUR ?? 1500),
  play: 60,
  like: 120,
};

const limiters = new Map<Bucket, Ratelimit>();

const local = (globalThis as unknown as { _limits?: Map<string, number[]> })._limits ?? new Map<string, number[]>();
(globalThis as unknown as { _limits?: typeof local })._limits = local;

function allowLocally(bucket: Bucket, id: string) {
  const key = `${bucket}:${id}`;
  const now = Date.now();
  const hits = (local.get(key) ?? []).filter((t) => now - t < HOUR);
  if (hits.length >= LIMITS[bucket]) {
    local.set(key, hits);
    return false;
  }
  hits.push(now);
  local.set(key, hits);
  if (local.size > 20_000) local.delete(local.keys().next().value!);
  return true;
}

export async function allow(bucket: Bucket, id: string, opts: { local?: boolean } = {}) {
  const r = redis();
  if (!r || opts.local) return allowLocally(bucket, id);
  let limiter = limiters.get(bucket);
  if (!limiter) {
    limiter = new Ratelimit({
      redis: r,
      limiter: Ratelimit.slidingWindow(LIMITS[bucket], "1 h"),
      prefix: `rl:${bucket}`,
      ephemeralCache: new Map(),
    });
    limiters.set(bucket, limiter);
  }
  try {
    const { success } = await limiter.limit(id);
    return success;
  } catch (err) {
    console.error(`rate limit ${bucket} fell back to memory`, err);
    return allowLocally(bucket, id);
  }
}

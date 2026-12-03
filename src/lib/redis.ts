import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";

let instance: Redis | null | undefined;

export function redis() {
  if (instance === undefined) {
    instance =
      process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN ? Redis.fromEnv() : null;
  }
  return instance;
}

const limiters = new Map<string, Ratelimit>();

export async function allow(bucket: "generate" | "generate-owner" | "play" | "like", id: string) {
  const r = redis();
  if (!r) return true;
  const windows = {
    generate: Ratelimit.slidingWindow(12, "1 h"),
    "generate-owner": Ratelimit.slidingWindow(30, "1 h"),
    play: Ratelimit.slidingWindow(60, "1 h"),
    like: Ratelimit.slidingWindow(120, "1 h"),
  } as const;
  let limiter = limiters.get(bucket);
  if (!limiter) {
    limiter = new Ratelimit({ redis: r, limiter: windows[bucket], prefix: `rl:${bucket}` });
    limiters.set(bucket, limiter);
  }
  const { success } = await limiter.limit(id);
  return success;
}

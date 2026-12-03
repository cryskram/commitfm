import { NextResponse } from "next/server";
import { hasDatabase, pingDatabase } from "@/lib/db";
import { redis } from "@/lib/redis";

export async function GET(req: Request) {
  const key = new URL(req.url).searchParams.get("key");
  if (!process.env.HEALTH_KEY || key !== process.env.HEALTH_KEY) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const result: Record<string, unknown> = { ok: true };
  try {
    result.mongoMs = hasDatabase() ? await pingDatabase() : "not configured";
    const r = redis();
    if (r) {
      const started = performance.now();
      await r.ping();
      result.redisMs = Math.round(performance.now() - started);
    } else {
      result.redisMs = "not configured";
    }
  } catch (err) {
    return NextResponse.json({ ok: false, error: String(err) }, { status: 503 });
  }
  return NextResponse.json(result, { headers: { "cache-control": "no-store" } });
}

import { NextResponse } from "next/server";
import { viewer } from "@/auth";
import { publicRecord, statsForViewer } from "@/lib/album";
import { renderCard, type CardFormat } from "@/lib/card";
import { allow } from "@/lib/redis";
import { badLogin, clientId, loginFrom } from "@/lib/request";

const rendered = (globalThis as unknown as { _cards?: Map<string, ArrayBuffer> })._cards ?? new Map<string, ArrayBuffer>();
(globalThis as unknown as { _cards?: typeof rendered })._cards = rendered;

export async function GET(req: Request, ctx: { params: Promise<{ login: string }> }) {
  const login = await loginFrom(ctx.params);
  if (!login) return badLogin();
  const params = new URL(req.url).searchParams;
  const format: CardFormat = params.get("format") === "wide" ? "wide" : "story";
  const who = await viewer(req);

  const record = await publicRecord(login).catch(() => null);
  const stats = record ? statsForViewer(record, who?.login ?? null) : null;
  if (!stats) {
    return NextResponse.json(
      { error: "no-record", message: `There is no record for @${login} yet. Open /@${login} to spin it first.` },
      { status: 404, headers: { "cache-control": "public, max-age=60" } },
    );
  }

  const key = `${stats.login}:${format}:${stats.generatedAt}:${stats.timeZone}:${stats.source}`;
  let png = rendered.get(key);
  if (!png) {
    if (!(await allow("render", clientId(req)))) {
      return NextResponse.json({ error: "throttled", message: "Too many cards rendered from this connection. Try again later." }, { status: 429 });
    }
    png = await (await renderCard(stats, format)).arrayBuffer();
    if (rendered.size > 200) rendered.delete(rendered.keys().next().value!);
    rendered.set(key, png);
  }

  const headers = new Headers({ "content-type": "image/png" });
  headers.set("cache-control", stats.source === "owner" && who?.login === login ? "private, no-store" : "public, max-age=600, s-maxage=3600");
  if (params.get("download")) headers.set("content-disposition", `attachment; filename="commitfm-${login}-${stats.year}-${format}.png"`);
  return new Response(png, { status: 200, headers });
}

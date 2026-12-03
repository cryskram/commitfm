import { viewer } from "@/auth";
import { pressAlbum } from "@/lib/album";
import { renderCard, type CardFormat } from "@/lib/card";
import { albumErrorResponse, badLogin, clientId, loginFrom } from "@/lib/request";

const rendered = (globalThis as unknown as { _cards?: Map<string, ArrayBuffer> })._cards ?? new Map<string, ArrayBuffer>();
(globalThis as unknown as { _cards?: typeof rendered })._cards = rendered;

export async function GET(req: Request, ctx: { params: Promise<{ login: string }> }) {
  const login = await loginFrom(ctx.params);
  if (!login) return badLogin();
  const params = new URL(req.url).searchParams;
  const format: CardFormat = params.get("format") === "wide" ? "wide" : "story";
  const who = await viewer(req);
  try {
    const { stats } = await pressAlbum({ login, viewer: who, clientId: clientId(req), timeZone: params.get("tz") ?? undefined });
    const key = `${stats.login}:${format}:${stats.generatedAt}:${stats.timeZone}`;
    let png = rendered.get(key);
    if (!png) {
      png = await (await renderCard(stats, format)).arrayBuffer();
      if (rendered.size > 200) rendered.delete(rendered.keys().next().value!);
      rendered.set(key, png);
    }
    const headers = new Headers({ "content-type": "image/png" });
    headers.set("cache-control", who?.login === login ? "private, no-store" : "public, max-age=600, s-maxage=3600");
    if (params.get("download")) headers.set("content-disposition", `attachment; filename="commitfm-${login}-${stats.year}-${format}.png"`);
    return new Response(png, { status: 200, headers });
  } catch (err) {
    return albumErrorResponse(err);
  }
}

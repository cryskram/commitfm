import { viewer } from "@/auth";
import { pressAlbum } from "@/lib/album";
import { renderCard, type CardFormat } from "@/lib/card";
import { albumErrorResponse, badLogin, clientId, loginFrom } from "@/lib/request";

export async function GET(req: Request, ctx: { params: Promise<{ login: string }> }) {
  const login = await loginFrom(ctx.params);
  if (!login) return badLogin();
  const params = new URL(req.url).searchParams;
  const format: CardFormat = params.get("format") === "wide" ? "wide" : "story";
  const who = await viewer(req);
  try {
    const { stats } = await pressAlbum({ login, viewer: who, clientId: clientId(req), timeZone: params.get("tz") ?? undefined });
    const image = await renderCard(stats, format);
    const headers = new Headers(image.headers);
    headers.set("cache-control", who?.login === login ? "private, no-store" : "public, max-age=600, s-maxage=3600");
    if (params.get("download")) headers.set("content-disposition", `attachment; filename="commitfm-${login}-${stats.year}-${format}.png"`);
    return new Response(image.body, { status: 200, headers });
  } catch (err) {
    return albumErrorResponse(err);
  }
}

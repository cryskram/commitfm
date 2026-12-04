import { NextResponse } from "next/server";
import { viewer } from "@/auth";
import { hasLiked, pressAlbum } from "@/lib/album";
import { albumErrorResponse, badLogin, clientId, loginFrom, crossSite, forbiddenOrigin } from "@/lib/request";

export async function POST(req: Request, ctx: { params: Promise<{ login: string }> }) {
  if (crossSite(req)) return forbiddenOrigin();
  const login = await loginFrom(ctx.params);
  if (!login) return badLogin();
  const body = (await req.json().catch(() => ({}))) as { timeZone?: string; force?: boolean };
  const who = await viewer(req);
  try {
    const { record, stats } = await pressAlbum({
      login,
      viewer: who,
      timeZone: body.timeZone,
      clientId: clientId(req),
      force: Boolean(body.force) && who?.login === login,
    });
    return NextResponse.json({
      stats,
      visibility: record.visibility,
      likes: record.likes,
      plays: record.plays,
      isOwner: who?.login === login,
      viewerLogin: who?.login ?? null,
      liked: who && record.visibility === "wall" ? await hasLiked(login, who.login).catch(() => false) : false,
    });
  } catch (err) {
    return albumErrorResponse(err);
  }
}

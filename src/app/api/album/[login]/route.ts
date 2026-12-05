import { NextResponse } from "next/server";
import { viewer } from "@/auth";
import { hasLiked, pressAlbum } from "@/lib/album";
import { albumErrorResponse, badLogin, clientId, loginFrom, crossSite, forbiddenOrigin } from "@/lib/request";

export async function POST(req: Request, ctx: { params: Promise<{ login: string }> }) {
  if (crossSite(req)) return forbiddenOrigin();
  const login = await loginFrom(ctx.params);
  if (!login) return badLogin();
  const raw = (await req.json().catch(() => ({}))) as { timeZone?: unknown; force?: unknown };
  const body = {
    timeZone: typeof raw.timeZone === "string" && raw.timeZone.length <= 64 ? raw.timeZone : undefined,
    force: raw.force === true,
  };
  const who = await viewer(req);
  try {
    const { record, stats } = await pressAlbum({
      login,
      viewer: who,
      timeZone: body.timeZone,
      clientId: clientId(req),
      force: body.force && who?.login === login,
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

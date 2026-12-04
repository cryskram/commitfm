import { NextResponse } from "next/server";
import { countPlay } from "@/lib/album";
import { allow } from "@/lib/redis";
import { badLogin, clientId, loginFrom, crossSite, forbiddenOrigin } from "@/lib/request";

export async function POST(req: Request, ctx: { params: Promise<{ login: string }> }) {
  if (crossSite(req)) return forbiddenOrigin();
  const login = await loginFrom(ctx.params);
  if (!login) return badLogin();
  if (await allow("play", `${clientId(req)}:${login}`, { local: true })) await countPlay(login);
  return new NextResponse(null, { status: 204 });
}

import { NextResponse } from "next/server";
import { viewer } from "@/auth";
import { loadRecord, toggleLike } from "@/lib/album";
import { allow } from "@/lib/redis";
import { badLogin, loginFrom, crossSite, forbiddenOrigin } from "@/lib/request";

export async function POST(req: Request, ctx: { params: Promise<{ login: string }> }) {
  if (crossSite(req)) return forbiddenOrigin();
  const login = await loginFrom(ctx.params);
  if (!login) return badLogin();
  const who = await viewer(req);
  if (!who) return NextResponse.json({ error: "signin", message: "Sign in with GitHub to like albums." }, { status: 401 });
  if (!(await allow("like", who.login))) {
    return NextResponse.json({ error: "throttled", message: "Easy on the like button." }, { status: 429 });
  }
  const record = await loadRecord(login);
  if (record?.visibility !== "wall") {
    return NextResponse.json({ error: "not-on-wall", message: "Only albums on the wall can be liked." }, { status: 409 });
  }
  try {
    return NextResponse.json(await toggleLike(login, who.login));
  } catch (err) {
    console.error("like failed", err);
    return NextResponse.json({ error: "unavailable", message: "Likes are unavailable right now. Try again in a minute." }, { status: 503 });
  }
}

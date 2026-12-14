import { NextResponse } from "next/server";
import { viewer } from "@/auth";
import { loadRecord, setVisibility } from "@/lib/album";
import { badLogin, loginFrom, crossSite, forbiddenOrigin } from "@/lib/request";
import type { Visibility } from "@/lib/types";

const ALLOWED: Visibility[] = ["hidden", "link", "wall"];

export async function POST(req: Request, ctx: { params: Promise<{ login: string }> }) {
  if (crossSite(req)) return forbiddenOrigin();
  const login = await loginFrom(ctx.params);
  if (!login) return badLogin();
  const who = await viewer(req);
  if (who?.login !== login) {
    return NextResponse.json({ error: "forbidden", message: "Only the owner can change who hears this record." }, { status: 403 });
  }
  const { visibility } = (await req.json().catch(() => ({}))) as { visibility?: Visibility };
  if (!visibility || !ALLOWED.includes(visibility)) {
    return NextResponse.json({ error: "bad-visibility", message: "Pick hidden, link or wall." }, { status: 400 });
  }
  const record = await loadRecord(login);
  if (!record?.ownerStats) {
    return NextResponse.json({ error: "no-album", message: "Open your record while signed in first." }, { status: 409 });
  }
  try {
    await setVisibility(login, visibility);
  } catch (err) {
    console.error("visibility save failed", err);
    return NextResponse.json({ error: "unavailable", message: "Could not save that right now. Nothing changed, try again in a minute." }, { status: 503 });
  }
  return NextResponse.json({ visibility });
}

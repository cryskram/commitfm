import { NextResponse } from "next/server";
import { AlbumError } from "./album";
import { normalizeLogin } from "./season";

export function clientId(req: Request) {
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return `ip:${forwarded || req.headers.get("x-real-ip") || "local"}`;
}

export async function loginFrom(params: Promise<{ login: string }>) {
  return normalizeLogin((await params).login);
}

const STATUS: Record<AlbumError["kind"], number> = {
  hidden: 403,
  throttled: 429,
  busy: 409,
  "not-found": 404,
  "rate-limited": 503,
  unauthorized: 503,
  upstream: 502,
};

const MESSAGES: Record<AlbumError["kind"], string> = {
  hidden: "This record is private. Only its owner can play it.",
  throttled: "You have pressed a lot of records this hour. Try again in a bit, or sign in to use your own GitHub quota.",
  busy: "This record is already on the press. Give it a few seconds.",
  "not-found": "No GitHub account by that name. Check the spelling.",
  "rate-limited": "GitHub is rate limiting us right now. Sign in to use your own quota, or try again in a few minutes.",
  unauthorized: "The pressing plant lost its GitHub credentials. This one is on us; try again later.",
  upstream: "GitHub did not answer properly. Try again in a minute.",
};

export function albumErrorResponse(err: unknown) {
  if (err instanceof AlbumError) {
    return NextResponse.json({ error: err.kind, message: MESSAGES[err.kind] }, { status: STATUS[err.kind] });
  }
  console.error(err);
  return NextResponse.json({ error: "internal", message: "Something broke on our side. Try again." }, { status: 500 });
}

export function badLogin() {
  return NextResponse.json({ error: "bad-login", message: "That is not a valid GitHub username." }, { status: 400 });
}

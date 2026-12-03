"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { Visibility } from "@/lib/types";
import { SITE_URL } from "@/lib/season";

type Data = {
  visibility: Visibility | null;
  likes: number;
  isOwner: boolean;
  viewerLogin: string | null;
  liked: boolean;
  stats: { source: "public" | "owner" };
} | null;

const OPTIONS: { value: Visibility; label: string; detail: string }[] = [
  { value: "hidden", label: "Only me", detail: "Nobody else can open this album, not even the public-only version." },
  { value: "link", label: "Anyone with the link", detail: "Visitors hear the full pressing, private contribution counts included." },
  { value: "wall", label: "The link and the wall", detail: "Same as the link, and your album joins the public wall where people can like it." },
];

export function Ownership({
  login,
  data,
  onRepress,
  signIn,
}: {
  login: string;
  data: Data;
  onRepress: () => Promise<void>;
  signIn: ReactNode;
}) {
  if (!data) return null;
  return (
    <section className="mt-20 grid gap-12 border-t-2 border-paper/30 pt-10 md:grid-cols-2">
      {data.isOwner ? (
        <OwnerControls login={login} initial={data.visibility} onRepress={onRepress} />
      ) : data.viewerLogin ? (
        <div>
          <h2 className="display text-[clamp(1.8rem,5vw,2.6rem)]">Your turn</h2>
          <p className="mt-3 max-w-[30rem]">You have a record waiting too, with your private sessions in the mix.</p>
          <Link
            href={`/@${data.viewerLogin}`}
            className="condensed mt-5 inline-block rounded-full bg-paper px-5 py-2 text-[1.15rem] text-ink"
          >
            Play my record
          </Link>
        </div>
      ) : (
        <div>
          <h2 className="display text-[clamp(1.8rem,5vw,2.6rem)]">Is this your record?</h2>
          <p className="mt-3 max-w-[30rem]">
            Sign in with GitHub to add your private contributions to the mix and choose who gets to listen. Read-only, and
            we never see your code.
          </p>
          <div className="mt-5">{signIn}</div>
        </div>
      )}
      {data.visibility === "wall" && <Like login={login} initial={data} />}
    </section>
  );
}

function OwnerControls({
  login,
  initial,
  onRepress,
}: {
  login: string;
  initial: Visibility | null;
  onRepress: () => Promise<void>;
}) {
  const [visibility, setVisibility] = useState<Visibility | null>(initial);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [repressing, setRepressing] = useState(false);

  const choose = async (next: Visibility) => {
    const prev = visibility;
    setVisibility(next);
    setSaving(true);
    setMessage(null);
    const res = await fetch(`/api/album/${login}/visibility`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ visibility: next }),
    }).catch(() => null);
    setSaving(false);
    if (!res?.ok) {
      setVisibility(prev);
      const body = await res?.json().catch(() => null);
      setMessage(body?.message ?? "Could not save that. Try again.");
      return;
    }
    setMessage(next === "hidden" ? "Saved. Only you can open this album now." : next === "link" ? "Saved. Anyone with the link hears the full pressing." : "Saved. You are on the wall.");
  };

  return (
    <>
      <fieldset disabled={saving}>
        <legend className="display text-[clamp(1.8rem,5vw,2.6rem)]">Who can listen</legend>
        {visibility === null && (
          <p className="mt-3 max-w-[30rem] opacity-90">
            Right now visitors hear a public-only pressing. Pick an option to decide what they get.
          </p>
        )}
        <div className="mt-5 space-y-4">
          {OPTIONS.map((o) => (
            <label key={o.value} className="flex cursor-pointer gap-3">
              <input
                type="radio"
                name="visibility"
                value={o.value}
                checked={visibility === o.value}
                onChange={() => void choose(o.value)}
                className="mt-1.5 size-5 shrink-0 accent-[var(--spot)]"
              />
              <span>
                <span className="condensed block text-[1.3rem] leading-tight">{o.label}</span>
                <span className="block text-base opacity-85">{o.detail}</span>
              </span>
            </label>
          ))}
        </div>
        <p role="status" className="mt-4 min-h-[1.5em] text-base">
          {message}
        </p>
      </fieldset>
      <div>
        <Embed login={login} />
        <h2 className="display mt-12 text-[clamp(1.8rem,5vw,2.6rem)]">Fresh pressing</h2>
        <p className="mt-3 max-w-[30rem]">
          Albums refresh every few hours on their own. Committed something legendary just now? Press it again.
        </p>
        <button
          type="button"
          disabled={repressing}
          onClick={async () => {
            setRepressing(true);
            await onRepress();
            setRepressing(false);
          }}
          className="condensed mt-5 cursor-pointer rounded-full bg-paper px-5 py-2 text-[1.15rem] text-ink disabled:opacity-60"
        >
          {repressing ? "Pressing" : "Press again"}
        </button>
      </div>
    </>
  );
}

function Embed({ login }: { login: string }) {
  const [copied, setCopied] = useState(false);
  const snippet = `[![My year on commitFM](${SITE_URL}/api/badge/${login})](${SITE_URL}/@${login})`;
  return (
    <>
      <h2 className="display text-[clamp(1.8rem,5vw,2.6rem)]">Put it on your profile</h2>
      <p className="mt-3 max-w-[30rem]">Paste this into your GitHub profile README. The badge links back to this album.</p>
      <Image src={`/api/badge/${login}`} alt="" width={460} height={120} unoptimized className="mt-4 h-auto max-w-full" />
      <pre className="mt-4 overflow-x-auto bg-black/25 p-3 font-code text-sm">{snippet}</pre>
      <button
        type="button"
        onClick={async () => {
          await navigator.clipboard.writeText(snippet).catch(() => window.prompt("Copy this snippet", snippet));
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
        className="link mt-3 cursor-pointer"
      >
        {copied ? "Snippet copied" : "Copy snippet"}
      </button>
    </>
  );
}

function Like({ login, initial }: { login: string; initial: { likes: number; liked: boolean; viewerLogin: string | null } }) {
  const [likes, setLikes] = useState(initial.likes);
  const [liked, setLiked] = useState(initial.liked);
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div>
      <h2 className="display text-[clamp(1.8rem,5vw,2.6rem)]">On the wall</h2>
      <p className="mt-3">
        {likes.toLocaleString("en-US")} {likes === 1 ? "like" : "likes"} so far.
      </p>
      <button
        type="button"
        aria-pressed={liked}
        onClick={async () => {
          const res = await fetch(`/api/album/${login}/like`, { method: "POST" }).catch(() => null);
          const body = await res?.json().catch(() => null);
          if (!res?.ok) {
            setMessage(body?.message ?? "Could not like that right now.");
            return;
          }
          setLiked(body.liked);
          setLikes(body.likes);
          setMessage(null);
        }}
        className="condensed mt-5 cursor-pointer rounded-full bg-spot px-5 py-2 text-[1.15rem] text-ink"
      >
        {liked ? "Liked" : "Like this record"}
      </button>
      <p role="status" className="mt-3 min-h-[1.5em] text-base">
        {message}
      </p>
    </div>
  );
}

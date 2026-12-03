"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import type { AlbumStats, Visibility } from "@/lib/types";
import { liner, formatTime } from "@/lib/liner";
import { INKS } from "@/lib/palette";
import { SITE_URL } from "@/lib/season";
import { Record } from "@/components/record";
import { usePlayer } from "./use-player";
import { Sequencer } from "./sequencer";
import { LinerNotes } from "./notes";
import { Ownership } from "./ownership";

type Payload = {
  stats: AlbumStats;
  visibility: Visibility | null;
  likes: number;
  plays: number;
  isOwner: boolean;
  viewerLogin: string | null;
  liked: boolean;
};

type Failure = { error: string; message: string };

const BLANK = new Array(53 * 7).fill(0);

async function requestAlbum(login: string, force: boolean): Promise<Payload | Failure> {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`/api/album/${login}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ timeZone, force }),
    }).catch(() => null);
    if (!res) return { error: "network", message: "Could not reach the pressing plant. Check your connection and try again." };
    const body = await res.json().catch(() => null);
    if (res.ok && body) return body as Payload;
    if (res.status === 409 && attempt < 5) {
      await new Promise((r) => setTimeout(r, 2500));
      continue;
    }
    return (body as Failure) ?? { error: "internal", message: "Something broke on our side. Try again." };
  }
}

export function AlbumView({ login, initial, signIn }: { login: string; initial: AlbumStats | null; signIn: ReactNode }) {
  const [data, setData] = useState<Payload | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const stats = data?.stats ?? initial;

  const settle = useCallback((result: Payload | Failure) => {
    if ("stats" in result) {
      setFailure(null);
      setData(result);
    } else {
      setFailure(result);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    requestAlbum(login, false).then((result) => {
      if (alive) settle(result);
    });
    return () => {
      alive = false;
    };
  }, [login, settle]);

  const repress = useCallback(async () => settle(await requestAlbum(login, true)), [login, settle]);

  if (failure && !stats) return <Failed login={login} failure={failure} signIn={signIn} />;
  if (!stats) return <Pressing login={login} />;
  return <Album login={login} stats={stats} data={data} onRepress={repress} signIn={signIn} />;
}

function useInks(stats: AlbumStats | null) {
  useEffect(() => {
    if (!stats) return;
    const { ink, spot } = INKS[liner(stats).genre.preset];
    const root = document.documentElement;
    root.style.setProperty("--ink", ink);
    root.style.setProperty("--spot", spot);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", ink);
    return () => {
      root.style.removeProperty("--ink");
      root.style.removeProperty("--spot");
    };
  }, [stats]);
}

function Pressing({ login }: { login: string }) {
  return (
    <main className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-8 md:grid-cols-[minmax(0,26rem)_1fr]">
      <Record
        calendar={BLANK}
        spot="#ff48b0"
        labelColor="#f1f3f5"
        rpm="1.8s"
        title="A blank record on the press"
        label={<span className="condensed text-[clamp(0.9rem,3vw,1.2rem)]">@{login}</span>}
      />
      <div role="status" aria-live="polite">
        <h1 className="display text-[clamp(2.4rem,7vw,4.5rem)]">Pressing @{login}</h1>
        <p className="mt-5 max-w-[32rem] text-[1.25rem]">
          Reading a year of commits, counting the late nights and tuning the drums. This takes a few seconds the first
          time.
        </p>
      </div>
    </main>
  );
}

function Failed({ login, failure, signIn }: { login: string; failure: Failure; signIn: ReactNode }) {
  const canSignIn = failure.error === "rate-limited" || failure.error === "throttled" || failure.error === "hidden";
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-8">
      <h1 className="display text-[clamp(2.2rem,7vw,4rem)]">
        {failure.error === "not-found" ? `No record for @${login}` : "The press jammed"}
      </h1>
      <p className="mt-5 text-[1.25rem]">{failure.message}</p>
      <div className="mt-8 flex flex-wrap items-center gap-6">
        <Link href="/" className="condensed rounded-full bg-paper px-5 py-2 text-[1.15rem] text-ink">
          Press a different username
        </Link>
        {canSignIn && signIn}
      </div>
    </main>
  );
}

function Album({
  login,
  stats,
  data,
  onRepress,
  signIn,
}: {
  login: string;
  stats: AlbumStats;
  data: Payload | null;
  onRepress: () => Promise<void>;
  signIn: ReactNode;
}) {
  const meta = useMemo(() => liner(stats), [stats]);
  const inks = INKS[meta.genre.preset];
  useInks(stats);

  const countPlay = useCallback(() => {
    void fetch(`/api/album/${login}/play`, { method: "POST" }).catch(() => null);
  }, [login]);
  const player = usePlayer(meta.score, countPlay);
  const playing = player.state === "playing";
  const activeBar = player.position.bar;
  const currentTrack = meta.tracks.findIndex((t) => activeBar >= t.startBar && activeBar < t.endBar);
  const artist = stats.name ? `${stats.name}` : `@${stats.login}`;

  const toggle = () => (playing ? player.pause() : void player.play());

  return (
    <main className="mx-auto max-w-6xl px-4 pb-20 sm:px-8">
      <section className="grid items-center gap-x-14 gap-y-10 pt-8 sm:pt-12 md:grid-cols-[minmax(0,28rem)_1fr]">
        <Record
          key={stats.generatedAt}
          calendar={stats.calendar}
          spot={inks.spot}
          labelColor="#f1f3f5"
          activeBar={activeBar >= 0 ? activeBar : null}
          spinning={playing}
          rpm="1.8s"
          reveal
          title={`${meta.title}: ${stats.totals.contributions} contributions pressed into 53 grooves, one per week`}
          label={
            <button
              type="button"
              onClick={toggle}
              className="flex h-full w-full cursor-pointer flex-col items-center justify-center rounded-full"
              aria-label={playing ? "Pause" : `Play ${meta.title}`}
            >
              <span className="condensed text-[clamp(0.75rem,2.4vw,1rem)] opacity-80">@{stats.login}</span>
              <span className="display mt-[0.15em] text-[clamp(1.6rem,6vw,2.6rem)]" aria-hidden>
                {player.state === "loading" ? "…" : playing ? "❚❚" : "▶"}
              </span>
              <span className="condensed text-[clamp(0.75rem,2.4vw,1rem)] opacity-80">
                {currentTrack >= 0 ? `${meta.tracks[currentTrack].side}${meta.tracks[currentTrack].number}` : stats.year}
              </span>
            </button>
          }
        />

        <div className="@container">
          <p className="condensed text-[1.45rem] text-spot">{meta.genre.label}</p>
          <h1
            className="display misprint mt-2"
            style={{ fontSize: `min(5.4rem, ${(100 / (Math.max(...meta.title.split(" ").map((w) => w.length)) * 1.02)).toFixed(2)}cqw)` }}
            data-text={meta.title}
          >
            {meta.title}
          </h1>
          <p className="mt-4 text-[1.35rem]">
            {artist}
            {stats.name && <span className="opacity-80"> (@{stats.login})</span>}
          </p>
          <p className="mt-1 text-base opacity-85">
            {meta.score.keyName}, {meta.score.bpm} BPM, {formatTime(meta.score.duration)}. Printed in {inks.inkName} and{" "}
            {inks.spotName}.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
            <button
              type="button"
              onClick={toggle}
              className="condensed min-w-[7.5rem] cursor-pointer rounded-full bg-paper px-6 py-2.5 text-[1.3rem] text-ink"
            >
              {player.state === "loading" ? "Loading" : playing ? "Pause" : player.state === "paused" ? "Resume" : "Play"}
            </button>
            <span className="tabular-nums" aria-live="off">
              {formatTime(player.seconds)} / {formatTime(meta.score.duration)}
            </span>
          </div>
          <ShareRow login={login} title={meta.title} score={meta.score} />
        </div>
      </section>

      <section className="mt-16">
        <Sequencer calendar={stats.calendar} activeBar={activeBar} activeStep={player.position.step} />
      </section>

      <section className="mt-16 grid gap-10 md:grid-cols-2" aria-label="Tracklist">
        {(["A", "B"] as const).map((side) => (
          <div key={side}>
            <h2 className="condensed text-[1.55rem] text-spot">Side {side}</h2>
            <ol className="mt-3">
              {meta.tracks
                .map((t, i) => ({ t, i }))
                .filter(({ t }) => t.side === side)
                .map(({ t, i }) => (
                  <li key={i} className="border-t border-paper/30">
                    <button
                      type="button"
                      onClick={() => void player.seek(t.start)}
                      className={`grid w-full cursor-pointer grid-cols-[2.2rem_1fr_auto] items-baseline gap-x-3 py-3 text-left ${
                        currentTrack === i ? "text-spot" : ""
                      }`}
                    >
                      <span className="condensed text-[1.2rem] opacity-80">
                        {t.side}
                        {t.number}
                      </span>
                      <span>
                        <span className="display text-[1.35rem]">{t.title}</span>
                        <span className="block text-base opacity-80">
                          {t.months}, {t.unreleased ? "not recorded yet" : `${t.contributions.toLocaleString("en-US")} contributions`}
                        </span>
                      </span>
                      <span className="tabular-nums">{formatTime(t.length)}</span>
                    </button>
                  </li>
                ))}
            </ol>
          </div>
        ))}
      </section>

      <section className="mt-20">
        <h2 className="display text-[clamp(2.2rem,6vw,3.6rem)]">Liner notes</h2>
        <div className="mt-8">
          <LinerNotes stats={stats} shift={meta.shift} />
        </div>
      </section>

      <section className="mt-20">
        <h2 className="display text-[clamp(2.2rem,6vw,3.6rem)]">Credits</h2>
        <dl className="mt-8 grid max-w-4xl gap-x-8 gap-y-3 sm:grid-cols-[minmax(0,13rem)_1fr]">
          {meta.credits.map((c) => (
            <div key={c.role} className="contents">
              <dt className="condensed text-[1.25rem] text-spot sm:text-right">{c.role}</dt>
              <dd className="mb-3 sm:mb-0">{c.credit}</dd>
            </div>
          ))}
        </dl>
      </section>

      <Ownership login={login} data={data} onRepress={onRepress} signIn={signIn} />
    </main>
  );
}

function ShareRow({ login, title, score }: { login: string; title: string; score: ReturnType<typeof liner>["score"] }) {
  const [copied, setCopied] = useState(false);
  const [rendering, setRendering] = useState(false);
  const url = `${SITE_URL}/@${login}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link", url);
    }
  };

  const download = async () => {
    setRendering(true);
    try {
      const { renderWav } = await import("@/lib/sound/engine");
      const blob = await renderWav(score);
      const href = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = href;
      a.download = `commitfm-${login}-${new Date().getFullYear()}.wav`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(href), 5000);
    } finally {
      setRendering(false);
    }
  };

  const text = `My year in code, pressed to vinyl: "${title}" on commitFM`;
  const post = `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;

  return (
    <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[1.05rem]">
      <button type="button" onClick={copy} className="link cursor-pointer">
        {copied ? "Link copied" : "Copy link"}
      </button>
      <button type="button" onClick={download} disabled={rendering} className="link cursor-pointer disabled:opacity-60">
        {rendering ? "Rendering, about a minute" : "Download WAV"}
      </button>
      <a className="link" href={post} target="_blank" rel="noreferrer">
        Post on X
      </a>
      <a
        className="link"
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
        target="_blank"
        rel="noreferrer"
      >
        Share on LinkedIn
      </a>
    </div>
  );
}

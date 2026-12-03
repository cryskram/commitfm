"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import type { AlbumStats, Visibility } from "@/lib/types";
import { liner, formatTime } from "@/lib/liner";
import { STRIPES } from "@/lib/palette";
import { SITE_URL } from "@/lib/season";
import { Cassette } from "@/components/deck/cassette";
import { Deck, Icons, Key } from "@/components/deck/deck";
import { VuMeter } from "@/components/deck/vu-meter";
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

async function requestAlbum(login: string, force: boolean): Promise<Payload | Failure> {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`/api/album/${login}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ timeZone, force }),
    }).catch(() => null);
    if (!res) return { error: "network", message: "Could not reach the tape duplicator. Check your connection and try again." };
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
  if (!stats) return <Loading login={login} />;
  return <Album login={login} stats={stats} data={data} onRepress={repress} signIn={signIn} />;
}

function Loading({ login }: { login: string }) {
  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-8">
      <h1 className="headline text-[clamp(2.2rem,6.5vw,4.4rem)]">Recording @{login}</h1>
      <p className="mt-4 max-w-[34rem] text-[1.2rem]">
        Reading a year of commits, counting the late nights and tuning the drums. The first copy takes a few seconds.
      </p>
      <div className="mt-8" role="status" aria-live="polite">
        <Deck
          cassette={
            <Cassette
              stripe="#e8457c"
              spinning
              progress={0.4}
              label={<span className="hand text-[clamp(2rem,7vw,3.6rem)] leading-none text-ink">@{login}</span>}
            />
          }
          meters={
            <>
              <VuMeter level={0.35} channel="L" />
              <VuMeter level={0.3} channel="R" />
            </>
          }
          display={<div className="led text-[1.05rem]">Recording…</div>}
          controls={
            <div className="flex gap-2">
              <Key label="Recording" tone="rec" pressed wide>
                {Icons.rec}
                <span className="deck-type text-[0.8rem]">Rec</span>
              </Key>
            </div>
          }
        />
      </div>
    </main>
  );
}

function Failed({ login, failure, signIn }: { login: string; failure: Failure; signIn: ReactNode }) {
  const canSignIn = failure.error === "rate-limited" || failure.error === "throttled" || failure.error === "hidden";
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-8">
      <p className="led text-[1.1rem]">Tape error</p>
      <h1 className="headline mt-3 text-[clamp(2.2rem,7vw,4rem)]">
        {failure.error === "not-found" ? `No tape for @${login}` : "The tape got chewed"}
      </h1>
      <p className="mt-5 text-[1.2rem]">{failure.message}</p>
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <Link href="/" className="key deck-type rounded-[6px] px-5 py-3 text-[0.8rem]">
          Try another username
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
  const { stripe, stripeName } = STRIPES[meta.genre.preset];

  const countPlay = useCallback(() => {
    void fetch(`/api/album/${login}/play`, { method: "POST" }).catch(() => null);
  }, [login]);
  const player = usePlayer(meta.score, countPlay);
  const playing = player.state === "playing";
  const activeBar = player.position.bar;
  const trackIndex = meta.tracks.findIndex((t) => activeBar >= t.startBar && activeBar < t.endBar);
  const track = trackIndex >= 0 ? meta.tracks[trackIndex] : null;
  const playable = meta.tracks.filter((t) => !t.unreleased);
  const progress = player.seconds / meta.score.duration;

  const jump = (direction: 1 | -1) => {
    const current = Math.max(0, trackIndex);
    const target = meta.tracks[Math.min(meta.tracks.length - 1, Math.max(0, current + direction))];
    void player.seek(target.start);
  };

  return (
    <main className="mx-auto max-w-5xl px-4 pb-20 sm:px-8" style={{ "--stripe": stripe } as React.CSSProperties}>
      <section className="pt-8 sm:pt-12">
        <p className="deck-type text-[0.8rem] text-stripe">{meta.genre.label}</p>
        <h1 className="headline mt-3 text-[clamp(2.4rem,7vw,4.8rem)] [overflow-wrap:anywhere]">{meta.title}</h1>
        <p className="mt-3 text-[1.3rem]">
          {stats.name ?? `@${stats.login}`}
          {stats.name && <span className="opacity-70"> @{stats.login}</span>}
        </p>
      </section>

      <section className="mt-8" aria-label="Player">
        <Deck
          model={`${meta.score.bpm} BPM`}
          cassette={
            <Cassette
              uid="album"
              stripe={stripe}
              spinning={playing}
              progress={progress}
              side={track?.side ?? "A"}
              title={`${meta.title} by @${stats.login}, on a cassette with a ${stripeName} label`}
              label={
                <span className="flex w-full items-baseline justify-between gap-3 text-ink">
                  <span className="hand truncate text-[clamp(1.7rem,6vw,3.2rem)] leading-none">{meta.title}</span>
                  <span className="hand shrink-0 text-[clamp(1.2rem,3.6vw,2rem)] leading-none opacity-80">@{stats.login}</span>
                </span>
              }
            />
          }
          meters={
            <>
              <VuMeter level={player.levels[0]} channel="L" />
              <VuMeter level={player.levels[1]} channel="R" />
            </>
          }
          display={
            <div className="led text-[1.02rem] leading-snug">
              <div className="flex justify-between gap-3">
                <span className="truncate">{track ? `${track.side}${track.number} ${track.title}` : player.state === "loading" ? "Loading…" : "Press play"}</span>
              </div>
              <div className="flex justify-between gap-3 opacity-80">
                <span className="tabular-nums">
                  {formatTime(player.seconds)}/{formatTime(meta.score.duration)}
                </span>
                <span>{meta.score.keyName}</span>
              </div>
            </div>
          }
          controls={
            <Transport
              playing={playing}
              loading={player.state === "loading"}
              onPlay={() => void player.play()}
              onPause={player.pause}
              onStop={player.stop}
              onPrev={() => jump(-1)}
              onNext={() => jump(1)}
              login={login}
              score={meta.score}
            />
          }
        />
        <ShareRow login={login} title={meta.title} />
      </section>

      <section className="mt-14">
        <h2 className="deck-type mb-4 text-[0.85rem] text-amber">The drum pattern</h2>
        <Sequencer calendar={stats.calendar} activeBar={activeBar} activeStep={player.position.step} />
      </section>

      <section className="mt-16 grid gap-6 md:grid-cols-2" aria-label="Tracklist">
        {(["A", "B"] as const).map((side) => (
          <div key={side} className="card rounded-[3px] py-[2rem] pr-4 pl-[3.6rem] leading-[2rem]">
            <h2 className="hand text-[2.4rem] leading-[2rem]">Side {side}</h2>
            <ol>
              {meta.tracks
                .map((t, i) => ({ t, i }))
                .filter(({ t }) => t.side === side)
                .map(({ t, i }) => (
                  <li key={i}>
                    <button
                      type="button"
                      onClick={() => void player.seek(t.start)}
                      disabled={t.unreleased}
                      className={`grid w-full cursor-pointer grid-cols-[1fr_auto] items-baseline gap-x-3 text-left disabled:cursor-default ${
                        trackIndex === i ? "text-[#c2185b]" : ""
                      }`}
                    >
                      <span className="hand truncate text-[1.9rem] leading-[2rem]">
                        {t.number}. {t.title}
                      </span>
                      <span className="tabular-nums text-[0.98rem]">{t.unreleased ? "soon" : formatTime(t.length)}</span>
                      <span className="col-span-2 text-[0.95rem] leading-[2rem] opacity-70">
                        {t.months}, {t.unreleased ? "not recorded yet" : `${t.contributions.toLocaleString("en-US")} contributions`}
                      </span>
                    </button>
                  </li>
                ))}
            </ol>
          </div>
        ))}
        {playable.length === 0 && <p className="md:col-span-2">This tape is blank so far. Commit something and record again.</p>}
      </section>

      <section className="mt-20">
        <h2 className="headline text-[clamp(2rem,5.5vw,3.2rem)]">Liner notes</h2>
        <div className="mt-8">
          <LinerNotes stats={stats} shift={meta.shift} />
        </div>
      </section>

      <section className="mt-20">
        <div className="card rounded-[3px] py-[2rem] pr-5 pl-[3.6rem] leading-[2rem] sm:pr-10">
          <h2 className="hand text-[2.4rem] leading-[2rem]">Credits</h2>
          <dl className="grid gap-x-6 sm:grid-cols-[minmax(0,12rem)_1fr]">
            {meta.credits.map((c) => (
              <div key={c.role} className="contents">
                <dt className="deck-type text-[0.72rem] leading-[2rem] opacity-70">{c.role}</dt>
                <dd className="mb-[2rem] text-[1rem] leading-[2rem] sm:mb-0">{c.credit}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <Ownership login={login} data={data} onRepress={onRepress} signIn={signIn} />
    </main>
  );
}

function Transport({
  playing,
  loading,
  onPlay,
  onPause,
  onStop,
  onPrev,
  onNext,
  login,
  score,
}: {
  playing: boolean;
  loading: boolean;
  onPlay: () => void;
  onPause: () => void;
  onStop: () => void;
  onPrev: () => void;
  onNext: () => void;
  login: string;
  score: ReturnType<typeof liner>["score"];
}) {
  const [rendering, setRendering] = useState(false);

  const record = async () => {
    setRendering(true);
    try {
      const { renderWav } = await import("@/lib/sound/engine");
      const blob = await renderWav(score);
      const href = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = href;
      a.download = `commitfm-${login}.wav`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(href), 5000);
    } finally {
      setRendering(false);
    }
  };

  return (
    <div>
      <div className="flex gap-2">
        <Key label="Previous track" onClick={onPrev}>
          {Icons.rewind}
        </Key>
        <Key label={playing ? "Pause" : "Play"} onClick={playing ? onPause : onPlay} pressed={playing} wide disabled={loading}>
          {playing ? Icons.pause : Icons.play}
          <span className="deck-type text-[0.8rem]">{loading ? "Loading" : playing ? "Pause" : "Play"}</span>
        </Key>
        <Key label="Stop" onClick={onStop}>
          {Icons.stop}
        </Key>
        <Key label="Next track" onClick={onNext}>
          {Icons.forward}
        </Key>
        <Key label="Record to a WAV file" tone="rec" onClick={() => void record()} pressed={rendering} disabled={rendering}>
          {Icons.rec}
          <span className="deck-type hidden text-[0.75rem] sm:inline">Rec</span>
        </Key>
      </div>
      <p role="status" className="deck-type mt-3 min-h-[1.2em] px-1 text-[0.68rem] opacity-75">
        {rendering ? "Recording to WAV. Takes about a minute, keep this tab open." : "Rec saves the song as a WAV file."}
      </p>
    </div>
  );
}

function ShareRow({ login, title }: { login: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const url = `${SITE_URL}/@${login}`;
  const text = `My year in code, on a mixtape: "${title}" on commitFM`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link", url);
    }
  };

  return (
    <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 px-1">
      <button type="button" onClick={copy} className="link cursor-pointer">
        {copied ? "Link copied" : "Copy link"}
      </button>
      <a className="link" href={`https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`} target="_blank" rel="noreferrer">
        Post on X
      </a>
      <a className="link" href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`} target="_blank" rel="noreferrer">
        Share on LinkedIn
      </a>
    </div>
  );
}

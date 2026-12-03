"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import type { AlbumStats, Visibility } from "@/lib/types";
import type { Track } from "@/lib/liner";
import { formatTime } from "@/lib/liner";
import { peakHour } from "@/lib/sound/score";
import { SITE_URL } from "@/lib/season";
import { C, K, N, S } from "./syntax";

const n = (v: number) => v.toLocaleString("en-US");
const bar = (ratio: number, width = 24) => {
  const full = Math.round(Math.max(0, Math.min(1, ratio)) * width);
  return "█".repeat(full) + "░".repeat(width - full);
};
const day = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const hh = (h: number) => `${String(h).padStart(2, "0")}:00`;

export function FileBody({ children }: { children: ReactNode }) {
  return <div className="max-w-[60rem] p-4 text-[0.88rem] leading-[1.75] sm:p-8">{children}</div>;
}

export function TracklistFile({
  title,
  tracks,
  current,
  onSeek,
}: {
  title: string;
  tracks: Track[];
  current: number;
  onSeek: (t: Track) => void;
}) {
  return (
    <FileBody>
      <p className="text-kw"># {title}</p>
      {(["A", "B"] as const).map((side) => (
        <div key={side} className="mt-5">
          <p className="text-type">## Side {side}</p>
          <ol className="mt-1">
            {tracks
              .map((t, i) => ({ t, i }))
              .filter(({ t }) => t.side === side)
              .map(({ t, i }) => (
                <li key={i}>
                  <button
                    type="button"
                    disabled={t.unreleased}
                    onClick={() => onSeek(t)}
                    className={`grid w-full cursor-pointer grid-cols-[3rem_1fr_auto] gap-x-3 rounded px-2 py-1 text-left hover:bg-panel-2 disabled:cursor-default disabled:hover:bg-transparent ${
                      current === i ? "bg-panel-2 text-accent" : ""
                    }`}
                  >
                    <span className="text-dim">
                      {current === i ? "▶ " : "- "}
                      {t.side}
                      {t.number}
                    </span>
                    <span>
                      <span className={current === i ? "text-accent" : "text-fg"}>{t.title}</span>
                      <span className="text-dim">
                        {"  "}
                        {t.months}, {t.unreleased ? "not recorded yet" : `${n(t.contributions)} contributions`}
                      </span>
                    </span>
                    <span className="text-num tabular-nums">{t.unreleased ? "--:--" : formatTime(t.length)}</span>
                  </button>
                </li>
              ))}
          </ol>
        </div>
      ))}
    </FileBody>
  );
}

export function LanguagesFile({ stats }: { stats: AlbumStats }) {
  return (
    <FileBody>
      <p>{"{"}</p>
      {stats.languages.length === 0 && (
        <p className="pl-6">
          <C>{"// no languages on record. a purely conceptual album."}</C>
        </p>
      )}
      {stats.languages.map((l, i) => (
        <p key={l.name} className="grid grid-cols-[minmax(0,12rem)_4rem_1fr] gap-x-3 pl-6">
          <span className="truncate">
            <S>&quot;{l.name}&quot;</S>:
          </span>
          <span className="text-right">
            <N>{(l.share * 100).toFixed(1)}</N>
            {i < stats.languages.length - 1 ? "," : ""}
          </span>
          <span className="truncate text-accent">{bar(l.share / (stats.languages[0]?.share || 1))}</span>
        </p>
      ))}
      <p>{"}"}</p>
      {stats.languages[0] && (
        <p className="mt-4">
          <C>{`// ${stats.languages[0].name} leads, so it picks the genre`}</C>
        </p>
      )}
    </FileBody>
  );
}

export function HoursFile({ stats, shift }: { stats: AlbumStats; shift: string }) {
  const peak = peakHour(stats.hours);
  const max = Math.max(1, ...stats.hours);
  if (peak === null) {
    return (
      <FileBody>
        <p className="text-dim">[warn] no timestamps found. either your repos are private or you commit in a soundproof room.</p>
      </FileBody>
    );
  }
  return (
    <FileBody>
      <p className="text-dim">
        [info] tz={stats.timeZone} peak={hh(peak)} shift=&quot;{shift}&quot;
      </p>
      <div className="mt-3">
        {stats.hours.map((v, h) => (
          <p key={h} className={`grid grid-cols-[3.5rem_1fr_3rem] gap-x-3 ${h === peak ? "text-accent" : ""}`}>
            <span className={h === peak ? "" : "text-dim"}>{hh(h)}</span>
            <span className="truncate">{bar(v / max, 32)}</span>
            <span className="text-right tabular-nums">{v}</span>
          </p>
        ))}
      </div>
    </FileBody>
  );
}

export function StatsFile({ stats }: { stats: AlbumStats }) {
  const rows: [string, ReactNode][] = [
    ["contributions", <N key="a">{n(stats.totals.contributions)}</N>],
    ["commits", <N key="b">{n(stats.totals.commits)}</N>],
    ["pullRequests", <N key="c">{n(stats.totals.pullRequests)}</N>],
    ["reviews", <N key="d">{n(stats.totals.reviews)}</N>],
    ["issues", <N key="e">{n(stats.totals.issues)}</N>],
    ["reposTouched", <N key="f">{n(stats.totals.repos)}</N>],
    ["activeDays", <N key="g">{n(stats.activeDays)}</N>],
    ["longestStreak", <N key="h">{n(stats.streak.longest)}</N>],
    ["loudestDay", stats.busiestDay ? <S key="i">&quot;{day(stats.busiestDay.date)}, {n(stats.busiestDay.count)} contributions&quot;</S> : <K key="i">null</K>],
    ["linesAdded", <N key="j">{n(stats.sample.additions)}</N>],
    ["linesDeleted", <N key="k">{n(stats.sample.deletions)}</N>],
  ];
  if (stats.totals.privateContributions > 0) rows.push(["privateContributions", <N key="l">{n(stats.totals.privateContributions)}</N>]);
  return (
    <FileBody>
      <p>
        <K>export const</K> stats = {"{"}
      </p>
      {rows.map(([k, v]) => (
        <p key={k} className="pl-6">
          {k}: {v},
        </p>
      ))}
      <p>{"}"}</p>
      <p className="mt-4">
        <C>
          {stats.sample.deletions > stats.sample.additions
            ? "// you deleted more than you wrote. the best code is no code."
            : stats.source === "public"
              ? "// public activity only. sign in to add private contributions."
              : "// mostly writing, rarely deleting. future you has reading to do."}
        </C>
      </p>
    </FileBody>
  );
}

export function LyricsFile({ stats }: { stats: AlbumStats }) {
  return (
    <FileBody>
      {stats.sample.commits === 0 ? (
        <p className="text-dim">No public commit messages to read. The lyrics are instrumental.</p>
      ) : (
        <>
          <p className="text-dim">
            $ git log --format=%s | tr &apos; &apos; &apos;\n&apos; | sort | uniq -c | sort -rn | head
          </p>
          {stats.sample.topWords.map(([w, c]) => (
            <p key={w} className="grid grid-cols-[4rem_1fr]">
              <span className="text-right text-num tabular-nums">{c}</span>
              <span className="pl-3 text-str">{w}</span>
            </p>
          ))}
          {stats.sample.shortest && (
            <>
              <p className="mt-5 text-dim">$ shortest commit message</p>
              <p className="text-fg">&quot;{stats.sample.shortest}&quot;</p>
            </>
          )}
          <p className="mt-5 text-dim">
            {n(stats.sample.commits)} messages sampled, {n(stats.sample.kinds.fix)} start with fix,{" "}
            {n(stats.sample.wip)} say wip
            {stats.sample.swears > 0 ? `, ${n(stats.sample.swears)} need a parental advisory` : ", zero swear words"}.
          </p>
        </>
      )}
    </FileBody>
  );
}

export function CreditsFile({ credits }: { credits: { role: string; credit: string }[] }) {
  return (
    <FileBody>
      {credits.map((c) => (
        <p key={c.role} className="grid gap-x-6 sm:grid-cols-[13rem_1fr]">
          <span className="text-type">{c.role}</span>
          <span className="mb-2 text-fg sm:mb-0">{c.credit}</span>
        </p>
      ))}
    </FileBody>
  );
}

function ShareRow({ label, done, children }: { label: string; done: boolean; children: ReactNode }) {
  return (
    <div className="mt-5">
      <p className="text-dim">
        <C>{`# ${label}`}</C>
      </p>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
      {done && <p className="text-str">✓ copied</p>}
    </div>
  );
}

export function ShareFile({ login, title }: { login: string; title: string }) {
  const [copied, setCopied] = useState<string | null>(null);
  const url = `${SITE_URL}/@${login}`;
  const badge = `[![My year on commitFM](${SITE_URL}/api/badge/${login})](${url})`;
  const text = `My year in code, pressed to vinyl: "${title}"`;
  const copy = async (key: string, value: string) => {
    await navigator.clipboard.writeText(value).catch(() => window.prompt("Copy this", value));
    setCopied(key);
    setTimeout(() => setCopied(null), 1800);
  };
  const btn = "cursor-pointer rounded border border-line bg-panel-2 px-3 py-1 text-fg hover:border-accent";
  return (
    <FileBody>
      <p className="text-kw">#!/usr/bin/env share</p>
      <ShareRow done={copied === "link"} label="the link">
        <code className="text-str">{url}</code>
        <button type="button" className={btn} onClick={() => void copy("link", url)}>
          copy
        </button>
      </ShareRow>
      <ShareRow done={copied === "social"} label="post it">
        <a className={btn} href={`https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`} target="_blank" rel="noreferrer">
          x.com ↗
        </a>
        <a className={btn} href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`} target="_blank" rel="noreferrer">
          linkedin ↗
        </a>
      </ShareRow>
      <ShareRow done={copied === "badge"} label="put it on your GitHub profile README">
        <Image src={`/api/badge/${login}`} alt="" width={460} height={120} unoptimized className="h-auto max-w-full" />
        <pre className="w-full overflow-x-auto rounded border border-line bg-bg p-3 text-[0.78rem] text-dim">{badge}</pre>
        <button type="button" className={btn} onClick={() => void copy("badge", badge)}>
          copy snippet
        </button>
      </ShareRow>
    </FileBody>
  );
}

const OPTIONS: { value: Visibility; key: string; detail: string }[] = [
  { value: "hidden", key: '"only-me"', detail: "nobody else can play it, not even the public-only version" },
  { value: "link", key: '"link"', detail: "anyone with the link hears the full record, private counts included" },
  { value: "wall", key: '"wall"', detail: "the link, plus a spot on the public wall where people can like it" },
];

export function SettingsFile({
  login,
  initial,
  onRepress,
}: {
  login: string;
  initial: Visibility | null;
  onRepress: () => Promise<void>;
}) {
  const [visibility, setVisibility] = useState<Visibility | null>(initial);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const choose = async (next: Visibility) => {
    const prev = visibility;
    setVisibility(next);
    setBusy(true);
    const res = await fetch(`/api/album/${login}/visibility`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ visibility: next }),
    }).catch(() => null);
    setBusy(false);
    if (!res?.ok) {
      setVisibility(prev);
      const body = await res?.json().catch(() => null);
      setMessage(`✗ ${body?.message ?? "could not save. try again."}`);
      return;
    }
    setMessage(`✓ saved: visibility = ${next === "hidden" ? "only-me" : next}`);
  };

  return (
    <FileBody>
      <p>{"{"}</p>
      <p className="pl-6">
        <C>{"// who can listen to this record"}</C>
      </p>
      <fieldset disabled={busy} className="pl-6">
        <legend className="sr-only">Who can listen</legend>
        {OPTIONS.map((o) => (
          <label key={o.value} className="flex cursor-pointer items-start gap-3 rounded px-2 py-1 hover:bg-panel-2">
            <input
              type="radio"
              name="visibility"
              checked={visibility === o.value}
              onChange={() => void choose(o.value)}
              className="mt-1.5 accent-[var(--color-kw)]"
            />
            <span>
              &quot;visibility&quot;: <S>{o.key}</S>
              <span className="block text-dim">{`// ${o.detail}`}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <p>{"}"}</p>
      {visibility === null && <p className="mt-3 text-num">[warn] not set yet. visitors hear a public-only copy.</p>}
      <p role="status" className="mt-3 min-h-[1.5em] text-str">
        {message}
      </p>
      <p className="mt-6 text-dim">$ commitfm press --fresh</p>
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setMessage("… pressing a fresh copy");
          await onRepress();
          setBusy(false);
          setMessage("✓ fresh copy pressed");
        }}
        className="mt-2 cursor-pointer rounded bg-kw px-3 py-1 font-bold text-bg disabled:opacity-60"
      >
        ↵ run
      </button>
    </FileBody>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import type { AlbumStats, Visibility } from "@/lib/types";
import type { Track } from "@/lib/liner";
import { formatTime } from "@/lib/liner";
import { peakHour } from "@/lib/sound/score";
import { SITE_URL } from "@/lib/season";
import { C, K, N, S } from "./syntax";
import { caption } from "@/lib/caption";
import { PressBar } from "./pressbar";
import { Icon } from "@/components/icon";

const n = (v: number) => v.toLocaleString("en-US");
const bar = (ratio: number, width = 24) => {
  const full = Math.round(Math.max(0, Math.min(1, ratio)) * width);
  return "█".repeat(full) + "░".repeat(width - full);
};
const day = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
const hh = (h: number) => `${String(h).padStart(2, "0")}:00`;

export function FileBody({ children }: { children: ReactNode }) {
  return (
    <div className="max-w-[60rem] p-4 text-[0.88rem] leading-[1.75] sm:p-8">
      {children}
    </div>
  );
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
                      {current === i ? <Icon name="play" className="mr-1 align-[-0.05em]" /> : "- "}
                      {t.side}
                      {t.number}
                    </span>
                    <span>
                      <span
                        className={current === i ? "text-accent" : "text-fg"}
                      >
                        {t.title}
                      </span>
                                            <span className="block text-dim">{t.note}</span>
                    </span>
                    <span className="text-num tabular-nums">
                      {t.unreleased ? "--:--" : formatTime(t.length)}
                    </span>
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
        <p
          key={l.name}
          className="grid grid-cols-[minmax(0,12rem)_4rem_1fr] gap-x-3 pl-6"
        >
          <span className="truncate">
            <S>&quot;{l.name}&quot;</S>:
          </span>
          <span className="text-right">
            <N>{(l.share * 100).toFixed(1)}</N>
            {i < stats.languages.length - 1 ? "," : ""}
          </span>
          <span className="overflow-hidden text-clip whitespace-nowrap text-accent">
            {bar(l.share / (stats.languages[0]?.share || 1))}
          </span>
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

export function HoursFile({
  stats,
  shift,
}: {
  stats: AlbumStats;
  shift: string;
}) {
  const peak = peakHour(stats.hours);
  const max = Math.max(1, ...stats.hours);
  if (peak === null) {
    return (
      <FileBody>
        <p className="text-dim">
          [warn] no timestamps found. either your repos are private or you
          commit in a soundproof room.
        </p>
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
          <p
            key={h}
            className={`grid grid-cols-[3.5rem_1fr_3rem] gap-x-3 ${h === peak ? "text-accent" : ""}`}
          >
            <span className={h === peak ? "" : "text-dim"}>{hh(h)}</span>
            <span className="overflow-hidden text-clip whitespace-nowrap">{bar(v / max, 32)}</span>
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
    [
      "loudestDay",
      stats.busiestDay ? (
        <S key="i">
          &quot;{day(stats.busiestDay.date)}, {n(stats.busiestDay.count)}{" "}
          contributions&quot;
        </S>
      ) : (
        <K key="i">null</K>
      ),
    ],
    ["linesAdded", <N key="j">{n(stats.sample.additions)}</N>],
    ["linesDeleted", <N key="k">{n(stats.sample.deletions)}</N>],
  ];
  if (stats.totals.privateContributions > 0)
    rows.push([
      "privateContributions",
      <N key="l">{n(stats.totals.privateContributions)}</N>,
    ]);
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
        <p className="text-dim">
          No public commit messages to read. The lyrics are instrumental.
        </p>
      ) : (
        <>
          <p className="text-dim">
            $ git log --format=%s | tr &apos; &apos; &apos;\n&apos; | sort |
            uniq -c | sort -rn | head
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
            {n(stats.sample.commits)} messages sampled,{" "}
            {n(stats.sample.kinds.fix)} start with fix, {n(stats.sample.wip)}{" "}
            say wip
            {stats.sample.swears > 0
              ? `, ${n(stats.sample.swears)} need a parental advisory`
              : ", zero swear words"}
            .
          </p>
        </>
      )}
    </FileBody>
  );
}

export function CreditsFile({
  credits,
}: {
  credits: { role: string; credit: string }[];
}) {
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

function ShareRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="mt-6">
      <p className="text-dim">
        <C>{`# ${label}`}</C>
      </p>
      <div className="mt-1 flex flex-wrap items-center gap-3">{children}</div>
    </div>
  );
}

async function fetchCard(login: string, format: "story" | "wide") {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const res = await fetch(
    `/api/card/${login}?format=${format}&tz=${encodeURIComponent(tz)}`,
  );
  if (!res.ok) throw new Error("card failed");
  return res.blob();
}

function save(blob: Blob, name: string) {
  const href = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = href;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(href), 5000);
}

export function ShareFile({
  login,
  stats,
}: {
  login: string;
  stats: AlbumStats;
}) {
  const [status, setStatus] = useState<string | null>(null);
  const [format, setFormat] = useState<"story" | "wide">("story");
  const [cards, setCards] = useState<Partial<Record<"story" | "wide", { blob: Blob; url: string }>>>({});
  const pending = useRef<Partial<Record<"story" | "wide", Promise<Blob>>>>({});
  const urls = useRef<string[]>([]);
  const [busy, setBusy] = useState(false);
  const mounted = useRef(false);
  const [text, setText] = useState(() => caption(stats));
  const url = `${SITE_URL}/@${login}`;
  const badge = `[![My year on commitFM](${SITE_URL}/api/badge/${login})](${url})`;
  const fileName = (f: string) => `commitfm-${login}-${stats.year}-${f}.png`;
  const btn =
    "cursor-pointer rounded border border-line bg-panel-2 px-3 py-1.5 text-fg hover:border-accent disabled:opacity-60";
  const main =
    "cursor-pointer rounded border border-accent bg-accent px-3 py-1.5 font-bold text-bg disabled:opacity-60";

  const getCard = useCallback(
    (f: "story" | "wide") => {
      pending.current[f] ??= fetchCard(login, f)
        .then((blob) => {
          if (!mounted.current) return blob;
          const url = URL.createObjectURL(blob);
          urls.current.push(url);
          setCards((c) => ({ ...c, [f]: { blob, url } }));
          return blob;
        })
        .catch((err) => {
          delete pending.current[f];
          throw err;
        });
      return pending.current[f];
    },
    [login],
  );

  useEffect(() => {
    getCard(format).catch(() => setStatus("✗ could not render the card. try again."));
  }, [format, getCard]);

  useEffect(() => {
    const list = urls.current;
    mounted.current = true;
    return () => {
      mounted.current = false;
      list.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const copy = async (value: string, what: string) => {
    await Promise.resolve()
      .then(() => navigator.clipboard.writeText(value))
      .catch(() => window.prompt("Copy this", value));
    setStatus(`✓ ${what} copied`);
  };

  const share = async () => {
    setBusy(true);
    setStatus(null);
    try {
      const blob = cards[format]?.blob ?? (await getCard(format));
      const file = new File([blob], fileName(format), { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          text,
          title: "My year on commitFM",
        });
        setStatus("✓ shared");
      } else {
        save(blob, file.name);
        await Promise.resolve()
          .then(() => navigator.clipboard.writeText(text))
          .catch(() => null);
        setStatus(
          "✓ card downloaded and caption copied. attach the image to your post.",
        );
      }
    } catch (err) {
      setStatus(
        (err as Error).name === "AbortError"
          ? null
          : "✗ could not render the card. try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  const download = async () => {
    setBusy(true);
    setStatus(null);
    try {
      save(cards[format]?.blob ?? (await getCard(format)), fileName(format));
      setStatus(`✓ saved ${fileName(format)}`);
    } catch {
      setStatus("✗ could not render the card. try again.");
    } finally {
      setBusy(false);
    }
  };

  const linkedin = async () => {
    setBusy(true);
    window.open(
      `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener",
    );
    try {
      save(cards.story?.blob ?? (await getCard("story")), fileName("story"));
      setStatus(
        "✓ LinkedIn opened with your caption. the card downloaded too: drag it into the post.",
      );
    } catch {
      setStatus("✓ LinkedIn opened with your caption.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="p-4 text-[0.88rem] leading-[1.75] sm:p-8">
      <p className="text-kw">#!/usr/bin/env share</p>
      <div className="mt-4 grid gap-8 xl:grid-cols-[22rem_minmax(0,1fr)] 2xl:grid-cols-[24rem_minmax(0,1fr)_minmax(0,1fr)] 2xl:gap-12">
        <div className="mx-auto w-full max-w-[20rem] xl:max-w-none">
          <div className="flex gap-2 text-[0.8rem]">
            {(["story", "wide"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFormat(f)}
                className={`cursor-pointer rounded border px-2.5 py-1 ${format === f ? "border-accent text-accent" : "border-line text-dim"}`}
              >
                --{f} {f === "story" ? "1080×1920" : "1200×630"}
              </button>
            ))}
          </div>
          <div
            className="relative mt-3"
            style={{
              aspectRatio: format === "story" ? "1080 / 1920" : "1200 / 630",
            }}
          >
            {!cards[format] && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-lg border border-line bg-panel px-8">
                <span className="text-[2.2rem]" aria-hidden>
                  ◉
                </span>
                <PressBar label={`cutting your ${format} artwork…`} />
              </div>
            )}
            {cards[format] && (
              <Image
                key={format}
                src={cards[format]!.url}
                alt={`Your commitFM ${format} card`}
                width={format === "story" ? 1080 : 1200}
                height={format === "story" ? 1920 : 630}
                unoptimized
                className="h-auto w-full rounded-lg border border-line"
              />
            )}
          </div>
        </div>
        <div className="min-w-0">
          <ShareRow label="share the card (phones open your apps directly)">
            <button
              type="button"
              className={main}
              disabled={busy}
              onClick={() => void share()}
            >
              <Icon name="share" className="mr-1.5 align-[-0.1em]" />share card
            </button>
            <button
              type="button"
              className={btn}
              onClick={() => void download()}
            >
              ↓ download png
            </button>
          </ShareRow>
          <ShareRow label="post it">
            <button
              type="button"
              className={btn}
              onClick={() => void linkedin()}
            >
              linkedin ↗
            </button>
            <a
              className={btn}
              href={`https://x.com/intent/post?text=${encodeURIComponent(caption(stats, "short"))}&url=${encodeURIComponent(url)}`}
              target="_blank"
              rel="noreferrer"
            >
              x.com ↗
            </a>
            <button
              type="button"
              className={btn}
              onClick={() => void copy(url, "link")}
            >
              copy link
            </button>
          </ShareRow>
          <ShareRow label="caption (edit it, it's yours)">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={9}
              className="w-full rounded border border-line bg-bg p-3 text-[0.82rem] text-fg"
              aria-label="Caption for your post"
            />
            <button
              type="button"
              className={btn}
              onClick={() => void copy(text, "caption")}
            >
              copy caption
            </button>
          </ShareRow>
          <div role="status" className="mt-4 min-h-[2.5em] text-str">
            {busy ? <PressBar label="rendering the artwork…" /> : status}
          </div>
        </div>
        <div className="min-w-0 xl:col-start-2 2xl:col-start-auto">
          <ShareRow label="add a header to your GitHub profile README">
            <Image
              src={`/api/badge/${login}`}
              alt=""
              width={840}
              height={230}
              unoptimized
              className="h-auto w-full max-w-[42rem]"
            />
            <pre className="w-full overflow-x-auto rounded border border-line bg-bg p-3 text-[0.78rem] text-dim">
              {badge}
            </pre>
            <button
              type="button"
              className={btn}
              onClick={() => void copy(badge, "snippet")}
            >
              copy snippet
            </button>
          </ShareRow>
          <p className="mt-6 text-[0.8rem] text-dim">
            <C>
              {
                "// link previews on LinkedIn and X appear once the site is live; they cannot read localhost."
              }
            </C>
          </p>
        </div>
      </div>
    </div>
  );
}

const OPTIONS: { value: Visibility; key: string; detail: string }[] = [
  {
    value: "hidden",
    key: '"only-me"',
    detail: "nobody else can play it, not even the public-only version",
  },
  {
    value: "link",
    key: '"link"',
    detail:
      "anyone with the link hears the full record, private counts included",
  },
  {
    value: "wall",
    key: '"wall"',
    detail: "the link, plus a spot on the public wall where people can like it",
  },
];

export function SettingsFile({
  login,
  initial,
  onRepress,
  onVisibility,
}: {
  login: string;
  initial: Visibility | null;
  onRepress: () => Promise<string | null>;
  onVisibility: (visibility: Visibility) => void;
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
    onVisibility(next);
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
          <label
            key={o.value}
            className="flex cursor-pointer items-start gap-3 rounded px-2 py-1 hover:bg-panel-2"
          >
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
      {visibility === null && (
        <p className="mt-3 text-num">
          [warn] not set yet. visitors hear a public-only copy.
        </p>
      )}
      <p role="status" className="mt-3 min-h-[1.5em] text-str">
        {message}
      </p>
      <p className="mt-6 text-dim">$ commitfm spin --fresh</p>
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setMessage("… cutting a fresh copy");
          const failed = await onRepress();
          setBusy(false);
          setMessage(failed ? `✗ ${failed}` : "✓ fresh copy cut");
        }}
        className="mt-2 cursor-pointer rounded bg-kw px-3 py-1 font-bold text-bg disabled:opacity-60"
      >
        ↵ run
      </button>
    </FileBody>
  );
}

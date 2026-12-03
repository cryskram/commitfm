"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { AlbumStats, Visibility } from "@/lib/types";
import { formatTime, liner, type Track } from "@/lib/liner";
import { ACCENTS } from "@/lib/palette";
import { LOGIN_PATTERN, SEASON } from "@/lib/season";
import { barLine } from "@/lib/mixlog";
import { AsciiVinyl } from "@/components/ide/ascii-vinyl";
import { StatusBar, Tab, TitleBar } from "@/components/ide/chrome";
import { CommandPalette, usePaletteShortcut, type Command } from "@/components/ide/palette";
import {
  CreditsFile,
  HoursFile,
  LanguagesFile,
  LyricsFile,
  SettingsFile,
  ShareFile,
  StatsFile,
  TracklistFile,
} from "@/components/ide/files";
import { usePlayer } from "./use-player";
import { Sequencer } from "./sequencer";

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
type Line = { tone: "in" | "ok" | "hot" | "dim" | "err" | "info"; text: string };

const BLANK = new Array(53 * 7).fill(0);

async function requestAlbum(login: string, force: boolean): Promise<Payload | Failure> {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`/api/album/${login}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ timeZone, force }),
    }).catch(() => null);
    if (!res) return { error: "network", message: "could not reach the pressing plant. check your connection and try again." };
    const body = await res.json().catch(() => null);
    if (res.ok && body) return body as Payload;
    if (res.status === 409 && attempt < 5) {
      await new Promise((r) => setTimeout(r, 2500));
      continue;
    }
    return (body as Failure) ?? { error: "internal", message: "something broke on our side. try again." };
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

  if (!stats) return <Pending login={login} failure={failure} signIn={signIn} />;
  return <Workbench login={login} stats={stats} data={data} onRepress={repress} signIn={signIn} />;
}

function Terminal({
  lines,
  onPress,
  footer,
}: {
  lines: Line[];
  onPress?: (login: string) => void;
  footer?: ReactNode;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState("");
  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [lines]);
  const tone: Record<Line["tone"], string> = {
    in: "text-fg",
    ok: "text-str",
    hot: "text-accent",
    dim: "text-dim",
    err: "text-err",
    info: "text-dim",
  };
  return (
    <section aria-label="Terminal" className="border-t border-line bg-panel">
      <div className="flex h-8 items-center gap-4 border-b border-line px-4 text-[0.72rem] text-dim">
        <span className="border-b border-kw pb-0.5 text-fg">terminal</span>
        <span>mix.log</span>
        <span className="ml-auto hidden sm:inline">space play · j/k track · ⌘K</span>
      </div>
      <div ref={scroller} className="h-40 overflow-y-auto px-4 py-2 text-[0.8rem] leading-[1.65]" aria-live="off">
        {lines.map((l, i) => (
          <p key={i} className={`whitespace-pre-wrap ${tone[l.tone]}`}>
            {l.tone === "in" ? <span className="text-kw">$ </span> : l.tone === "err" ? "✗ " : l.tone === "ok" ? "✓ " : l.tone === "hot" ? "▲ " : "  "}
            {l.text}
          </p>
        ))}
        {onPress && (
          <form
            className="flex items-baseline"
            onSubmit={(e) => {
              e.preventDefault();
              onPress(value);
            }}
          >
            <label htmlFor="term" className="shrink-0">
              <span className="text-kw">$ </span>commitfm press <span className="text-str">@</span>
            </label>
            <input
              id="term"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="another username"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              className="field min-w-0 flex-1 text-str placeholder:italic"
              aria-label="Press another GitHub username"
            />
          </form>
        )}
      </div>
      {footer}
    </section>
  );
}

function Pending({ login, failure, signIn }: { login: string; failure: Failure | null; signIn: ReactNode }) {
  const router = useRouter();
  const lines: Line[] = [
    { tone: "in", text: `commitfm press @${login}` },
    { tone: "info", text: `resolving github.com/${login}` },
    ...(failure
      ? [
          { tone: "err" as const, text: failure.message },
          { tone: "info" as const, text: "try another username below, or sign in to use your own GitHub quota" },
        ]
      : [
          { tone: "info" as const, text: `reading ${SEASON}: contributions, languages, commit times…` },
          { tone: "info" as const, text: "cutting 53 grooves, one per week" },
        ]),
  ];
  return (
    <div className="flex min-h-dvh flex-col">
      <TitleBar path={`~/records/@${login}/${SEASON}.mix`} right={<span id="signin-slot">{signIn}</span>} />
      <main className="flex flex-1 flex-col">
        <div className="scanline relative min-h-[22rem] flex-1 bg-bg">
          <div className="absolute inset-0 px-4 py-6">
            <AsciiVinyl
              calendar={BLANK}
              accent={failure ? "#ff7a7a" : "#ff5fa2"}
              vocabulary="loading pressing cutting grooves "
              label={`@${login}`}
              sublabel={failure ? "error" : "pressing…"}
              playing={!failure}
              ariaLabel="A blank record while the album is being made"
            />
          </div>
        </div>
        <Terminal
          lines={lines}
          onPress={(raw) => {
            const next = raw.trim().replace(/^@/, "");
            if (LOGIN_PATTERN.test(next)) router.push(`/@${next.toLowerCase()}`);
          }}
        />
      </main>
      <StatusBar left={<span>{failure ? "✗ error" : "◌ pressing"}</span>} right={<span>@{login}</span>} />
    </div>
  );
}

type FileId = "vinyl" | "tracklist" | "languages" | "hours" | "stats" | "lyrics" | "credits" | "share" | "settings";

const FILES: { id: FileId; name: string }[] = [
  { id: "vinyl", name: "vinyl.ascii" },
  { id: "tracklist", name: "tracklist.md" },
  { id: "languages", name: "languages.json" },
  { id: "hours", name: "hours.log" },
  { id: "stats", name: "stats.ts" },
  { id: "lyrics", name: "lyrics.txt" },
  { id: "credits", name: "credits.txt" },
  { id: "share", name: "share.sh" },
  { id: "settings", name: "settings.json" },
];

const EXT: Record<string, string> = {
  TypeScript: "ts",
  JavaScript: "js",
  Python: "py",
  Rust: "rs",
  Go: "go",
  Nix: "nix",
  C: "c",
  "C++": "cpp",
  Java: "java",
  Ruby: "rb",
  Shell: "sh",
  Kotlin: "kt",
  Swift: "swift",
  Vue: "vue",
  Svelte: "svelte",
  Haskell: "hs",
  Elixir: "ex",
  Lua: "lua",
  Zig: "zig",
  PHP: "php",
  "C#": "cs",
  Dart: "dart",
  HTML: "html",
  CSS: "css",
};

function Workbench({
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
  const router = useRouter();
  const meta = useMemo(() => liner(stats), [stats]);
  const { accent, accentName } = ACCENTS[meta.genre.preset];
  const isOwner = Boolean(data?.isOwner);
  const files = useMemo(() => FILES.filter((f) => f.id !== "settings" || isOwner), [isOwner]);
  const [open, setOpen] = useState<FileId[]>(["vinyl", "tracklist", "languages"]);
  const [tab, setTab] = useState<FileId>("vinyl");
  const [palette, setPalette] = useState(false);
  const [rendering, setRendering] = useState(false);
  usePaletteShortcut(setPalette);

  const [lines, setLines] = useState<Line[]>(() => [
    { tone: "in", text: `commitfm press @${login}` },
    {
      tone: "ok",
      text: `${stats.totals.contributions.toLocaleString("en-US")} contributions in ${SEASON}${stats.source === "owner" ? " (private included)" : " (public only)"}`,
    },
    { tone: "ok", text: `genre: ${meta.genre.label}` },
    { tone: "ok", text: `key: ${meta.score.keyName} at ${meta.score.bpm} BPM, ${formatTime(meta.score.duration)} long` },
    { tone: "ok", text: `melody spelled from ${meta.score.motifLetters.join(" ") || "silence"}` },
    { tone: "info", text: "press space to play. drag the record to scratch." },
  ]);
  const log = useCallback((l: Line) => setLines((prev) => [...prev.slice(-80), l]), []);

  const countPlay = useCallback(() => {
    void fetch(`/api/album/${login}/play`, { method: "POST" }).catch(() => null);
  }, [login]);
  const player = usePlayer(meta.score, countPlay);
  const playing = player.state === "playing";
  const activeBar = player.position.bar;
  const trackIndex = meta.tracks.findIndex((t) => activeBar >= t.startBar && activeBar < t.endBar);
  const track = trackIndex >= 0 ? meta.tracks[trackIndex] : null;
  const level = (player.levels[0] + player.levels[1]) / 2;

  const lastBar = useRef(-1);
  const lastTrack = useRef(-1);
  useEffect(() => {
    if (activeBar < 0 || activeBar === lastBar.current) return;
    lastBar.current = activeBar;
    const out: Line[] = [];
    if (trackIndex >= 0 && trackIndex !== lastTrack.current) {
      lastTrack.current = trackIndex;
      const t = meta.tracks[trackIndex];
      out.push({ tone: "in", text: `play ${t.side}${t.number} "${t.title}" (${t.months})` });
    }
    const line = barLine(stats, meta.score, activeBar);
    out.push({ tone: line.tone, text: line.text });
    queueMicrotask(() => out.forEach(log));
  }, [activeBar, trackIndex, meta, stats, log]);

  const openFile = useCallback((id: FileId) => {
    setOpen((o) => (o.includes(id) ? o : [...o, id]));
    setTab(id);
  }, []);

  const toggle = useCallback(() => {
    if (playing) {
      player.pause();
      log({ tone: "info", text: "paused" });
    } else {
      void player.play();
    }
  }, [playing, player, log]);

  const jump = useCallback(
    (dir: 1 | -1) => {
      const current = Math.max(0, trackIndex);
      const target = meta.tracks[Math.min(meta.tracks.length - 1, Math.max(0, current + dir))];
      if (!target.unreleased) void player.seek(target.start);
    },
    [trackIndex, meta.tracks, player],
  );

  const seekTrack = useCallback((t: Track) => void player.seek(t.start), [player]);

  const record = useCallback(async () => {
    if (rendering) return;
    setRendering(true);
    log({ tone: "in", text: "commitfm export --wav" });
    log({ tone: "info", text: "rendering offline, about a minute. keep this tab open." });
    try {
      const { renderWav } = await import("@/lib/sound/engine");
      const blob = await renderWav(meta.score);
      const href = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = href;
      a.download = `commitfm-${login}.wav`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(href), 5000);
      log({ tone: "ok", text: `saved commitfm-${login}.wav (${(blob.size / 1e6).toFixed(1)} MB)` });
    } catch {
      log({ tone: "err", text: "export failed. try again in another tab." });
    } finally {
      setRendering(false);
    }
  }, [rendering, log, meta.score, login]);

  const pressOther = useCallback(
    (raw: string) => {
      const next = raw.trim().replace(/^@/, "");
      log({ tone: "in", text: `commitfm press @${next}` });
      if (!LOGIN_PATTERN.test(next)) {
        log({ tone: "err", text: `"${next}" is not a valid GitHub username` });
        return;
      }
      router.push(`/@${next.toLowerCase()}`);
    },
    [log, router],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(el.tagName) || e.metaKey || e.ctrlKey || palette) return;
      if (e.key === " ") {
        e.preventDefault();
        toggle();
      } else if (e.key === "j") jump(1);
      else if (e.key === "k") jump(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle, jump, palette]);

  const commands: Command[] = useMemo(
    () => [
      { id: "play", title: playing ? "pause" : "play", hint: "space", run: toggle },
      { id: "next", title: "next track", hint: "j", run: () => jump(1) },
      { id: "prev", title: "previous track", hint: "k", run: () => jump(-1) },
      ...files.map((f) => ({ id: `open-${f.id}`, title: `open ${f.name}`, run: () => openFile(f.id) })),
      { id: "wav", title: "export song as wav", hint: "about a minute", run: () => void record() },
      { id: "press", title: "press <username>", hint: "another record", takesArg: true, run: (arg: string) => pressOther(arg) },
      { id: "wall", title: "open the wall", run: () => router.push("/wall") },
      { id: "home", title: "go home", run: () => router.push("/") },
    ],
    [playing, toggle, jump, files, openFile, record, pressOther, router],
  );

  const vocabulary = useMemo(
    () =>
      [
        ...stats.sample.topWords.map(([w]) => w),
        ...stats.repos.filter((r) => !r.isPrivate).map((r) => r.name),
        ...stats.languages.map((l) => l.name.toLowerCase()),
        stats.login,
        "feat fix merge",
      ].join(" ") + " ",
    [stats],
  );

  const body: Record<FileId, ReactNode> = {
    vinyl: (
      <div className="flex h-full flex-col px-4 pt-5 sm:px-8 sm:pt-7">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
          <div className="min-w-0">
            <p className="text-[0.8rem] text-accent">{`// ${meta.genre.label}`}</p>
            <h1 className="wide mt-2 text-[clamp(1.7rem,4.6vw,3.2rem)] [overflow-wrap:anywhere] text-fg">{meta.title}</h1>
            <p className="mt-2 text-dim">
              <span className="text-fg">{stats.name ?? `@${stats.login}`}</span>
              {stats.name && ` @${stats.login}`}
              <span className="text-num">{`  ${meta.score.bpm}bpm`}</span>
              <span className="text-type">{`  ${meta.score.keyName}`}</span>
              <span>{`  ${formatTime(meta.score.duration)}`}</span>
            </p>
          </div>
          {data?.visibility === "wall" && <Like login={login} likes={data.likes} liked={data.liked} />}
        </div>

        <div className="relative mt-2 aspect-[16/10] sm:aspect-auto sm:min-h-[22rem] sm:flex-1">
          <div className="absolute inset-0">
            <AsciiVinyl
              calendar={stats.calendar}
              accent={accent}
              vocabulary={vocabulary}
              label={`@${stats.login}`}
              sublabel={track ? `${track.side}${track.number} ${track.title}` : `${meta.score.bpm}bpm`}
              playing={playing}
              activeBar={activeBar}
              level={level}
              onScrub={(delta) => {
                if (playing) void player.seek(Math.max(0, player.seconds + delta));
              }}
              ariaLabel={`${meta.title} by @${stats.login}: ${stats.totals.contributions} contributions drawn as a spinning record, one ring per week`}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-line py-3">
          {[
            { label: "Previous track", icon: "⏮", run: () => jump(-1) },
            { label: playing ? "Pause" : "Play", icon: playing ? "❚❚ pause" : "▶ play", run: toggle, main: true },
            { label: "Stop", icon: "■", run: player.stop },
            { label: "Next track", icon: "⏭", run: () => jump(1) },
          ].map((b) => (
            <button
              key={b.label}
              type="button"
              aria-label={b.label}
              title={b.label}
              onClick={b.run}
              className={`h-9 cursor-pointer rounded border px-3 text-[0.82rem] ${
                b.main ? "min-w-[6.5rem] border-accent bg-accent font-bold text-bg" : "border-line bg-panel-2 text-fg hover:border-accent"
              }`}
            >
              {player.state === "loading" && b.main ? "… loading" : b.icon}
            </button>
          ))}
          <button
            type="button"
            onClick={() => void record()}
            disabled={rendering}
            className="h-9 cursor-pointer rounded border border-line bg-panel-2 px-3 text-[0.82rem] text-err hover:border-err disabled:opacity-60"
          >
            {rendering ? "● rendering" : "● export wav"}
          </button>
          <span className="ml-auto text-num tabular-nums">
            {formatTime(player.seconds)} / {formatTime(meta.score.duration)}
          </span>
        </div>
        <div className="pb-5">
          <Sequencer calendar={stats.calendar} activeBar={activeBar} />
        </div>
      </div>
    ),
    tracklist: <TracklistFile title={meta.title} tracks={meta.tracks} current={trackIndex} onSeek={seekTrack} />,
    languages: <LanguagesFile stats={stats} />,
    hours: <HoursFile stats={stats} shift={meta.shift} />,
    stats: <StatsFile stats={stats} />,
    lyrics: <LyricsFile stats={stats} />,
    credits: <CreditsFile credits={meta.credits} />,
    share: <ShareFile login={login} title={meta.title} />,
    settings: <SettingsFile login={login} initial={data?.visibility ?? null} onRepress={onRepress} />,
  };

  const nowPlaying = [
    ["track", track ? `"${track.side}${track.number} ${track.title}"` : "null"],
    ["state", `"${player.state}"`],
    ["bar", activeBar >= 0 ? String(activeBar + 1) : "0"],
    ["step", player.position.step >= 0 ? String(player.position.step + 1) : "0"],
    ["bpm", String(meta.score.bpm)],
    ["key", `"${meta.score.keyName}"`],
    ["swing", meta.score.swing.toFixed(2)],
    ["glitch", meta.score.glitch.toFixed(2)],
    ["ink", `"${accentName}"`],
  ];

  return (
    <div className="flex min-h-dvh flex-col" style={{ "--accent": accent } as CSSProperties}>
      <TitleBar
        path={`~/records/@${login}/${SEASON}.mix`}
        onPalette={() => setPalette(true)}
        right={
          data?.viewerLogin ? (
            <a href={`/@${data.viewerLogin}`} className="text-str hover:underline">
              @{data.viewerLogin}
            </a>
          ) : (
            <span id="signin-slot">{signIn}</span>
          )
        }
      />

      <div className="grid flex-1 lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[15rem_minmax(0,1fr)_19rem]">
        <aside className="hidden border-r border-line bg-panel lg:block" aria-label="Explorer">
          <p className="px-4 pt-4 pb-2 text-[0.7rem] tracking-wider text-dim">Explorer</p>
          <p className="truncate px-4 py-1 text-[0.8rem] text-fg">▾ @{login}/</p>
          <ul>
            {files.map((f) => (
              <li key={f.id}>
                <button
                  type="button"
                  onClick={() => openFile(f.id)}
                  className={`block w-full cursor-pointer px-8 py-1 text-left text-[0.8rem] hover:bg-panel-2 ${tab === f.id ? "bg-panel-2 text-fg" : "text-dim"}`}
                >
                  {f.name}
                </button>
              </li>
            ))}
          </ul>
          {stats.repos.length > 0 && (
            <>
              <p className="mt-3 px-4 py-1 text-[0.8rem] text-fg">▾ repos/</p>
              <ul>
                {stats.repos.map((r, i) => (
                  <li key={`${r.name}-${i}`}>
                    {r.isPrivate ? (
                      <span className="block truncate px-8 py-1 text-[0.8rem] text-dim/70 italic">private.{EXT[r.language ?? ""] ?? "txt"}</span>
                    ) : (
                      <a
                        href={`https://github.com/${r.owner}/${r.name}`}
                        className="flex justify-between gap-2 px-8 py-1 text-[0.8rem] text-dim hover:bg-panel-2 hover:text-fg"
                      >
                        <span className="truncate">
                          {r.name}.{EXT[r.language ?? ""] ?? "txt"}
                        </span>
                        <span className="text-num">{r.commits}</span>
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
        </aside>

        <main className="flex min-w-0 flex-col">
          <div className="flex overflow-x-auto border-b border-line bg-panel">
            {open.map((id) => {
              const f = FILES.find((x) => x.id === id)!;
              return <Tab key={id} name={f.name} active={tab === id} onClick={() => setTab(id)} dot={id === "vinyl" ? accent : undefined} />;
            })}
            <div className="flex lg:hidden">
              {files
                .filter((f) => !open.includes(f.id))
                .map((f) => (
                  <Tab key={f.id} name={f.name} active={false} onClick={() => openFile(f.id)} />
                ))}
            </div>
          </div>
          <div className="scanline relative flex-1 overflow-y-auto bg-bg lg:min-h-[32rem]">{body[tab]}</div>
          <Terminal
            lines={lines}
            onPress={pressOther}
            footer={
              !data?.viewerLogin && data ? (
                <p className="border-t border-line px-4 py-2 text-[0.75rem] text-dim">
                  <span className="text-num">hint:</span> is this your record? sign in (read-only) to add private
                  contributions and choose who can listen.
                </p>
              ) : null
            }
          />
        </main>

        <aside className="hidden border-l border-line bg-panel xl:block" aria-label="Now playing">
          <p className="border-b border-line px-4 py-2.5 text-[0.75rem] text-dim">now-playing.json</p>
          <div className="px-4 py-3 text-[0.8rem] leading-[1.8]">
            <p>{"{"}</p>
            {nowPlaying.map(([k, v]) => (
              <p key={k} className="truncate pl-4">
                <span className="text-fg">&quot;{k}&quot;</span>:{" "}
                <span className={v.startsWith('"') ? "text-str" : v === "null" ? "text-kw" : "text-num"}>{v}</span>,
              </p>
            ))}
            <p className="pl-4">
              <span className="text-fg">&quot;level&quot;</span>:{" "}
              <span className="text-accent">{"▮".repeat(Math.round(level * 12)).padEnd(12, "▯")}</span>
            </p>
            <p>{"}"}</p>
          </div>
          <p className="border-y border-line px-4 py-2.5 text-[0.75rem] text-dim">credits.txt</p>
          <div className="space-y-1 px-4 py-3 text-[0.75rem]">
            {meta.credits.slice(0, 6).map((c) => (
              <p key={c.role}>
                <span className="text-type">{c.role}</span> <span className="text-dim">{c.credit}</span>
              </p>
            ))}
          </div>
        </aside>
      </div>

      <StatusBar
        left={
          <>
            <span>⎇ main</span>
            <span>{playing ? "▶ playing" : player.state === "paused" ? "❚❚ paused" : "● ready"}</span>
            <span className="hidden sm:inline">@{login}</span>
          </>
        }
        right={
          <>
            <span>
              Ln {Math.max(1, activeBar + 1)}, Col {Math.max(1, player.position.step + 1)}
            </span>
            <span className="hidden sm:inline">{meta.score.bpm} BPM</span>
            <span className="hidden md:inline">space play</span>
            <span>⌘K</span>
          </>
        }
      />
      <CommandPalette open={palette} onClose={() => setPalette(false)} commands={commands} />
    </div>
  );
}

function Like({ login, likes: initialLikes, liked: initialLiked }: { login: string; likes: number; liked: boolean }) {
  const [likes, setLikes] = useState(initialLikes);
  const [liked, setLiked] = useState(initialLiked);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="text-right">
      <button
        type="button"
        aria-pressed={liked}
        onClick={async () => {
          const res = await fetch(`/api/album/${login}/like`, { method: "POST" }).catch(() => null);
          const body = await res?.json().catch(() => null);
          if (!res?.ok) {
            setError(body?.message ?? "could not like right now");
            return;
          }
          setLiked(body.liked);
          setLikes(body.likes);
          setError(null);
        }}
        className={`h-9 cursor-pointer rounded border px-3 text-[0.82rem] ${liked ? "border-kw bg-kw text-bg" : "border-line bg-panel-2 text-fg hover:border-kw"}`}
      >
        ♥ {likes.toLocaleString("en-US")}
      </button>
      {error && <p className="mt-1 text-[0.72rem] text-err">{error}</p>}
    </div>
  );
}

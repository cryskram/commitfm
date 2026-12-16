"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import type { AlbumStats, Visibility } from "@/lib/types";
import { formatTime, liner, type Track } from "@/lib/liner";
import { ACCENTS } from "@/lib/palette";
import { LOGIN_PATTERN, SEASON } from "@/lib/season";
import { barLine } from "@/lib/mixlog";
import { Vinyl } from "@/components/vinyl/vinyl";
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
import { PressBar } from "@/components/ide/pressbar";
import { Icon } from "@/components/icon";

export type Payload = {
  stats: AlbumStats;
  visibility: Visibility | null;
  likes: number;
  plays: number;
  isOwner: boolean;
  viewerLogin: string | null;
  liked: boolean;
};

export type Failure = { error: string; message: string };
type Line = { tone: "in" | "ok" | "hot" | "dim" | "err" | "info"; text: string };

const BLANK = new Array(53 * 7).fill(0);

async function requestAlbum(login: string, force: boolean): Promise<Payload | Failure> {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`/api/album/${login}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ timeZone, force }),
      signal: AbortSignal.timeout(45000),
    }).catch(() => null);
    if (!res) return { error: "network", message: "GitHub is taking too long to answer. give it another spin." };
    const body = await res.json().catch(() => null);
    if (res.ok && body) return body as Payload;
    if (res.status === 409 && attempt < 5) {
      await new Promise((r) => setTimeout(r, 2500));
      continue;
    }
    return (body as Failure) ?? { error: "internal", message: "something broke on our side. try again." };
  }
}

export function AlbumView({
  login,
  initial,
  initialData,
  initialFailure = null,
  viewer,
  signIn,
}: {
  login: string;
  initial: AlbumStats | null;
  initialData: Payload | null;
  initialFailure?: Failure | null;
  viewer: string | null;
  signIn: ReactNode;
}) {
  const [data, setData] = useState<Payload | null>(initialData);
  const [failure, setFailure] = useState<Failure | null>(initialFailure);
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
    if (initialData || initialFailure) return;
    let alive = true;
    requestAlbum(login, false).then((result) => {
      if (alive) settle(result);
    });
    return () => {
      alive = false;
    };
  }, [login, settle, initialData, initialFailure]);

  const repress = useCallback(async () => {
    const result = await requestAlbum(login, true);
    if (!("stats" in result)) return result.message;
    settle(result);
    return null;
  }, [login, settle]);

  const onVisibility = useCallback((visibility: Visibility) => setData((d) => (d ? { ...d, visibility } : d)), []);

  const retry = () => {
    setFailure(null);
    void requestAlbum(login, false).then(settle);
  };

  const account = <Account login={data?.viewerLogin ?? viewer} signIn={signIn} />;
  if (!stats) return <Pending login={login} failure={failure} account={account} onRetry={retry} />;
  return <Workbench login={login} stats={stats} data={data} onRepress={repress} onVisibility={onVisibility} account={account} signedIn={Boolean(data?.viewerLogin ?? viewer)} />;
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
  const [open, setOpen] = useState(true);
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
        <button type="button" onClick={() => setOpen((o) => !o)} className="ml-auto cursor-pointer hover:text-fg" aria-expanded={open}>
          {open ? "hide ▾" : "show ▴"}
        </button>
      </div>
      <div ref={scroller} className={`${open ? "h-28 sm:h-32" : "hidden"} overflow-y-auto px-4 py-2 text-[0.8rem] leading-[1.65]`} aria-live="off">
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
              <span className="text-kw">$ </span>commitfm spin <span className="text-str">@</span>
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
              aria-label="Spin another GitHub username"
            />
          </form>
        )}
      </div>
      {open && footer}
    </section>
  );
}

function Account({ login, signIn }: { login: string | null; signIn: ReactNode }) {
  if (login) {
    return (
      <a href={`/@${login}`} className="text-str hover:underline" title="Your record">
        @{login}
      </a>
    );
  }
  return <span id="signin-slot">{signIn}</span>;
}

const noSubscribe = () => () => {};

export function RecordFallback() {
  const path = useSyncExternalStore(
    noSubscribe,
    () => window.location.pathname,
    () => "",
  );
  let login = "";
  try {
    login = decodeURIComponent(path.replace(/^\/(@|u\/)/, "")).toLowerCase();
  } catch {
    login = "";
  }
  return <Pending login={LOGIN_PATTERN.test(login) ? login : "…"} failure={null} account={null} onRetry={() => {}} />;
}

function Pending({ login, failure, account, onRetry }: { login: string; failure: Failure | null; account: ReactNode; onRetry: () => void }) {
  const router = useRouter();
  const lines: Line[] = [
    { tone: "in", text: `commitfm spin @${login}` },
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
      <TitleBar path={`~/records/@${login}/${SEASON}.mix`} right={account} />
      <main className="flex flex-1 flex-col">
        <div className="relative min-h-[22rem] flex-1 bg-bg">
          <div className="absolute inset-0 px-4 py-6">
            <Vinyl
              calendar={BLANK}
              accent={failure ? "#ff7a7a" : "#ff5fa2"}
              label={`@${login}`}
              sublabel={failure ? "error" : "cutting…"}
              playing={!failure}
              ariaLabel="A blank record while the album is being made"
            />
          </div>
        </div>
        <div className="px-4 pb-4 sm:px-8">
          {failure ? (
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-err">✗ {failure.message}</p>
              <button type="button" onClick={onRetry} className="cursor-pointer rounded bg-kw px-3 py-1.5 font-bold text-bg">
                ↻ try again
              </button>
            </div>
          ) : (
            <PressBar label={`spinning up @${login}: reading commits, cutting grooves, writing the credits…`} />
          )}
        </div>
        <Terminal
          lines={lines}
          onPress={(raw) => {
            const next = raw.trim().replace(/^@/, "");
            if (LOGIN_PATTERN.test(next)) router.push(`/@${next.toLowerCase()}`);
          }}
        />
      </main>
      <StatusBar left={<span>{failure ? "✗ error" : "◌ cutting grooves"}</span>} right={<span>@{login}</span>} />
    </div>
  );
}

type FileId = "vinyl" | "tracklist" | "languages" | "hours" | "stats" | "lyrics" | "credits" | "share" | "settings";

const FILES: { id: FileId; name: string }[] = [
  { id: "vinyl", name: "record.vinyl" },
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
  onVisibility,
  account,
  signedIn,
}: {
  login: string;
  stats: AlbumStats;
  data: Payload | null;
  onRepress: () => Promise<string | null>;
  onVisibility: (visibility: Visibility) => void;
  account: ReactNode;
  signedIn: boolean;
}) {
  const router = useRouter();
  const meta = useMemo(() => liner(stats), [stats]);
  const { accent } = ACCENTS[meta.genre.preset];
  const isOwner = Boolean(data?.isOwner);
  const files = useMemo(() => FILES.filter((f) => f.id !== "settings" || isOwner), [isOwner]);
  const [open, setOpen] = useState<FileId[]>(["vinyl", "tracklist", "languages"]);
  const [tab, setTab] = useState<FileId>("vinyl");
  const [palette, setPalette] = useState(false);
  const [rendering, setRendering] = useState(false);
  usePaletteShortcut(setPalette);

  const [lines, setLines] = useState<Line[]>(() => [
    { tone: "in", text: `commitfm spin @${login}` },
    {
      tone: "ok",
      text: `${stats.totals.contributions.toLocaleString("en-US")} contributions in ${SEASON}${stats.source === "owner" ? " (private included)" : " (public only)"}`,
    },
    { tone: "ok", text: `genre: ${meta.genre.label}` },
    { tone: "ok", text: `key: ${meta.score.keyName} at ${meta.score.bpm} BPM, ${formatTime(meta.score.duration)} long` },
    { tone: "ok", text: `melody spelled from ${meta.score.motifLetters.join(" ") || "silence"}` },
    { tone: "info", text: "hit space to play. drag the record to scratch." },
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
      const next = trackIndex < 0 ? 0 : trackIndex + dir;
      const target = meta.tracks[Math.min(meta.tracks.length - 1, Math.max(0, next))];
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
      log({ tone: "in", text: `commitfm spin @${next}` });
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
        if (!e.repeat) toggle();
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
      { id: "card", title: "share my card", hint: "image + caption", run: () => openFile("share") },
      { id: "wav", title: "export song as wav", hint: "about a minute", run: () => void record() },
      { id: "spin", title: "spin <username>", hint: "another record", takesArg: true, run: (arg: string) => pressOther(arg) },
      { id: "wall", title: "open the wall", run: () => router.push("/wall") },
      { id: "home", title: "go home", run: () => router.push("/") },
    ],
    [playing, toggle, jump, files, openFile, record, pressOther, router],
  );

  const body: Record<FileId, ReactNode> = {
    vinyl: (
      <div className="flex h-full flex-col px-4 pt-5 sm:px-8 sm:pt-7">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div className="min-w-0">
            <p className="text-[0.8rem] text-accent">{`// ${meta.genre.label}`}</p>
            <h1 className="wide mt-2 text-[clamp(1.7rem,4.6vw,3.2rem)] [overflow-wrap:anywhere] text-fg">{meta.title}</h1>
            <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="rounded-full bg-accent px-2.5 py-0.5 text-[0.75rem] font-bold text-bg">
                {meta.power.tier} {meta.power.score}/100
              </span>
              <span className="text-dim">{meta.persona.tagline}</span>
            </p>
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

        <div className="mt-4 grid flex-1 gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="flex min-w-0 flex-col">
            <div className="relative aspect-[5/4] sm:aspect-auto sm:min-h-[22rem] sm:flex-1">
              <div className="absolute inset-0">
                <Vinyl
                  calendar={stats.calendar}
                  accent={accent}
                  activeStep={player.position.step}
                  label={`@${stats.login}`}
                  sublabel={track ? `${track.side}${track.number} ${track.title}` : playing ? `${meta.score.bpm}bpm` : "tap to play"}
                  playing={playing}
                  activeBar={activeBar}
                  level={level}
                  onTap={toggle}
                  onScrub={(delta) => {
                    if (playing) player.nudge(delta);
                  }}
                  ariaLabel={`${meta.title} by @${stats.login}: ${stats.totals.contributions} contributions drawn as a spinning record, one ring per week. Tap to play.`}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-line py-3">
              {[
                { label: "Previous track", icon: <Icon name="prev" />, run: () => jump(-1) },
                {
                  label: playing ? "Pause" : "Play",
                  icon: playing ? (
                    <>
                      <Icon name="pause" /> pause
                    </>
                  ) : (
                    <>
                      <Icon name="play" /> play
                    </>
                  ),
                  run: toggle,
                  main: true,
                },
                { label: "Stop", icon: <Icon name="stop" />, run: player.stop },
                { label: "Next track", icon: <Icon name="next" />, run: () => jump(1) },
              ].map((b) => (
                <button
                  key={b.label}
                  type="button"
                  aria-label={b.label}
                  title={b.label}
                  onClick={b.run}
                  className={`inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded border px-3 text-[0.82rem] ${
                    b.main ? "min-w-[6.5rem] border-accent bg-accent font-bold text-bg" : "border-line bg-panel-2 text-fg hover:border-accent"
                  }`}
                >
                  {player.state === "loading" && b.main ? "… loading" : b.icon}
                </button>
              ))}
              <button
                type="button"
                onClick={() => openFile("share")}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded border border-accent px-3 text-[0.82rem] text-accent hover:bg-accent hover:text-bg"
              >
                <Icon name="share" /> share card
              </button>
              <button
                type="button"
                onClick={() => void record()}
                disabled={rendering}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded border border-line bg-panel-2 px-3 text-[0.82rem] text-err hover:border-err disabled:opacity-60"
              >
                <Icon name="dot" /> {rendering ? "rendering" : "export wav"}
              </button>
              <span className="ml-auto text-num tabular-nums">
                {formatTime(player.seconds)} / {formatTime(meta.score.duration)}
              </span>
            </div>
          </div>

          <aside className="pane flex flex-col self-start overflow-hidden rounded-lg" aria-label="credits.txt">
            <div className="flex items-center justify-between border-b border-line px-4 py-2 text-[0.75rem] text-dim">
              <span>credits.txt</span>
              <button type="button" onClick={() => openFile("credits")} className="cursor-pointer hover:text-fg">
                open in tab ↗
              </button>
            </div>
            <ol className="py-3 text-[0.8rem] leading-[1.75]">
              {[
                <span key="t" className="text-dim">{`# ${meta.persona.name}`}</span>,
                <span key="g" className="text-dim">{`# ${meta.genre.label}, ${meta.score.keyName}`}</span>,
                <span key="b"> </span>,
                ...meta.credits.map((c) => (
                  <span key={c.role}>
                    <span className="text-type">{c.role}</span> <span className="text-fg">{c.credit}</span>
                  </span>
                )),
              ].map((line, i) => (
                <li key={i} className="grid grid-cols-[2.2rem_1fr] pr-4">
                  <span className="pr-3 text-right text-dim/60 select-none">{i + 1}</span>
                  <span className="min-w-0">{line}</span>
                </li>
              ))}
            </ol>
          </aside>
        </div>

        <div className="mt-2 pb-6">
          <p className="mb-2 text-[0.75rem] text-dim">{"// the drum pattern. the day being played glows."}</p>
          <div className="max-w-[52rem]">
            <Sequencer calendar={stats.calendar} activeBar={activeBar} activeStep={player.position.step} />
          </div>
        </div>
      </div>
    ),
    tracklist: <TracklistFile title={meta.title} tracks={meta.tracks} current={trackIndex} onSeek={seekTrack} />,
    languages: <LanguagesFile stats={stats} />,
    hours: <HoursFile stats={stats} shift={meta.shift} />,
    stats: <StatsFile stats={stats} />,
    lyrics: <LyricsFile stats={stats} />,
    credits: <CreditsFile credits={meta.credits} />,
    share: <ShareFile login={login} stats={stats} />,
    settings: <SettingsFile login={login} initial={data?.visibility ?? null} onRepress={onRepress} onVisibility={onVisibility} />,
  };

  return (
    <div className="flex min-h-dvh flex-col" style={{ "--accent": accent } as CSSProperties}>
      <TitleBar
        path={`~/records/@${login}/${SEASON}.mix`}
        onPalette={() => setPalette(true)}
        right={account}
      />

      <div className="grid flex-1 lg:grid-cols-[14rem_minmax(0,1fr)]">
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
          <div className="hidden overflow-x-auto border-b border-line bg-panel [scrollbar-width:none] lg:flex">
            {open.map((id) => {
              const f = FILES.find((x) => x.id === id)!;
              return <Tab key={id} name={f.name} active={tab === id} onClick={() => setTab(id)} dot={id === "vinyl" ? accent : undefined} />;
            })}
          </div>
          <div className="flex items-center gap-3 border-b border-line bg-panel px-4 py-2 lg:hidden">
            <label htmlFor="file-switch" className="text-[0.75rem] text-dim">
              file
            </label>
            <select
              id="file-switch"
              value={tab}
              onChange={(e) => openFile(e.target.value as FileId)}
              className="h-10 min-w-0 flex-1 rounded border border-line bg-bg px-2 text-[0.85rem] text-fg"
            >
              {files.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>
          <div className="relative overflow-y-auto bg-bg lg:min-h-[32rem] lg:flex-1">{body[tab]}</div>
          <Terminal
            lines={lines}
            onPress={pressOther}
            footer={
              !signedIn && data ? (
                <p className="border-t border-line px-4 py-2 text-[0.75rem] text-dim">
                  <span className="text-num">hint:</span> is this your record? sign in (read-only) to add private
                  contributions and choose who can listen.
                </p>
              ) : null
            }
          />
        </main>

      </div>

      <StatusBar
        left={
          <>
            <span>⎇ main</span>
            <span className="inline-flex items-center gap-1">
              <Icon name={playing ? "play" : player.state === "paused" ? "pause" : "dot"} />
              {playing ? "playing" : player.state === "paused" ? "paused" : "ready"}
            </span>
            <span className="hidden sm:inline">@{login}</span>
          </>
        }
        right={
          <>
            <span>
              Ln {Math.max(1, activeBar + 1)}, Col {Math.min(7, Math.max(1, player.position.step + 1))}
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
  const [busy, setBusy] = useState(false);
  return (
    <div className="text-right">
      <button
        type="button"
        aria-pressed={liked}
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          const res = await fetch(`/api/album/${login}/like`, { method: "POST" }).catch(() => null);
          const body = await res?.json().catch(() => null);
          setBusy(false);
          if (!res?.ok) {
            setError(body?.message ?? "could not like right now");
            return;
          }
          setLiked(body.liked);
          setLikes(body.likes);
          setError(null);
        }}
        className={`inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded border px-3 text-[0.82rem] ${liked ? "border-kw bg-kw text-bg" : "border-line bg-panel-2 text-fg hover:border-kw"}`}
      >
        ♥ {likes.toLocaleString("en-US")}
      </button>
      {error && <p className="mt-1 text-[0.72rem] text-err">{error}</p>}
    </div>
  );
}

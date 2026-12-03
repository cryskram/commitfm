"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { LOGIN_PATTERN, SEASON } from "@/lib/season";
import { rng } from "@/lib/sound/score";
import { AsciiVinyl } from "./ascii-vinyl";
import { StatusBar, Tab, TitleBar } from "./chrome";
import { CommandPalette, usePaletteShortcut, type Command } from "./palette";
import { C, Code, F, K, N, S } from "./syntax";

const DEMO: number[] = (() => {
  const r = rng(20261204);
  return Array.from({ length: 53 * 7 }, (_, i) => {
    const w = Math.floor(i / 7);
    const d = i % 7;
    const season = 0.5 + 0.5 * Math.sin((w / 53) * Math.PI * 2.4 + 0.6);
    const p = season * (d === 0 || d === 6 ? 0.35 : 1) * (w > 15 && w < 19 ? 0.1 : 1);
    return r() < p * 0.9 ? Math.round(r() * 9 * p * (w > 34 && w < 44 ? 1.6 : 1)) : 0;
  });
})();

const EXAMPLES = [
  { login: "torvalds", file: "torvalds.c" },
  { login: "gaearon", file: "gaearon.js" },
  { login: "sindresorhus", file: "sindresorhus.ts" },
  { login: "antfu", file: "antfu.vue" },
];

const MIX = [
  <C key="c">{"// how a year of commits becomes a song"}</C>,
  <>
    <K>const</K> <F>mix</F> = {"{"}
  </>,
  <>
    {"  "}drums: <S>contributionGraph</S>, <C>{"// 1 week = 1 bar"}</C>
  </>,
  <>
    {"  "}genre: <S>topLanguage</S>, <C>{"// ts → synthwave"}</C>
  </>,
  <>
    {"  "}key: <S>peakCommitHour</S>, <C>{"// night owl → minor"}</C>
  </>,
  <>
    {"  "}melody: <S>username</S>, <C>{"// 1 letter = 1 note"}</C>
  </>,
  <>
    {"  "}swing: <S>weekendCommits</S>,
  </>,
  <>
    {"  "}glitch: commits.<F>filter</F>(<S>{'"fix:"'}</S>),
  </>,
  <>
    {"  "}reverb: <S>stars</S>,
  </>,
  <>
    {"  "}choir: <S>pullRequests</S> + <S>reviews</S>,
  </>,
  <>{"}"}</>,
  <>
    <K>export default</K> <F>press</F>(mix, {"{"} year: <N>{SEASON}</N> {"}"})
  </>,
];

type Line = { kind: "in" | "ok" | "err" | "info"; text: string };

export function LandingIDE({ viewer, signIn }: { viewer: string | null | undefined; signIn: ReactNode }) {
  const router = useRouter();
  const [palette, setPalette] = useState(false);
  const [tab, setTab] = useState<"vinyl" | "privacy" | "mix">("vinyl");
  const [value, setValue] = useState("");
  const [log, setLog] = useState<Line[]>([
    { kind: "info", text: "commitFM v2026.12 · type a GitHub username and hit enter" },
  ]);
  const input = useRef<HTMLInputElement>(null);
  usePaletteShortcut(setPalette);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (e.key === "/" && !["INPUT", "TEXTAREA"].includes(target.tagName)) {
        e.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const press = useCallback((raw: string) => {
    const login = raw.trim().replace(/^@/, "");
    setLog((l) => [...l, { kind: "in", text: `commitfm press ${login || "''"}` }]);
    if (!LOGIN_PATTERN.test(login)) {
      setLog((l) => [...l, { kind: "err", text: `error: "${login}" is not a valid GitHub username` }]);
      return;
    }
    setLog((l) => [
      ...l,
      { kind: "ok", text: `resolving github.com/${login}` },
      { kind: "ok", text: `cutting ${SEASON} into 53 grooves…` },
    ]);
    router.push(`/@${login.toLowerCase()}`);
  }, [router]);

  const commands: Command[] = useMemo(
    () => [
      { id: "press", title: "press <username>", hint: "make a record", takesArg: true, run: (arg) => (arg ? press(arg) : input.current?.focus()) },
      ...EXAMPLES.map((e) => ({ id: `ex-${e.login}`, title: `play @${e.login}`, hint: "example", run: () => router.push(`/@${e.login}`) })),
      { id: "wall", title: "open the wall", hint: "public records", run: () => router.push("/wall") },
      ...(viewer
        ? [{ id: "mine", title: "play my record", hint: `@${viewer}`, run: () => router.push(`/@${viewer}`) }]
        : [
            {
              id: "signin",
              title: "sign in with GitHub",
              hint: "adds private contributions",
              run: () => document.querySelector<HTMLFormElement>("#signin-slot form")?.requestSubmit(),
            },
          ]),
      { id: "privacy", title: "open privacy.md", run: () => setTab("privacy") },
    ],
    [viewer, press, router],
  );

  return (
    <div className="flex min-h-dvh flex-col">
      <TitleBar
        path={`~/records/${SEASON}.mix`}
        onPalette={() => setPalette(true)}
        right={
          viewer ? (
            <a href={`/@${viewer}`} className="text-str hover:underline">
              @{viewer}
            </a>
          ) : (
            <span id="signin-slot">{signIn}</span>
          )
        }
      />

      <div className="grid flex-1 lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[15rem_minmax(0,1fr)_26rem]">
        <aside className="hidden border-r border-line bg-panel lg:block" aria-label="Explorer">
          <p className="px-4 pt-4 pb-2 text-[0.7rem] tracking-wider text-dim">Explorer</p>
          <p className="px-4 py-1 text-[0.8rem] text-fg">▾ try/</p>
          <ul>
            {EXAMPLES.map((e) => (
              <li key={e.login}>
                <a href={`/@${e.login}`} className="block px-8 py-1 text-[0.8rem] text-dim hover:bg-panel-2 hover:text-fg">
                  {e.file}
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-3 px-4 py-1 text-[0.8rem] text-fg">▾ about/</p>
          <button type="button" onClick={() => setTab("mix")} className="block w-full cursor-pointer px-8 py-1 text-left text-[0.8rem] text-dim hover:bg-panel-2 hover:text-fg">
            mix.ts
          </button>
          <button type="button" onClick={() => setTab("privacy")} className="block w-full cursor-pointer px-8 py-1 text-left text-[0.8rem] text-dim hover:bg-panel-2 hover:text-fg">
            privacy.md
          </button>
          <a href="https://github.com/cryskram/commitFM" className="block px-8 py-1 text-[0.8rem] text-dim hover:bg-panel-2 hover:text-fg">
            source ↗
          </a>
        </aside>

        <main className="flex min-w-0 flex-col">
          <div className="flex overflow-x-auto border-b border-line bg-panel">
            <Tab name="vinyl.ascii" active={tab === "vinyl"} onClick={() => setTab("vinyl")} dot="#ff5fa2" />
            <Tab name="mix.ts" active={tab === "mix"} onClick={() => setTab("mix")} />
            <Tab name="privacy.md" active={tab === "privacy"} onClick={() => setTab("privacy")} />
          </div>

          <div className="scanline relative flex-1 bg-bg">
            {tab === "vinyl" && (
              <div className="flex h-full flex-col px-4 pt-6 sm:px-8 sm:pt-8">
                <h1 className="wide text-[clamp(1.9rem,5.2vw,3.6rem)] text-fg">
                  Your year in code,
                  <br />
                  pressed to <span className="text-kw">vinyl</span>.
                </h1>
                <p className="mt-4 max-w-[46rem] text-[0.95rem] text-dim">
                  <span className="text-fg">commitFM</span> reads a GitHub year and cuts it into a record: your
                  contribution graph becomes the drum pattern, your top language picks the genre and your username
                  writes the melody. Then you can play it, scratch it and share it.
                </p>
                <div className="relative mt-2 aspect-[16/10] sm:aspect-auto sm:min-h-[24rem] sm:flex-1">
                  <div className="absolute inset-0">
                    <AsciiVinyl
                      calendar={DEMO}
                      accent="#ff5fa2"
                      vocabulary="feat fix chore merge refactor wip docs bump release hotfix revert test init "
                      label="@you"
                      sublabel={`${SEASON}.mix`}
                      ariaLabel="A spinning record drawn in text characters. Each ring is a week of commits."
                    />
                  </div>
                </div>
              </div>
            )}
            {tab === "mix" && (
              <div className="p-4 sm:p-8">
                <Code lines={MIX} />
              </div>
            )}
            {tab === "privacy" && (
              <article className="max-w-[46rem] space-y-4 p-4 text-[0.9rem] sm:p-8">
                <h2 className="text-kw"># privacy.md</h2>
                <p>
                  <span className="text-type">##</span> Signed out
                </p>
                <p className="text-dim">
                  We read public GitHub activity only: the same numbers a profile already shows. Most work happens in
                  private repos, so signed-out records sound thinner.
                </p>
                <p>
                  <span className="text-type">##</span> Signed in
                </p>
                <p className="text-dim">
                  We ask for <code className="text-str">read:user</code> and nothing else. Your private contribution
                  counts join the mix. We never see repo names, never read code, never get write access.
                </p>
                <p>
                  <span className="text-type">##</span> Who can listen
                </p>
                <p className="text-dim">
                  Only you, anyone with the link, or the link plus the public wall. You decide, and you can change it
                  any time.
                </p>
              </article>
            )}
          </div>

          <section aria-label="Terminal" className="border-t border-line bg-panel">
            <div className="flex h-8 items-center gap-4 border-b border-line px-4 text-[0.72rem] text-dim">
              <span className="border-b border-kw pb-0.5 text-fg">terminal</span>
              <span>output</span>
              <span className="ml-auto hidden sm:inline">press / to focus</span>
            </div>
            <div className="max-h-44 overflow-y-auto px-4 py-3 text-[0.85rem]" aria-live="polite">
              {log.map((l, i) => (
                <p
                  key={i}
                  className={l.kind === "err" ? "text-err" : l.kind === "ok" ? "text-str" : l.kind === "in" ? "text-fg" : "text-dim"}
                >
                  {l.kind === "in" ? <span className="text-kw">$ </span> : l.kind === "ok" ? "✓ " : l.kind === "err" ? "✗ " : ""}
                  {l.text}
                </p>
              ))}
              <form
                className="flex items-baseline"
                onSubmit={(e) => {
                  e.preventDefault();
                  press(value);
                }}
              >
                <label htmlFor="term" className="shrink-0">
                  <span className="text-kw">$ </span>
                  <span className="text-fg">commitfm press </span>
                  <span className="text-str">@</span>
                </label>
                <input
                  id="term"
                  ref={input}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder="username"
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  className="field min-w-0 flex-1 text-str caret-[var(--color-str)] placeholder:text-dim placeholder:italic"
                  aria-label="GitHub username"
                />
                <button type="submit" className="ml-2 shrink-0 cursor-pointer rounded bg-kw px-3 py-1 text-[0.75rem] font-bold text-bg">
                  ↵ press
                </button>
              </form>
            </div>
            {!viewer && (
              <p className="border-t border-line px-4 py-2 text-[0.75rem] text-dim">
                <span className="text-num">hint:</span> signed out we only hear public commits. Sign in (read-only) and
                your private sessions join the mix.
              </p>
            )}
          </section>
        </main>

        <aside className="hidden border-l border-line bg-panel xl:block" aria-label="Inspector">
          <p className="border-b border-line px-4 py-2.5 text-[0.75rem] text-dim">mix.ts</p>
          <div className="py-3">
            <Code lines={MIX} />
          </div>
        </aside>
      </div>

      <StatusBar
        left={
          <>
            <span>⎇ main</span>
            <span>● ready</span>
            <span className="hidden sm:inline">{SEASON}.mix</span>
          </>
        }
        right={
          <>
            <span className="hidden sm:inline">/ terminal</span>
            <span>⌘K commands</span>
            <span className="hidden sm:inline">UTF-8</span>
          </>
        }
      />
      <CommandPalette open={palette} onClose={() => setPalette(false)} commands={commands} />
    </div>
  );
}

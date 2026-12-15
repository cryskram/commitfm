import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { StatusBar, TitleBar } from "@/components/ide/chrome";
import { wall } from "@/lib/album";
import { sparkline } from "@/lib/sparkline";
import { ACCENTS } from "@/lib/palette";
import type { Preset } from "@/lib/genre";
import { SEASON, SITE_URL } from "@/lib/season";
import { JsonLd } from "@/components/json-ld";

export const metadata: Metadata = {
  title: `The wall: ${SEASON} GitHub years in review, ranked`,
  description: `Developers' ${SEASON} GitHub years turned into songs you can play, put up by their owners and ranked by likes.`,
  alternates: { canonical: "/wall" },
  openGraph: { url: "/wall", siteName: "commitFM", type: "website", locale: "en_US" },
};

const GENRES: Preset[] = ["synthwave", "lofi", "techno", "house", "chiptune", "jazz", "dnb", "dreampop", "ambient"];

export default function WallPage({ searchParams }: PageProps<"/wall">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <TitleBar path={`~/records/wall/${SEASON}`} />
      <main className="flex-1 bg-bg px-4 py-8 sm:px-8">
        <div className="mx-auto max-w-6xl">
          <h1 className="wide text-[clamp(2.2rem,7vw,4.6rem)]">
            the <span className="text-kw">wall</span>
          </h1>
          <p className="mt-4 max-w-[46rem] text-dim">
            Records from {SEASON} whose owners chose to put them up, ranked by likes from signed-in listeners. Nobody
            gets here by spamming commits.
          </p>
          <Suspense fallback={<p className="mt-10 text-dim">$ commitfm wall … loading</p>}>
            <Chart searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
      <StatusBar left={<span>⎇ main</span>} right={<span>sorted by likes</span>} />
    </div>
  );
}

async function Chart({ searchParams }: { searchParams: PageProps<"/wall">["searchParams"] }) {
  await connection();
  const raw = (await searchParams).genre;
  const genre = GENRES.find((g) => g === raw);
  const entries = await wall({ genre }).catch(() => []);

  const list = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `The commitFM wall, ${SEASON}`,
    itemListOrder: "https://schema.org/ItemListOrderDescending",
    numberOfItems: entries.length,
    itemListElement: entries.map((e, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: `${SITE_URL}/@${e.login}`,
      name: e.summary?.title ? `${e.summary.title} by @${e.login}` : `@${e.login}`,
    })),
  };

  return (
    <>
      {genre ? null : <JsonLd data={list} />}
      <p className="mt-10 text-[0.9rem]">
        <span className="text-kw">$ </span>commitfm wall {genre ? <span className="text-str">--genre={genre}</span> : null}{" "}
        <span className="text-dim">--sort=likes</span>
      </p>
      <nav aria-label="Filter by genre" className="mt-3 flex flex-wrap gap-2 text-[0.8rem]">
        <Flag href="/wall" active={!genre} color="#e4def5">
          --all
        </Flag>
        {GENRES.map((g) => (
          <Flag key={g} href={`/wall?genre=${g}`} active={genre === g} color={ACCENTS[g].accent}>
            --{g}
          </Flag>
        ))}
      </nav>

      {entries.length === 0 ? (
        <div className="mt-8 text-[0.9rem]">
          <p className="text-num">[warn] 0 records on this wall yet</p>
          <p className="mt-2 text-dim">
            spin your record, sign in, and set <span className="text-str">&quot;visibility&quot;: &quot;wall&quot;</span> in
            settings.json to be the first one up.
          </p>
          <Link href="/" className="mt-5 inline-block rounded bg-kw px-3 py-1.5 font-bold text-bg">
            ↵ spin my record
          </Link>
        </div>
      ) : (
        <div className="pane mt-6 overflow-x-auto rounded">
          <table className="w-full min-w-[40rem] text-left text-[0.85rem]">
            <thead className="border-b border-line text-dim">
              <tr>
                <th className="px-4 py-2 font-normal">#</th>
                <th className="px-2 py-2 font-normal">likes</th>
                <th className="px-2 py-2 font-normal">record</th>
                <th className="hidden px-2 py-2 font-normal md:table-cell">year at a glance</th>
                <th className="px-4 py-2 font-normal">genre</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e, i) => {
                const accent = ACCENTS[(e.genre as Preset) ?? "synthwave"]?.accent ?? "#ff5fa2";
                return (
                  <tr key={e.login} className="border-b border-line/60 last:border-0 hover:bg-panel-2">
                    <td className="px-4 py-2.5 text-dim tabular-nums">{String(i + 1).padStart(2, "0")}</td>
                    <td className="px-2 py-2.5 text-kw tabular-nums">♥ {e.likes.toLocaleString("en-US")}</td>
                    <td className="px-2 py-2.5">
                      <Link href={`/@${e.login}`} className="block hover:underline">
                        <span className="text-fg">{e.summary?.title ?? `@${e.login}`}</span>
                        <span className="block text-dim">@{e.login}</span>
                      </Link>
                    </td>
                    <td className="hidden px-2 py-2.5 md:table-cell" style={{ color: accent }} aria-hidden>
                      {sparkline(e.summary?.weeks ?? [])}
                    </td>
                    <td className="px-4 py-2.5" style={{ color: accent }}>
                      {e.genre}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function Flag({ href, active, color, children }: { href: string; active: boolean; color: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`rounded border px-2.5 py-1 ${active ? "bg-panel-2" : "border-line text-dim hover:text-fg"}`}
      style={active ? { borderColor: color, color } : undefined}
    >
      {children}
    </Link>
  );
}

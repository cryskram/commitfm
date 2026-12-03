import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Masthead } from "@/components/masthead";
import { Rings } from "@/components/rings";
import { wall } from "@/lib/album";
import { INKS } from "@/lib/palette";
import type { Preset } from "@/lib/genre";
import { SEASON } from "@/lib/season";

export const metadata: Metadata = {
  title: "The wall",
  description: `Every commitFM record from ${SEASON} that its owner chose to put up, ranked by likes.`,
};

const GENRES: { preset: Preset; name: string }[] = [
  { preset: "synthwave", name: "Synthwave" },
  { preset: "lofi", name: "Lo-fi" },
  { preset: "techno", name: "Techno" },
  { preset: "house", name: "House" },
  { preset: "chiptune", name: "Chiptune" },
  { preset: "jazz", name: "Jazz" },
  { preset: "dnb", name: "Drum and bass" },
  { preset: "dreampop", name: "Dream pop" },
  { preset: "ambient", name: "Ambient" },
];

export default function WallPage({ searchParams }: PageProps<"/wall">) {
  return (
    <>
      <Masthead redirectTo="/wall" />
      <main className="mx-auto max-w-6xl px-4 pb-20 sm:px-8">
        <h1 className="display mt-10 text-[clamp(3rem,10vw,6.5rem)]">The wall</h1>
        <p className="mt-5 max-w-[36rem] text-[1.25rem]">
          Records from {SEASON} whose owners chose to put them up. Ranked by likes from signed-in listeners, so nobody
          gets here by spamming commits.
        </p>
        <Suspense fallback={<p className="mt-12">Flipping through the crate.</p>}>
          <Chart searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

async function Chart({ searchParams }: { searchParams: PageProps<"/wall">["searchParams"] }) {
  const raw = (await searchParams).genre;
  const genre = GENRES.find((g) => g.preset === raw)?.preset;
  const entries = await wall({ genre }).catch(() => []);

  return (
    <>
      <nav aria-label="Filter by genre" className="mt-10 flex flex-wrap gap-2">
        <Chip href="/wall" active={!genre}>
          All genres
        </Chip>
        {GENRES.map((g) => (
          <Chip key={g.preset} href={`/wall?genre=${g.preset}`} active={genre === g.preset}>
            {g.name}
          </Chip>
        ))}
      </nav>

      {entries.length === 0 ? (
        <div className="mt-14 max-w-[36rem]">
          <p className="display text-[clamp(1.8rem,5vw,2.6rem)]">Nothing on this wall yet</p>
          <p className="mt-3">
            Press your record, sign in, and pick “The link and the wall” to be the first one up.
          </p>
          <Link href="/" className="condensed mt-6 inline-block rounded-full bg-paper px-5 py-2 text-[1.15rem] text-ink">
            Press my record
          </Link>
        </div>
      ) : (
        <ol className="mt-10">
          {entries.map((e, i) => {
            const inks = INKS[(e.genre as Preset) ?? "synthwave"] ?? INKS.synthwave;
            return (
              <li key={e.login} className="border-t border-paper/30">
                <Link
                  href={`/@${e.login}`}
                  className="grid grid-cols-[2.4rem_64px_1fr] items-center gap-x-4 py-4 sm:grid-cols-[3.2rem_80px_1fr_auto] sm:gap-x-6"
                >
                  <span className="display text-[1.6rem] tabular-nums sm:text-[2rem]">{i + 1}</span>
                  <span className="block w-16 sm:w-20">
                    <Rings weeks={e.summary?.weeks ?? []} spot={inks.spot} size={80} />
                  </span>
                  <span className="min-w-0">
                    <span className="display block truncate text-[1.25rem] sm:text-[1.6rem]">{e.summary?.title ?? `@${e.login}`}</span>
                    <span className="block truncate text-base opacity-85">
                      {e.summary?.name ? `${e.summary.name}, ` : ""}@{e.login}. {e.summary?.genreLabel}
                    </span>
                  </span>
                  <span className="col-start-3 text-base tabular-nums opacity-85 sm:col-start-auto sm:text-right">
                    {e.likes.toLocaleString("en-US")} {e.likes === 1 ? "like" : "likes"}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </>
  );
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`condensed rounded-full px-4 py-1.5 text-[1.05rem] ${active ? "bg-paper text-ink" : "outline-2 outline-paper/40 -outline-offset-2"}`}
    >
      {children}
    </Link>
  );
}

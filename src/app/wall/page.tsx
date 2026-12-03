import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Masthead } from "@/components/masthead";
import { wall } from "@/lib/album";
import { STRIPES } from "@/lib/palette";
import type { Preset } from "@/lib/genre";
import { SEASON } from "@/lib/season";

export const metadata: Metadata = {
  title: "The wall",
  description: `Every commitFM tape from ${SEASON} that its owner chose to put up, ranked by likes.`,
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
      <main className="mx-auto max-w-5xl px-4 pb-20 sm:px-8">
        <h1 className="headline mt-10 text-[clamp(2.8rem,9vw,5.6rem)]">The wall</h1>
        <p className="mt-5 max-w-[36rem] text-[1.2rem]">
          Tapes from {SEASON} whose owners chose to put them up. Ranked by likes from signed-in listeners, so nobody
          gets here by spamming commits.
        </p>
        <Suspense fallback={<p className="led mt-12">Flipping through the rack…</p>}>
          <Rack searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

async function Rack({ searchParams }: { searchParams: PageProps<"/wall">["searchParams"] }) {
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
          <Chip key={g.preset} href={`/wall?genre=${g.preset}`} active={genre === g.preset} stripe={STRIPES[g.preset].stripe}>
            {g.name}
          </Chip>
        ))}
      </nav>

      {entries.length === 0 ? (
        <div className="mt-14 max-w-[36rem]">
          <p className="headline text-[clamp(1.7rem,4.5vw,2.4rem)]">Nothing on this wall yet</p>
          <p className="mt-3">Make your tape, sign in, and pick “The link and the wall” to be the first one up.</p>
          <Link href="/" className="key deck-type mt-6 inline-block rounded-[6px] px-5 py-3 text-[0.78rem]">
            Make my tape
          </Link>
        </div>
      ) : (
        <ol className="smoked mt-10 space-y-2 rounded-[12px] p-3 sm:p-4">
          {entries.map((e, i) => {
            const stripe = STRIPES[(e.genre as Preset) ?? "synthwave"]?.stripe ?? STRIPES.synthwave.stripe;
            return (
              <li key={e.login}>
                <Link
                  href={`/@${e.login}`}
                  className="group grid grid-cols-[2.6rem_1fr] items-stretch overflow-hidden rounded-[4px] bg-[#2a2f3c] shadow-[inset_0_1px_0_rgb(255_255_255/0.08)] hover:brightness-110 sm:grid-cols-[3.4rem_1fr_auto]"
                >
                  <span className="led flex items-center justify-center bg-black/40 text-[1.25rem] sm:text-[1.5rem]">{i + 1}</span>
                  <span className="flex min-w-0 items-center gap-3 bg-paper px-3 py-2 text-ink sm:gap-5 sm:px-4">
                    <span className="h-8 w-2 shrink-0 rounded-[1px]" style={{ background: stripe }} />
                    <span className="hand min-w-0 flex-1 truncate text-[1.7rem] leading-none sm:text-[2rem]">
                      {e.summary?.title ?? `@${e.login}`}
                    </span>
                    <span className="hidden shrink-0 text-[0.95rem] opacity-75 sm:inline">@{e.login}</span>
                  </span>
                  <span className="deck-type col-start-2 flex items-center gap-3 bg-paper px-3 pb-2 text-[0.68rem] text-ink/75 sm:col-start-auto sm:bg-transparent sm:px-4 sm:pb-0 sm:text-text">
                    <span className="sm:hidden">@{e.login}</span>
                    <span>
                      {e.likes.toLocaleString("en-US")} {e.likes === 1 ? "like" : "likes"}
                    </span>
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

function Chip({ href, active, stripe, children }: { href: string; active: boolean; stripe?: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`deck-type flex items-center gap-2 rounded-[5px] px-3 py-2 text-[0.7rem] ${active ? "key" : "bg-white/5 hover:bg-white/10"}`}
    >
      {stripe && <span className="inline-block h-3 w-1.5 rounded-[1px]" style={{ background: stripe }} />}
      {children}
    </Link>
  );
}

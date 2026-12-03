import Link from "next/link";
import { Suspense } from "react";
import { currentSession } from "@/auth";
import { LandingDeck } from "@/components/landing-deck";
import { Masthead, SignInButton } from "@/components/masthead";

const MIX = [
  ["Contribution graph", "becomes the drum pattern. Every week is a bar, every day a hit. Busy weeks bring the full band, quiet weeks drop to a breakdown."],
  ["Top language", "picks the genre. TypeScript is synthwave, Rust is techno, Python is lo-fi, Java is elevator jazz."],
  ["The hour you commit", "sets the key. Night owls land in a minor key, nine-to-fivers in a major one."],
  ["Your username", "writes the melody, one note per letter. Nobody else gets your tune."],
  ["Weekend commits", "add swing. Commits starting with fix add tape hiss and distortion. Stars add reverb."],
  ["Pull requests and reviews", "add harmony voices. Collaboration literally makes it a choir."],
] as const;

export default function Home() {
  return (
    <>
      <Masthead />
      <main className="mx-auto max-w-5xl px-4 sm:px-8">
        <section className="pt-10 pb-6 sm:pt-16">
          <h1 className="headline max-w-[15ch] text-[clamp(2.6rem,7.5vw,5.2rem)]">Your year in code, on a mixtape.</h1>
          <p className="mt-6 max-w-[38rem] text-[1.25rem]">
            Write any GitHub username on the tape and press play. commitFM turns that year of commits into a song with a
            tracklist, liner notes and a link you can share.
          </p>
        </section>

        <section aria-label="Tape deck" className="py-6">
          <LandingDeck />
          <Suspense fallback={<div className="mt-6 h-16" />}>
            <LoginNudge />
          </Suspense>
        </section>

        <section className="py-16 sm:py-24">
          <h2 className="headline text-[clamp(2rem,5vw,3.2rem)]">What goes into the mix</h2>
          <div className="card mt-8 rounded-[3px] py-[2rem] pr-5 pl-[3.6rem] text-[1.06rem] leading-[2rem] sm:pr-10">
            <ul>
              {MIX.map(([data, sound]) => (
                <li key={data} className="mb-[2rem] last:mb-0">
                  <span className="hand block text-[1.9rem] leading-[2rem]">{data}</span>
                  <span className="block max-w-[44rem]">{sound}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="pb-20">
          <h2 className="headline text-[clamp(2rem,5vw,3.2rem)]">Your tape, your call</h2>
          <div className="mt-6 max-w-[40rem] space-y-4">
            <p>
              Anyone can make a tape from public GitHub activity, the same numbers a profile already shows. Sign in and
              the tape hears your private contributions too: counts only, never repo names, never code.
            </p>
            <p>
              Signed in, you decide who gets to listen. Keep it to yourself, share the link, or put it on{" "}
              <Link href="/wall" className="link">
                the wall
              </Link>{" "}
              with everyone else who did. Change your mind any time.
            </p>
          </div>
        </section>
      </main>
      <footer className="mx-auto flex max-w-5xl flex-wrap justify-between gap-4 border-t border-white/15 px-4 pt-6 pb-10 text-[0.95rem] opacity-80 sm:px-8">
        <span>Made from public GitHub data. Not affiliated with GitHub or Spotify.</span>
        <a className="link" href="https://github.com/cryskram/commitFM">
          Source on GitHub
        </a>
      </footer>
    </>
  );
}

async function LoginNudge() {
  const session = await currentSession();
  if (session?.login) {
    return (
      <p className="mt-6">
        Signed in as @{session.login}, so your tape includes private contributions.{" "}
        <Link href={`/@${session.login}`} className="link">
          Play my tape
        </Link>
      </p>
    );
  }
  return (
    <div className="mt-6 flex flex-col gap-4 rounded-[10px] border border-white/15 bg-room-raised/60 p-5 sm:flex-row sm:items-center sm:justify-between">
      <p className="max-w-[36rem]">
        Signed out, we only hear your public commits, and most work happens in private repos. Sign in and those sessions
        join the mix. Read-only, and we never see your code.
      </p>
      <SignInButton
        redirectTo="/"
        label="Sign in with GitHub"
        className="deck-type key shrink-0 cursor-pointer rounded-[6px] px-5 py-3 text-[0.8rem]"
      />
    </div>
  );
}

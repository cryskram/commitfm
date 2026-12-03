import Link from "next/link";
import { Suspense } from "react";
import { currentSession } from "@/auth";
import { Masthead, SignInButton } from "@/components/masthead";
import { PressForm } from "@/components/press-form";
import { Record } from "@/components/record";
import { DEMO_CALENDAR } from "@/lib/demo";

const MIX = [
  ["Your contribution graph", "becomes the drum pattern. Every week is a bar, every day is a hit. Busy weeks get the full band, quiet weeks drop to a breakdown."],
  ["Your top language", "picks the genre. TypeScript gets synthwave, Rust gets techno, Python gets lo-fi, Java gets elevator jazz. We did not make the rules. We did, actually."],
  ["The hour you commit most", "sets the key. Night owls end up in a minor key, nine-to-fivers in a major one."],
  ["Your username", "writes the melody, one note per letter. Nobody else gets your tune."],
  ["Weekend commits", "add swing. Commits that start with fix add distortion. Stars add reverb, so a popular repo sounds like a stadium."],
  ["Pull requests and reviews", "add harmony voices. Collaboration literally makes it a choir."],
] as const;

export default function Home() {
  return (
    <>
      <Masthead />
      <main className="mx-auto max-w-6xl px-4 sm:px-8">
        <section className="grid gap-x-12 gap-y-10 pt-10 pb-16 sm:pt-16 md:grid-cols-[1fr_minmax(0,30rem)] md:grid-rows-[auto_1fr] md:pb-24">
          <h1
            className="display misprint self-end text-[clamp(3.2rem,11vw,7.5rem)] md:col-start-1 md:row-start-1"
            data-text={"Press\nyour year."}
          >
            Press
            <br />
            your year.
          </h1>

          <div className="mx-auto w-full max-w-[30rem] self-center md:col-start-2 md:row-span-2 md:row-start-1">
            <Record
              calendar={DEMO_CALENDAR}
              spot="#ff48b0"
              labelColor="#f1f3f5"
              hole={0.27}
              rpm="24s"
              title="A sample record: each ring is one week of commits, each arc is one day"
              label={<PressForm />}
            />
          </div>

          <div className="max-w-xl md:col-start-1 md:row-start-2">
            <p className="max-w-[34rem] text-[1.3rem] leading-[1.5]">
              commitFM turns a year on GitHub into a song you can play, download and share. Type any username on the
              label and we press it to vinyl.
            </p>
            <Suspense fallback={<div className="mt-8 h-24" />}>
              <LoginNudge />
            </Suspense>
          </div>
        </section>

        <section className="grid gap-10 border-t-2 border-paper/30 py-16 md:grid-cols-[minmax(0,18rem)_1fr] md:gap-12 md:py-24">
          <h2 className="display text-[clamp(2rem,5vw,3.2rem)]">What goes into the mix</h2>
          <dl className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
            {MIX.map(([data, sound]) => (
              <div key={data}>
                <dt className="condensed text-[1.55rem] leading-tight text-spot">{data}</dt>
                <dd className="mt-1.5 max-w-[30rem]">{sound}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="grid gap-10 border-t-2 border-paper/30 py-16 md:grid-cols-[minmax(0,18rem)_1fr] md:gap-12 md:py-24">
          <h2 className="display text-[clamp(2rem,5vw,3.2rem)]">Your record, your call</h2>
          <div className="prose-liner max-w-[36rem]">
            <p>
              Anyone can press a record from public GitHub activity, the same numbers your profile already shows. Sign in
              and the album hears your private contributions too: counts only, never repo names, never code.
            </p>
            <p>
              Once you are signed in you decide who gets to listen. Keep it to yourself, share the link, or put it on{" "}
              <Link href="/wall" className="link">
                the wall
              </Link>{" "}
              next to everyone else who did. You can change your mind at any time.
            </p>
          </div>
        </section>
      </main>
      <footer className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4 px-4 pt-6 pb-10 text-base opacity-80 sm:px-8">
        <span>Pressed from public GitHub data. Not affiliated with GitHub or Spotify.</span>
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
      <p className="mt-8 max-w-[34rem]">
        You are signed in, so your record includes private contributions.{" "}
        <Link href={`/@${session.login}`} className="link">
          Play your record
        </Link>
      </p>
    );
  }
  return (
    <div className="mt-8 max-w-[34rem] border-l-4 border-spot pl-5">
      <p>
        Signed out, we only hear your public commits, and most work happens in private repos. Sign in and those
        sessions join the mix. Read-only access, and we never see your code.
      </p>
      <SignInButton
        redirectTo="/"
        label="Sign in with GitHub"
        className="condensed mt-4 cursor-pointer rounded-full bg-paper px-5 py-2 text-[1.15rem] text-ink"
      />
    </div>
  );
}

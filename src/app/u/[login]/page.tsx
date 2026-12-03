import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Masthead, SignInButton } from "@/components/masthead";
import { AlbumView } from "@/components/album/album-view";
import { loadRecord, statsForViewer } from "@/lib/album";
import { liner } from "@/lib/liner";
import { normalizeLogin, SEASON } from "@/lib/season";

async function publicStats(login: string) {
  const record = await loadRecord(login).catch(() => null);
  return record ? statsForViewer(record, null) : null;
}

export async function generateMetadata({ params }: PageProps<"/u/[login]">): Promise<Metadata> {
  const login = normalizeLogin((await params).login);
  if (!login) return { title: "No such record" };
  const stats = await publicStats(login);
  const canonical = `/@${login}`;
  if (!stats) {
    return {
      title: `@${login}`,
      description: `Press @${login}'s ${SEASON} on GitHub into a song.`,
      alternates: { canonical },
    };
  }
  const meta = liner(stats);
  return {
    title: `${meta.title} by @${login}`,
    description: `${meta.genre.label} in ${meta.score.keyName}, ${meta.score.bpm} BPM, pressed from ${stats.totals.contributions.toLocaleString("en-US")} contributions in ${SEASON}.`,
    alternates: { canonical },
    openGraph: { url: canonical },
  };
}

export default function Page({ params }: PageProps<"/u/[login]">) {
  return (
    <Suspense fallback={<Masthead />}>
      <Loader params={params} />
    </Suspense>
  );
}

async function Loader({ params }: { params: PageProps<"/u/[login]">["params"] }) {
  const login = normalizeLogin((await params).login);
  if (!login) notFound();
  const initial = await publicStats(login);
  return (
    <>
      <Masthead redirectTo={`/@${login}`} />
      <AlbumView
        login={login}
        initial={initial}
        signIn={
          <SignInButton
            redirectTo={`/@${login}`}
            label="Sign in with GitHub"
            className="condensed cursor-pointer rounded-full bg-paper px-5 py-2 text-[1.15rem] text-ink"
          />
        }
      />
    </>
  );
}

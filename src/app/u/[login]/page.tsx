import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { currentSession } from "@/auth";
import { connection } from "next/server";
import { Suspense } from "react";
import { SignInButton } from "@/components/masthead";
import { AlbumView } from "@/components/album/album-view";
import { hasLiked, isFresh, getRecord, statsForViewer } from "@/lib/album";
import type { Failure, Payload } from "@/components/album/album-view";
import { liner } from "@/lib/liner";
import { normalizeLogin, SEASON } from "@/lib/season";

async function publicStats(login: string) {
  await connection();
  const record = await getRecord(login).catch(() => null);
  return record ? statsForViewer(record, null) : null;
}

export async function generateMetadata({
  params,
}: PageProps<"/u/[login]">): Promise<Metadata> {
  const login = normalizeLogin((await params).login);
  if (!login) return { title: "No such record" };
  const stats = await publicStats(login);
  const canonical = `/@${login}`;
  if (!stats) {
    const title = `@${login}'s ${SEASON}, spinning on vinyl`;
    const description = `Turn @${login}'s ${SEASON} on GitHub into a song, a persona and a shareable card.`;
    return {
      title: { absolute: `${title} on commitFM` },
      description,
      alternates: { canonical },
      openGraph: { title, description, url: canonical, type: "website", siteName: "commitFM" },
      twitter: { card: "summary_large_image", title, description },
    };
  }
  const meta = liner(stats);
  const title = `${meta.persona.name}: @${login}'s ${SEASON} on commitFM`;
  const description = `${meta.persona.tagline}. ${stats.totals.contributions.toLocaleString("en-US")} contributions, a ${stats.streak.longest}-day streak, and it sounds like ${meta.genre.label} at ${meta.score.bpm} BPM. ${meta.power.tier}.`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical },
    openGraph: { title, description, url: canonical, type: "website", siteName: "commitFM" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default function Page({ params }: PageProps<"/u/[login]">) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-bg" />}>
      <Loader params={params} />
    </Suspense>
  );
}

async function Loader({
  params,
}: {
  params: PageProps<"/u/[login]">["params"];
}) {
  const login = normalizeLogin((await params).login);
  if (!login) notFound();
  await connection();
  const [record, session] = await Promise.all([getRecord(login).catch(() => null), currentSession()]);
  const viewer = session?.login ?? null;
  const stats = record ? statsForViewer(record, viewer) : null;
  const ownerNeedsOwnCopy = viewer === login && !record?.ownerStats;
  const initialData: Payload | null =
    record && stats && isFresh(stats) && !ownerNeedsOwnCopy
      ? {
          stats,
          visibility: record.visibility,
          likes: record.likes,
          plays: record.plays,
          isOwner: viewer === login,
          viewerLogin: viewer,
          liked: record.visibility === "wall" && viewer ? await hasLiked(login, viewer).catch(() => false) : false,
        }
      : null;
  const initialFailure: Failure | null =
    record?.visibility === "hidden" && viewer !== login
      ? { error: "hidden", message: "This record is private. Only its owner can play it." }
      : null;
  return (
    <AlbumView
      login={login}
      initial={stats}
      initialData={initialData}
      initialFailure={initialFailure}
      viewer={viewer}
      signIn={
        <SignInButton
          redirectTo={`/@${login}`}
          label="sign-in"
          className="cursor-pointer text-str hover:underline"
        />
      }
    />
  );
}

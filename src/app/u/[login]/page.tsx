import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { currentSession } from "@/auth";
import { connection } from "next/server";
import { Suspense } from "react";
import { SignInButton } from "@/components/masthead";
import { AlbumView, RecordFallback } from "@/components/album/album-view";
import { hasLiked, isFresh, getRecord, statsForViewer } from "@/lib/album";
import type { Failure, Payload } from "@/components/album/album-view";
import { liner } from "@/lib/liner";
import { normalizeLogin, SEASON, SITE_URL } from "@/lib/season";
import { JsonLd } from "@/components/json-ld";
import type { AlbumStats } from "@/lib/types";

async function publicRecord(login: string) {
  await connection();
  return getRecord(login).catch(() => null);
}

const hidden = { index: false, follow: true };

function describe(login: string, stats: AlbumStats, meta: ReturnType<typeof liner>) {
  return `${meta.persona.tagline}. ${stats.totals.contributions.toLocaleString("en-US")} contributions, a ${stats.streak.longest}-day streak, and it sounds like ${meta.genre.label} at ${meta.score.bpm} BPM. ${meta.power.tier}.`;
}

export async function generateMetadata({
  params,
}: PageProps<"/u/[login]">): Promise<Metadata> {
  const login = normalizeLogin((await params).login);
  if (!login) return { title: "No such record", robots: hidden };
  const record = await publicRecord(login);
  const stats = record ? statsForViewer(record, null) : null;
  const indexing = record?.visibility === "wall" ? {} : { robots: hidden };
  const canonical = `/@${login}`;
  if (!stats) {
    const title = `@${login}'s GitHub ${SEASON} as a record`;
    const description = `Turn @${login}'s ${SEASON} on GitHub into a song, a persona and a shareable card.`;
    return {
      title: { absolute: `${title} | commitFM` },
      description,
      ...indexing,
      alternates: { canonical },
      openGraph: { title, description, url: canonical, type: "website", siteName: "commitFM" },
      twitter: { card: "summary_large_image", title, description },
    };
  }
  const meta = liner(stats);
  const title = `@${login}'s GitHub ${SEASON}: ${meta.persona.name}`;
  const description = describe(login, stats, meta);
  const images = [{ url: `/api/card/${login}?format=wide`, width: 1200, height: 630, alt: `${meta.persona.name}, @${login}'s ${SEASON} on commitFM` }];
  return {
    title: { absolute: `${title} | commitFM` },
    description,
    ...indexing,
    alternates: { canonical },
    openGraph: { title, description, url: canonical, type: "music.album", siteName: "commitFM", images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

const iso = (seconds: number) => {
  const s = Math.round(seconds);
  return `PT${Math.floor(s / 60)}M${s % 60}S`;
};

function albumLd(login: string, stats: AlbumStats) {
  const meta = liner(stats);
  const url = `${SITE_URL}/@${login}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "MusicAlbum",
        name: meta.persona.name,
        url,
        description: describe(login, stats, meta),
        image: `${SITE_URL}/api/card/${login}?format=wide`,
        genre: meta.genre.label,
        datePublished: String(stats.year),
        numTracks: meta.tracks.length,
        byArtist: {
          "@type": "Person",
          name: stats.name ?? login,
          alternateName: `@${login}`,
          url: `https://github.com/${login}`,
          ...(stats.avatarUrl ? { image: stats.avatarUrl } : {}),
        },
        track: meta.tracks.map((t, i) => ({
          "@type": "MusicRecording",
          position: i + 1,
          name: t.title,
          duration: iso((t.endBar - t.startBar) * meta.score.barSeconds),
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "commitFM", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "The wall", item: `${SITE_URL}/wall` },
          { "@type": "ListItem", position: 3, name: `@${login}`, item: url },
        ],
      },
    ],
  };
}

export default function Page({ params }: PageProps<"/u/[login]">) {
  return (
    <Suspense fallback={<RecordFallback />}>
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
  const listed = record?.visibility === "wall" ? statsForViewer(record, null) : null;
  return (
    <>
      {listed ? <JsonLd data={albumLd(login, listed)} /> : null}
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
    </>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { currentSession } from "@/auth";
import { LandingIDE } from "@/components/ide/landing";
import { SignInButton } from "@/components/masthead";
import { JsonLd } from "@/components/json-ld";
import { SITE_URL } from "@/lib/season";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: { url: "/", siteName: "commitFM", type: "website", locale: "en_US" },
};

const maker = { "@type": "Person", name: "Vageesh", url: "https://www.vageesh.in", sameAs: ["https://github.com/cryskram"] };

const site = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", "@id": `${SITE_URL}/#site`, name: "commitFM", url: SITE_URL, inLanguage: "en", publisher: maker },
    {
      "@type": "WebApplication",
      name: "commitFM",
      url: SITE_URL,
      description: "Turns a GitHub year in review into a playable song, a persona, a tracklist and a shareable card.",
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Any",
      browserRequirements: "Requires JavaScript and the Web Audio API",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      isPartOf: { "@id": `${SITE_URL}/#site` },
      creator: maker,
    },
  ],
};

export default function Home() {
  return (
    <>
      <JsonLd data={site} />
      <Suspense fallback={<LandingIDE viewer={undefined} signIn={<SignIn />} />}>
        <WithSession />
      </Suspense>
    </>
  );
}

async function WithSession() {
  const session = await currentSession();
  return <LandingIDE viewer={session?.login ?? null} signIn={<SignIn />} />;
}

function SignIn() {
  return <SignInButton redirectTo="/" label="sign-in" className="cursor-pointer text-str hover:underline" />;
}

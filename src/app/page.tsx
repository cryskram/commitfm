import type { Metadata } from "next";
import { Suspense } from "react";
import { currentSession } from "@/auth";
import { LandingIDE } from "@/components/ide/landing";
import { SignInButton } from "@/components/masthead";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return (
    <Suspense fallback={<LandingIDE viewer={undefined} signIn={<SignIn />} />}>
      <WithSession />
    </Suspense>
  );
}

async function WithSession() {
  const session = await currentSession();
  return <LandingIDE viewer={session?.login ?? null} signIn={<SignIn />} />;
}

function SignIn() {
  return <SignInButton redirectTo="/" label="sign-in" className="cursor-pointer text-str hover:underline" />;
}

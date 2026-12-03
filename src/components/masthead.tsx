import Link from "next/link";
import { Suspense } from "react";
import { currentSession, signIn, signOut } from "@/auth";

export function Masthead({ redirectTo = "/" }: { redirectTo?: string }) {
  return (
    <header className="mx-auto flex max-w-6xl items-baseline justify-between gap-4 px-4 pt-5 whitespace-nowrap sm:px-8">
      <Link href="/" className="deck-type flex items-center gap-2 text-[1.05rem] sm:text-[1.35rem]">
        <span aria-hidden className="inline-block size-2.5 rounded-full bg-rec shadow-[0_0_8px_2px_rgb(255_77_61/0.6)]" />
        commitFM
      </Link>
      <nav className="flex items-baseline gap-4 text-[0.98rem] sm:gap-7 sm:text-[1.05rem]">
        <Link href="/wall" className="link">
          The wall
        </Link>
        <Suspense fallback={<span className="invisible">Sign in</span>}>
          <Account redirectTo={redirectTo} />
        </Suspense>
      </nav>
    </header>
  );
}

async function Account({ redirectTo }: { redirectTo: string }) {
  const session = await currentSession();
  if (session?.login) {
    return (
      <span className="flex items-baseline gap-5">
        <Link href={`/@${session.login}`} className="link">
          Your tape
        </Link>
        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/" });
          }}
        >
          <button className="link cursor-pointer">Sign out</button>
        </form>
      </span>
    );
  }
  return <SignInButton redirectTo={redirectTo} className="link cursor-pointer" label="Sign in" />;
}

export function SignInButton({ redirectTo, className, label }: { redirectTo: string; className?: string; label: string }) {
  return (
    <form
      action={async () => {
        "use server";
        await signIn("github", { redirectTo });
      }}
    >
      <button className={className}>{label}</button>
    </form>
  );
}

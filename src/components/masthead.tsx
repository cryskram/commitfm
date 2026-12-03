import Link from "next/link";
import { Suspense } from "react";
import { currentSession, signIn, signOut } from "@/auth";

export function Masthead({ redirectTo = "/" }: { redirectTo?: string }) {
  return (
    <header className="mx-auto flex max-w-6xl items-baseline justify-between gap-4 px-4 pt-5 whitespace-nowrap sm:px-8">
      <Link href="/" className="display text-[1.35rem] sm:text-[2rem]">
        commitFM
      </Link>
      <nav className="flex items-baseline gap-4 text-[0.95rem] sm:gap-7 sm:text-base">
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
          Your record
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

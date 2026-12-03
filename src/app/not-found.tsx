import Link from "next/link";
import { Masthead } from "@/components/masthead";

export default function NotFound() {
  return (
    <>
      <Masthead />
      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-8">
        <h1 className="headline text-[clamp(2.4rem,8vw,4.6rem)]">Side C does not exist</h1>
        <p className="mt-5 text-[1.25rem]">This page was never recorded. Check the address, or start from a username.</p>
        <Link href="/" className="mt-8 key deck-type inline-block cursor-pointer rounded-[6px] px-5 py-3 text-[0.78rem]">
          Make a tape
        </Link>
      </main>
    </>
  );
}

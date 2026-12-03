import Link from "next/link";
import { Masthead } from "@/components/masthead";

export default function NotFound() {
  return (
    <>
      <Masthead />
      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-8">
        <h1 className="display text-[clamp(2.6rem,9vw,5rem)]">Side C does not exist</h1>
        <p className="mt-5 text-[1.25rem]">This page was never pressed. Check the address, or start from a username.</p>
        <Link href="/" className="condensed mt-8 inline-block rounded-full bg-paper px-5 py-2 text-[1.15rem] text-ink">
          Press a record
        </Link>
      </main>
    </>
  );
}

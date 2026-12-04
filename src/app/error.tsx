"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-dvh flex-col bg-bg px-4 py-12 text-[0.95rem] sm:px-8">
      <div className="mx-auto w-full max-w-3xl">
        <p>
          <span className="text-kw">$ </span>commitfm spin
        </p>
        <p className="mt-1 text-err">
          panic: the record skipped{error.digest ? ` (ref ${error.digest})` : ""}
        </p>
        <h1 className="wide mt-8 text-[clamp(2.2rem,7vw,4rem)]">Something broke</h1>
        <p className="mt-3 text-dim">That one is on us. Try again, or head back and spin another record.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" onClick={reset} className="cursor-pointer rounded bg-kw px-3 py-1.5 font-bold text-bg">
            ↻ try again
          </button>
          <Link href="/" className="rounded border border-line px-3 py-1.5 hover:border-kw">
            home
          </Link>
        </div>
      </div>
    </div>
  );
}

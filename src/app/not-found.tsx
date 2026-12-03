import Link from "next/link";
import { StatusBar, TitleBar } from "@/components/ide/chrome";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col">
      <TitleBar path="~/records/404" />
      <main className="scanline flex-1 bg-bg px-4 py-12 sm:px-8">
        <div className="mx-auto max-w-3xl text-[0.95rem]">
          <p>
            <span className="text-kw">$ </span>cat side-c.ascii
          </p>
          <p className="mt-1 text-err">cat: side-c.ascii: No such file or directory</p>
          <h1 className="wide mt-8 text-[clamp(2.4rem,8vw,4.6rem)]">404</h1>
          <p className="mt-3 text-dim">This page was never pressed. Check the address, or start from a username.</p>
          <Link href="/" className="mt-6 inline-block rounded bg-kw px-3 py-1.5 font-bold text-bg">
            ↵ press a record
          </Link>
        </div>
      </main>
      <StatusBar left={<span>✗ not found</span>} right={<span>⌘K on any record page</span>} />
    </div>
  );
}

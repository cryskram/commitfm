import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/icon";

export function TitleBar({ path, onPalette, right }: { path: string; onPalette?: () => void; right?: ReactNode }) {
  return (
    <header className="flex h-12 items-center gap-3 border-b border-line bg-panel px-3 text-[0.8rem] sm:h-11 sm:px-4">
      <span className="flex gap-1.5" aria-hidden>
        <span className="size-3 rounded-full bg-[#ff5f57]" />
        <span className="size-3 rounded-full bg-[#febc2e]" />
        <span className="size-3 rounded-full bg-[#28c840]" />
      </span>
      <Link href="/" className="ml-1 font-bold text-fg">
        commit<span className="text-kw">FM</span>
      </Link>
      <span className="hidden truncate text-dim md:inline">— {path}</span>
      <span className="ml-auto flex shrink-0 items-center gap-3 sm:gap-4">
        {onPalette && (
          <button
            type="button"
            onClick={onPalette}
            aria-label="Open commands"
            className="flex h-8 cursor-pointer items-center gap-2 rounded border border-line bg-bg px-2.5 text-dim hover:text-fg"
          >
            <span className="hidden sm:inline">Search commands</span> <kbd className="text-[0.75rem]">⌘K</kbd>
          </button>
        )}
        <Link href="/wall" className="text-dim hover:text-fg">
          the-wall
        </Link>
        <a
          href="https://github.com/cryskram/commitFM"
          target="_blank"
          rel="noopener"
          aria-label="Source code on GitHub"
          className="flex items-center gap-1.5 text-dim hover:text-fg"
        >
          <Icon name="github" />
          <span className="hidden sm:inline">source</span>
        </a>
        {right}
      </span>
    </header>
  );
}

export function StatusBar({ left, right }: { left: ReactNode; right: ReactNode }) {
  return (
    <footer className="flex h-7 items-center justify-between gap-4 overflow-hidden border-t border-line bg-panel px-3 text-[0.72rem] whitespace-nowrap text-dim">
      <span className="flex items-center gap-4 overflow-hidden">
        <span aria-hidden className="size-2 rounded-full bg-accent" />
        {left}
      </span>
      <span className="flex items-center gap-4">{right}</span>
    </footer>
  );
}

export function Tab({ name, active, onClick, dot }: { name: string; active: boolean; onClick?: () => void; dot?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex h-9 shrink-0 cursor-pointer items-center gap-2 border-r border-line px-4 text-[0.8rem] ${
        active ? "border-t-2 border-t-kw bg-bg text-fg" : "bg-panel text-dim hover:text-fg"
      }`}
    >
      {dot && <span className="size-2 rounded-full" style={{ background: dot }} />}
      {name}
    </button>
  );
}

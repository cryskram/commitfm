"use client";

import { useEffect, useMemo, useRef, useState } from "react";

export type Command = { id: string; title: string; hint?: string; run: (arg: string) => void; takesArg?: boolean };

export function CommandPalette({ open, onClose, commands }: { open: boolean; onClose: () => void; commands: Command[] }) {
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) setTimeout(() => input.current?.focus(), 0);
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    const [head] = q.split(/\s+/);
    return commands.filter((c) => c.title.toLowerCase().includes(q) || (c.takesArg && c.id.startsWith(head)));
  }, [commands, query]);

  if (!open) return null;

  const run = (c: Command) => {
    const arg = query.trim().split(/\s+/).slice(1).join(" ");
    onClose();
    setQuery("");
    c.run(arg);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-[12vh]" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-label="Command palette"
        className="pane w-full max-w-xl overflow-hidden rounded-lg shadow-[0_30px_80px_-20px_rgb(0_0_0/0.9)]"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-line px-4 py-3">
          <span className="text-kw">›</span>
          <input
            ref={input}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setIndex((i) => Math.min(results.length - 1, i + 1));
              }
              if (e.key === "ArrowUp") {
                e.preventDefault();
                setIndex((i) => Math.max(0, i - 1));
              }
              if (e.key === "Enter" && results[index]) run(results[index]);
            }}
            placeholder="spin torvalds, open the wall, sign in…"
            className="field text-fg placeholder:text-dim"
            aria-label="Command"
          />
          <kbd className="rounded border border-line px-1.5 text-[0.7rem] text-dim">esc</kbd>
        </div>
        <ul role="listbox" className="max-h-[50vh] overflow-y-auto py-1">
          {results.map((c, i) => (
            <li key={c.id} role="option" aria-selected={i === index}>
              <button
                type="button"
                onMouseEnter={() => setIndex(i)}
                onClick={() => run(c)}
                className={`flex w-full items-center justify-between gap-4 px-4 py-2 text-left ${i === index ? "bg-panel-2 text-fg" : "text-dim"}`}
              >
                <span>{c.title}</span>
                {c.hint && <span className="text-[0.75rem] text-dim">{c.hint}</span>}
              </button>
            </li>
          ))}
          {results.length === 0 && <li className="px-4 py-3 text-dim">No command matches. Try “spin &lt;username&gt;”.</li>}
        </ul>
      </div>
    </div>
  );
}

export function usePaletteShortcut(setOpen: (v: boolean) => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOpen]);
}

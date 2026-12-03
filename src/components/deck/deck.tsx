import type { ReactNode } from "react";

export function Deck({
  cassette,
  meters,
  display,
  controls,
  model = "CF-2026",
}: {
  cassette: ReactNode;
  meters: ReactNode;
  display: ReactNode;
  controls: ReactNode;
  model?: string;
}) {
  return (
    <div className="brushed rounded-[14px] p-3 sm:p-5">
      <div className="flex items-baseline justify-between gap-3 px-1 pb-3">
        <span className="deck-type text-[1.05rem] sm:text-[1.3rem]">commitFM</span>
        <span className="deck-type hidden text-[0.7rem] opacity-70 sm:inline">Stereo cassette deck</span>
        <span className="deck-type flex items-center gap-2 text-[0.7rem] opacity-80">
          {model}
          <span className="inline-block size-2.5 rounded-full bg-amber shadow-[0_0_8px_2px_rgb(255_180_58/0.7)]" />
        </span>
      </div>
      <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="smoked rounded-[10px] p-3 sm:p-5">{cassette}</div>
        <div className="grid content-start gap-3">
          <div className="smoked grid grid-cols-2 gap-2 rounded-[8px] p-2 lg:grid-cols-1 lg:gap-3 lg:p-3">{meters}</div>
          <div className="smoked rounded-[8px] px-3 py-2.5">{display}</div>
        </div>
      </div>
      <div className="mt-4">{controls}</div>
    </div>
  );
}

export function Key({
  children,
  onClick,
  label,
  pressed,
  tone = "plain",
  disabled,
  type = "button",
  form,
  wide,
}: {
  children: ReactNode;
  onClick?: () => void;
  label: string;
  pressed?: boolean;
  tone?: "plain" | "rec";
  disabled?: boolean;
  type?: "button" | "submit";
  form?: string;
  wide?: boolean;
}) {
  return (
    <button
      type={type}
      form={form}
      onClick={onClick}
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      title={label}
      className={`key flex h-12 min-w-0 ${wide ? "flex-[3]" : "flex-1"} cursor-pointer items-center justify-center rounded-[6px] disabled:cursor-default disabled:opacity-60`}
    >
      <span className={`flex items-center gap-2 ${tone === "rec" ? "text-rec" : ""}`}>{children}</span>
    </button>
  );
}

export const Icons = {
  rewind: (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path d="M11 6 3 12l8 6zM21 6l-8 6 8 6z" fill="currentColor" />
    </svg>
  ),
  play: (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path d="M7 5v14l12-7z" fill="currentColor" />
    </svg>
  ),
  pause: (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path d="M6 5h4v14H6zM14 5h4v14h-4z" fill="currentColor" />
    </svg>
  ),
  stop: (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path d="M6 6h12v12H6z" fill="currentColor" />
    </svg>
  ),
  forward: (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path d="m13 6 8 6-8 6zM3 6l8 6-8 6z" fill="currentColor" />
    </svg>
  ),
  rec: (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <circle cx="12" cy="12" r="6" fill="currentColor" />
    </svg>
  ),
};

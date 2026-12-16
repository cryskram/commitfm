const PATHS = {
  play: "M4.5 2.5v11l9-5.5z",
  pause: "M4 2.5h3v11H4zM9 2.5h3v11H9z",
  stop: "M3.5 3.5h9v9h-9z",
  prev: "M3 3h2v10H3zM13 3v10L6 8z",
  next: "M11 3h2v10h-2zM3 3v10l7-5z",
  share: "M8 1.5l4 4H9.25v5h-2.5v-5H4zM2.5 10h2v3h7v-3h2v5h-11z",
  dot: "M8 4a4 4 0 1 1 0 8a4 4 0 0 1 0-8z",
};

export function Icon({ name, className = "" }: { name: keyof typeof PATHS; className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={`inline-block h-[0.9em] w-[0.9em] shrink-0 fill-current ${className}`}>
      <path d={PATHS[name]} />
    </svg>
  );
}

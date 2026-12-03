export function PressBar({ label, done = false }: { label: string; done?: boolean }) {
  return (
    <div role="progressbar" aria-label={label} aria-busy={!done} className="w-full">
      <div className="pressbar" data-done={done}>
        <span />
      </div>
      <p className="mt-1.5 text-[0.75rem] text-dim">{label}</p>
    </div>
  );
}

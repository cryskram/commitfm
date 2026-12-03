import { memo } from "react";

type Props = { calendar: number[]; activeBar: number; activeStep: number };

const Cells = memo(function Cells({ calendar }: { calendar: number[] }) {
  const weeks = Math.floor(calendar.length / 7);
  const max = Math.max(1, ...calendar);
  return (
    <>
      {Array.from({ length: weeks }, (_, w) => (
        <div key={w} className="grid grid-rows-7 gap-[2px]">
          {Array.from({ length: 7 }, (_, d) => {
            const v = calendar[w * 7 + d];
            const future = v === undefined || v < 0;
            return (
              <span
                key={d}
                className="block aspect-square rounded-[1px]"
                style={
                  future
                    ? { boxShadow: "inset 0 0 0 1px var(--color-line)" }
                    : v === 0
                      ? { background: "var(--color-panel-2)" }
                      : { background: "var(--accent)", opacity: 0.3 + 0.7 * Math.sqrt(v / max) }
                }
              />
            );
          })}
        </div>
      ))}
    </>
  );
});

export function Sequencer({ calendar, activeBar, activeStep }: Props) {
  const weeks = Math.floor(calendar.length / 7);
  return (
    <div className="relative" aria-label="Contribution graph used as the drum pattern" role="img">
      <div className="grid gap-[2px]" style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` }}>
        <Cells calendar={calendar} />
      </div>
      {activeBar >= 0 && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 bg-fg/[0.06]"
          style={{ left: `${(activeBar / weeks) * 100}%`, width: `${100 / weeks}%` }}
        >
          {activeStep >= 0 && activeStep < 7 && (
            <span
              className="absolute inset-x-0 block rounded-[2px] bg-white shadow-[0_0_10px_2px_var(--accent)]"
              style={{ top: `${(activeStep / 7) * 100}%`, height: `calc(${100 / 7}% - 2px)` }}
            />
          )}
        </div>
      )}
    </div>
  );
}

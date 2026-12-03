import { memo } from "react";

type Props = { calendar: number[]; activeBar: number; activeStep: number };

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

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
                    ? { boxShadow: "inset 0 0 0 1px color-mix(in srgb, var(--paper) 25%, transparent)" }
                    : v === 0
                      ? { background: "rgb(0 0 0 / 0.28)" }
                      : { background: "var(--spot)", opacity: 0.25 + 0.75 * Math.sqrt(v / max) }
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
    <figure>
      <div className="relative">
        <div className="grid gap-[2px]" style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` }}>
          <Cells calendar={calendar} />
        </div>
        {activeBar >= 0 && (
          <div
            aria-hidden
            className="pointer-events-none absolute -inset-y-1 rounded-[2px] outline-2 outline-paper"
            style={{ left: `calc(${(activeBar / weeks) * 100}% - 1px)`, width: `calc(${100 / weeks}% + 1px)` }}
          >
            {activeStep >= 0 && activeStep < 7 && (
              <span
                className="absolute inset-x-0 block bg-paper"
                style={{ top: `calc(${(activeStep / 7) * 100}% + 4px)`, height: `calc(${100 / 7}% - 2px)` }}
              />
            )}
          </div>
        )}
      </div>
      <figcaption className="mt-3 text-base opacity-85">
        Your contribution graph is the drum pattern. Each column is a bar, each square a hit, top row {DAYS[0]} to
        bottom row {DAYS[6]}.
      </figcaption>
    </figure>
  );
}

import { memo } from "react";

type Props = { calendar: number[]; activeBar: number; activeStep: number };

const Cells = memo(function Cells({ calendar }: { calendar: number[] }) {
  const weeks = Math.floor(calendar.length / 7);
  const max = Math.max(1, ...calendar);
  return (
    <>
      {Array.from({ length: weeks }, (_, w) => (
        <div key={w} className="grid grid-rows-7 gap-[3px]">
          {Array.from({ length: 7 }, (_, d) => {
            const v = calendar[w * 7 + d];
            const future = v === undefined || v < 0;
            const level = future || v === 0 ? 0 : Math.sqrt(v / max);
            return (
              <span
                key={d}
                className="block aspect-square rounded-full"
                style={
                  future
                    ? { boxShadow: "inset 0 0 0 1px rgb(255 180 58 / 0.18)" }
                    : level === 0
                      ? { background: "rgb(255 180 58 / 0.1)" }
                      : {
                          background: "var(--color-amber)",
                          opacity: 0.3 + 0.7 * level,
                          boxShadow: level > 0.6 ? "0 0 6px rgb(255 180 58 / 0.7)" : undefined,
                        }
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
      <div className="smoked rounded-[10px] p-3 sm:p-5">
        <div className="relative">
          <div className="grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` }}>
            <Cells calendar={calendar} />
          </div>
          {activeBar >= 0 && (
            <div
              aria-hidden
              className="pointer-events-none absolute -inset-y-1.5 rounded-full bg-white/15 shadow-[0_0_12px_rgb(255_220_150/0.5)]"
              style={{ left: `calc(${(activeBar / weeks) * 100}% - 1px)`, width: `calc(${100 / weeks}% - 1px)` }}
            >
              {activeStep >= 0 && activeStep < 7 && (
                <span
                  className="absolute inset-x-0 block rounded-full bg-[#fff2d6] shadow-[0_0_10px_3px_rgb(255_220_150/0.8)]"
                  style={{ top: `calc(${(activeStep / 7) * 100}% + 6px)`, height: `calc(${100 / 7}% - 3px)` }}
                />
              )}
            </div>
          )}
        </div>
      </div>
      <figcaption className="mt-3 max-w-[44rem] text-[1rem] opacity-80">
        Your contribution graph is the drum pattern. Each column is one week, each light one day, Sunday at the top.
      </figcaption>
    </figure>
  );
}

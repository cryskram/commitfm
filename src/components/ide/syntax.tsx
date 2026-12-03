import type { ReactNode } from "react";

export const K = ({ children }: { children: ReactNode }) => <span className="text-kw">{children}</span>;
export const S = ({ children }: { children: ReactNode }) => <span className="text-str">{children}</span>;
export const N = ({ children }: { children: ReactNode }) => <span className="text-num">{children}</span>;
export const F = ({ children }: { children: ReactNode }) => <span className="text-fn">{children}</span>;
export const T = ({ children }: { children: ReactNode }) => <span className="text-type">{children}</span>;
export const C = ({ children }: { children: ReactNode }) => <span className="text-dim italic">{children}</span>;

export function Code({ lines, start = 1 }: { lines: ReactNode[]; start?: number }) {
  return (
    <pre className="overflow-x-auto text-[0.8rem] leading-[1.75]">
      {lines.map((line, i) => (
        <div key={i} className="grid grid-cols-[2.4rem_1fr]">
          <span className="pr-3 text-right text-dim/60 select-none">{start + i}</span>
          <code className="whitespace-pre">{line}</code>
        </div>
      ))}
    </pre>
  );
}

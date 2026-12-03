import type { ReactNode } from "react";
import type { AlbumStats } from "@/lib/types";
import { peakHour } from "@/lib/sound/score";

const n = (v: number) => v.toLocaleString("en-US");

const day = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });

const hh = (h: number) => `${String(h).padStart(2, "0")}:00`;

function Note({ title, children, wide }: { title: string; children: ReactNode; wide?: boolean }) {
  return (
    <section className={`border-t border-white/15 pt-5 ${wide ? "md:col-span-2" : ""}`}>
      <h3 className="deck-type text-[0.8rem] text-amber">{title}</h3>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Big({ children }: { children: ReactNode }) {
  return <p className="led text-[clamp(2.2rem,5vw,3.2rem)] leading-none [overflow-wrap:anywhere]">{children}</p>;
}

export function LinerNotes({ stats, shift }: { stats: AlbumStats; shift: string }) {
  const peak = peakHour(stats.hours);
  const maxHour = Math.max(1, ...stats.hours);
  const maxRepo = Math.max(1, ...stats.repos.map((r) => r.commits));
  const quiet = stats.totals.contributions === 0;

  return (
    <div className="grid gap-x-12 gap-y-14 md:grid-cols-2">
      <Note title="Heavy rotation">
        {stats.languages.length === 0 ? (
          <p>No languages on record this year. A purely conceptual mixtape.</p>
        ) : (
          <ul className="space-y-3">
            {stats.languages.map((l, i) => (
              <li key={l.name}>
                <div className="flex items-baseline justify-between gap-4">
                  <span className={i === 0 ? "headline text-[1.45rem]" : "text-[1.15rem]"}>{l.name}</span>
                  <span className="tabular-nums">{Math.round(l.share * 100)}%</span>
                </div>
                <div className="mt-1 h-2 bg-white/10">
                  <div className="h-full bg-amber" style={{ width: `${Math.max(2, l.share * 100)}%`, opacity: 1 - i * 0.12 }} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Note>

      <Note title="Studio hours">
        {peak === null ? (
          <p>We could not hear any timestamps. Either your repos are private or you commit in a soundproof room.</p>
        ) : (
          <>
            <Big>{hh(peak)}</Big>
            <p className="mt-2">
              {shift}. Your commits peak around {hh(peak)} in {stats.timeZone.replace(/_/g, " ")}.
            </p>
            <div className="mt-5 flex h-20 items-end gap-[3px]" aria-hidden>
              {stats.hours.map((v, h) => (
                <span
                  key={h}
                  className={h === peak ? "flex-1 bg-[#fff2d6] shadow-[0_0_8px_rgb(255_220_150/0.7)]" : "flex-1 bg-amber"}
                  style={{ height: `${Math.max(3, (v / maxHour) * 100)}%`, opacity: h === peak ? 1 : 0.35 + 0.65 * (v / maxHour) }}
                />
              ))}
            </div>
            <div className="mt-1 flex justify-between text-sm opacity-80" aria-hidden>
              <span>00</span>
              <span>06</span>
              <span>12</span>
              <span>18</span>
              <span>23</span>
            </div>
          </>
        )}
      </Note>

      <Note title="Longest take">
        <Big>{stats.streak.longest === 1 ? "1 day" : `${n(stats.streak.longest)} days`}</Big>
        <p className="mt-2">
          {stats.streak.longest >= 2 && stats.streak.longestEnd
            ? `Your longest run of consecutive days with a contribution, wrapping on ${day(stats.streak.longestEnd)}.`
            : quiet
              ? "Nothing recorded this year. Silence is a valid artistic choice."
              : "You keep your sessions short. Very short."}
        </p>
        <p className="mt-2 opacity-85">
          You showed up on {n(stats.activeDays)} {stats.activeDays === 1 ? "day" : "days"} in total.
        </p>
      </Note>

      <Note title="Loudest day">
        {stats.busiestDay ? (
          <>
            <Big>{day(stats.busiestDay.date)}</Big>
            <p className="mt-2">
              {n(stats.busiestDay.count)} contributions in one day. The kick drum still remembers it.
            </p>
          </>
        ) : (
          <p>No loud days. Every day was a lullaby.</p>
        )}
      </Note>

      <Note title="Session musicians" wide>
        {stats.repos.length === 0 ? (
          <p>No public repos played on this tape.</p>
        ) : (
          <ol className="grid gap-x-10 gap-y-4 sm:grid-cols-2">
            {stats.repos.map((r, i) => (
              <li key={`${r.owner}/${r.name}/${i}`} className="grid grid-cols-[1.6rem_1fr] gap-x-2">
                <span className="led text-[1.1rem] opacity-70">{i + 1}</span>
                <div className="min-w-0">
                  <div className="flex items-baseline justify-between gap-3">
                    {r.isPrivate ? (
                      <span className="text-[1.15rem] italic">A private repo</span>
                    ) : (
                      <a className="link truncate text-[1.15rem]" href={`https://github.com/${r.owner}/${r.name}`}>
                        {r.owner}/{r.name}
                      </a>
                    )}
                    <span className="shrink-0 tabular-nums">{n(r.commits)}</span>
                  </div>
                  <div className="mt-1 h-1.5 bg-white/10">
                    <div className="h-full bg-amber" style={{ width: `${(r.commits / maxRepo) * 100}%` }} />
                  </div>
                  <p className="mt-1 text-base opacity-80">
                    {[r.language, r.stars > 0 ? `${n(r.stars)} ${r.stars === 1 ? "star" : "stars"}` : null]
                      .filter(Boolean)
                      .join(", ") || "No language detected"}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </Note>

      <Note title="Lyric sheet">
        {stats.sample.commits === 0 ? (
          <p>No public commit messages to read. The lyrics are instrumental.</p>
        ) : (
          <>
            {stats.sample.topWords.length > 0 && (
              <>
                <Big>{stats.sample.topWords[0][0]}</Big>
                <p className="mt-2">
                  Your most-used word in {n(stats.sample.commits)} commit messages, said {n(stats.sample.topWords[0][1])}{" "}
                  times.
                  {stats.sample.topWords.length > 1 &&
                    ` Also on repeat: ${stats.sample.topWords
                      .slice(1)
                      .map(([w]) => w)
                      .join(", ")}.`}
                </p>
              </>
            )}
            {stats.sample.shortest && (
              <p className="mt-4">
                Shortest message: <q className="font-led text-[0.95em]">{stats.sample.shortest}</q>
              </p>
            )}
          </>
        )}
      </Note>

      <Note title="Line count">
        {stats.sample.commits === 0 ? (
          <p>Nothing to count yet.</p>
        ) : (
          <>
            <Big>
              +{n(stats.sample.additions)} −{n(stats.sample.deletions)}
            </Big>
            <p className="mt-2">
              {stats.sample.deletions > stats.sample.additions
                ? "You deleted more than you wrote. The best code is no code, and you are living it."
                : stats.sample.deletions > stats.sample.additions * 0.6
                  ? "A healthy amount of deleting. Somebody refactors."
                  : "Mostly writing, rarely deleting. Future you has some reading to do."}{" "}
              Counted across {n(stats.sample.commits)} sampled commits.
            </p>
          </>
        )}
      </Note>

      <Note title="By the numbers" wide>
        <dl className="grid grid-cols-2 gap-x-8 gap-y-5 sm:grid-cols-3">
          {(
            [
              ["Contributions", stats.totals.contributions],
              ["Commits", stats.totals.commits],
              ["Pull requests", stats.totals.pullRequests],
              ["Code reviews", stats.totals.reviews],
              ["Issues", stats.totals.issues],
              ["Repos touched", stats.totals.repos],
            ] as const
          ).map(([label, value]) => (
            <div key={label}>
              <dt className="text-base opacity-85">{label}</dt>
              <dd className="led text-[2rem] leading-tight">{n(value)}</dd>
            </div>
          ))}
        </dl>
        {stats.source === "public" && (
          <p className="mt-6 text-base opacity-85">Public activity only. Private work is not included in this pressing.</p>
        )}
      </Note>
    </div>
  );
}

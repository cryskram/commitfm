# Contributing to commitFM

Thanks for wanting to make the records sound better. Bug fixes, new genres, better track titles and sharper personas are all welcome.

## Run it locally

Follow [Running locally](README.md#running-locally) in the README. You only need one variable, `GITHUB_TOKENS`: a [fine-grained token](https://github.com/settings/personal-access-tokens/new) with no extra permissions is enough. MongoDB, Redis and sign-in are optional; without them every record is built fresh and the wall stays empty.

This project uses Next.js 16 with Cache Components, which differs from older Next.js in places. When in doubt, read the guides bundled in `node_modules/next/dist/docs/`.

## Where things live

| Path | What it does |
| --- | --- |
| `src/lib/github.ts` | Fetches a year from the GitHub GraphQL API |
| `src/lib/stats.ts` | Turns the raw year into stats: calendar, hours, languages, streaks |
| `src/lib/genre.ts` | Top language → genre preset and label |
| `src/lib/sound/score.ts` | Stats → a deterministic score: tempo, key, sections, melody, loudness |
| `src/lib/sound/engine.ts` | Plays a score with Tone.js: instruments, grooves, mixing, WAV export |
| `src/lib/persona.ts` | Persona names and power tiers |
| `src/lib/liner.ts` | Tracklist titles, liner notes and credits |
| `src/lib/card.tsx` | The PNG share cards |
| `src/lib/album.ts` | Saving records, visibility, likes and the wall |
| `src/components/` | The IDE-style UI, the vinyl and the player |

## Good first contributions

- **A genre for your language.** Add it to `BY_LANGUAGE` in `src/lib/genre.ts` with a preset and a funny label.
- **Track titles.** Add to `TITLES` in `src/lib/liner.ts`.
- **Persona traits.** Add to the trait lists in `src/lib/persona.ts`.
- **Issues labelled `good first issue`.**

For bigger changes, like a new genre preset or a new instrument, open an issue first so we can agree on the sound before you build it.

## Rules that keep records fair and private

- **Same year, same song.** Everything in `score.ts` must be deterministic: use the seeded `rng`, never `Math.random()` or the current time.
- **Private stays private.** For private repositories, commitFM only ever stores contribution counts. Never store or show their code, names or commit messages.
- **Mind the GitHub quota.** Every new record costs about 2 GraphQL points from a shared token. Don't add queries without checking their cost with `rateLimit { cost }`.

## Before you open a pull request

```bash
npm run lint
npx tsc --noEmit
npm run build
```

All three must pass. There is no test suite yet. For audio changes, listen to a few records with different genres and activity levels (for example `torvalds`, `simonw` and an account with a quiet year) and say what you checked in the PR.

Keep pull requests small and focused, and match the style of the surrounding code: clear names over comments.

## Security

Please don't open public issues for security problems. Report them privately as described in [SECURITY.md](SECURITY.md).

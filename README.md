# CommitFM

Now playing: your commits.

commitFM presses a year on GitHub into a vinyl record you can play, scratch and share. The whole site is a developer workstation: type `commitfm press @username` in the terminal and your year comes back as a song, a tracklist, liner notes, credits and a shareable page at `commitfm.vercel.app/@username`.

## Features

- **A song from your year.** The track is generated in the browser from your GitHub activity. The same year always produces the same song.
- **An ASCII vinyl.** The record is a 3D vinyl drawn live in text characters taken from your own commit vocabulary. Each groove ring is a week, each arc a day. The playing week lights up, the disc pulses with the beat, and you can drag it to scratch through the song.
- **An IDE, not a slideshow.** Every record opens as a workbench: an explorer with your repos as files, editor tabs for `tracklist.md`, `languages.json`, `hours.log`, `stats.ts`, `lyrics.txt`, `credits.txt` and `share.sh`, and a live `now-playing.json` inspector.
- **A terminal that narrates the mix.** As the song plays, the terminal logs every week: how many commits it had and what that did to the music (`wk 38  86 commits → DROP: full band`). Type another username into it to jump to their record.
- **Keyboard first.** Space plays and pauses, `j`/`k` skip tracks, `/` jumps to the terminal, and ⌘K opens a command palette for everything else.
- **A tracklist.** The year is split into six tracks of two months each across side A and side B. Titles depend on how busy those months were.
- **Credits.** A deadpan back cover: produced by, featuring, recorded between, mastered with, and a parental advisory if your commit messages swear.
- **One accent per genre.** Every record is inked in a colour picked by its genre, so shared links look different at a glance.
- **Export to WAV.** Render the song to a WAV file.
- **Share.** Copy the link, post on X or LinkedIn, or paste a badge with a tiny ASCII vinyl into your GitHub profile README. Link previews get a generated card in the same style.
- **The wall.** Owners can put their record on a public leaderboard ranked by likes from signed-in listeners, with `--genre` filters and a sparkline of each year.
- **Your record, your call.** Anyone can press a record from public data. Signed-in owners choose who can listen in `settings.json`: only them, anyone with the link, or the link plus the wall.

## How the music is made

| Your data | What it controls |
| --- | --- |
| Contribution calendar | The drum pattern. Each week is a bar and each day is a hit. Busy weeks bring in the full band, quiet weeks drop to a breakdown, and the weeks that have not happened yet fade out as the outro. |
| Top language | Genre, instruments and tempo range. TypeScript is synthwave, Rust is techno, Python is lo-fi, C is chiptune, Go is minimal house, Java is elevator jazz, Shell is drum and bass, Nix is ambient. |
| Second and third languages | Extra layers (an arpeggio and bells), with volume set by each language's share. |
| Total contributions | Tempo within the genre's range. |
| Hours you commit | Key and mode. Night owls get a minor key, daytime coders a major one, people in between get dorian. |
| Username | The melody. Each letter is one note, and the key root is seeded from the name. |
| Weekend commits | Swing. |
| Commits starting with `fix` or marked `wip` | Distortion and glitchy stutters. |
| Stars | Reverb size, from bedroom to stadium. |
| Pull requests and reviews | Number of harmony voices. |

Everything is deterministic: no randomness, no AI audio model, and no audio rendered on the server. Playback runs on [Tone.js](https://tonejs.github.io/) in the listener's browser, so a traffic spike costs nothing in audio compute.

## Stack

- Next.js 16 (App Router, Cache Components) on Vercel
- GitHub GraphQL API, about 2 points per album
- Auth.js with GitHub OAuth, `read:user` scope only
- MongoDB Atlas for albums, visibility and likes
- Upstash Redis for caching, rate limits, likes and generation locks
- Tone.js for synthesis, `next/og` for share cards
- Tailwind CSS 4, JetBrains Mono and Martian Mono, and a canvas ASCII renderer for the vinyl

## Data and privacy

- Signed out, commitFM reads only public activity, the same numbers a GitHub profile already shows.
- Signed in, it asks for `read:user` and nothing more. That adds private contribution *counts* to the calendar. It never sees repo contents, never sees private repo names, and never gets write access.
- The page at `/@username` serves the public-only copy until the owner signs in and picks who can listen. Owners can hide their record completely.
- Records refresh every six hours. Owners can press a fresh copy at any time.

## Running locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

The only variable you need locally is `GITHUB_TOKENS`. Without MongoDB and Redis, the app still works but presses every record fresh and the wall stays empty.

### Environment variables

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public URL, used for share links and badges. Defaults to `https://commitfm.vercel.app`. |
| `AUTH_SECRET` | Auth.js secret. Generate with `npx auth secret`. |
| `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET` | GitHub OAuth app credentials. Callback URL: `https://commitfm.vercel.app/api/auth/callback/github`. |
| `GITHUB_TOKENS` | Comma-separated tokens used for signed-out lookups. Fine-grained tokens with no extra permissions are enough for public data. Each one adds 5,000 points an hour. |
| `MONGODB_URI`, `MONGODB_DB` | MongoDB Atlas connection string and database name. |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis REST credentials. |
| `HEALTH_KEY` | Secret for the health check endpoint. |

### Health check

`GET /api/health?key=<HEALTH_KEY>` pings MongoDB and Redis and returns their latency. Point an uptime monitor at it. Requests without the key get a 401.

## API

| Route | Method | What it does |
| --- | --- | --- |
| `/api/album/:login` | POST | Presses or returns the album for a user. Body: `{ timeZone, force }`. |
| `/api/album/:login/visibility` | POST | Owner only. Body: `{ visibility: "hidden" \| "link" \| "wall" }`. |
| `/api/album/:login/like` | POST | Signed-in users like or unlike an album on the wall. |
| `/api/album/:login/play` | POST | Counts a play. |
| `/api/badge/:login` | GET | SVG badge for a profile README. |

Not affiliated with GitHub or Spotify.

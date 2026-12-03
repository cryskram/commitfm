# CommitFM

Now playing: your commits.

commitFM turns a year on GitHub into a mixtape. Write a username on the tape and press play: you get a song generated from that year of commits, a tracklist, liner notes, credits and a shareable page at `commitfm.vercel.app/@username`.

## Features

- **A song from your year.** The track is generated in the browser from your GitHub activity. The same year always produces the same song.
- **A tape deck you can play.** Your tape loads into a stereo cassette deck: the reels spin and the tape winds across as the song plays, the VU needles follow the real audio level, and the amber display shows the track, time, tempo and key.
- **Your contribution graph is the drum pattern.** All 53 weeks light up on an amber dot-matrix display, with a playhead that moves through the year as the song plays.
- **A tracklist.** The year is split into six tracks of two months each, handwritten on side A and side B index cards. Titles depend on how busy those months were. Click a track to jump to it, or use the deck keys.
- **Liner notes.** Top languages, studio hours, longest streak, loudest day, top repos, the word you use most in commit messages, lines added and deleted, and totals.
- **Credits.** A deadpan back cover: produced by, featuring, recorded between, mastered with, and a parental advisory if your commit messages swear.
- **One label per genre.** Every tape gets a label stripe colour picked by its genre, so shared links look different at a glance.
- **Record to WAV.** The Rec key renders the song to a WAV file.
- **Share.** Copy the link, post on X or LinkedIn, or paste a badge into your GitHub profile README. Link previews get a generated card with your tape on it.
- **The wall.** Owners can put their tape on a public rack ranked by likes from signed-in listeners, with a filter per genre.
- **Your tape, your call.** Anyone can make a tape from public data. Signed-in owners choose who can listen: only them, anyone with the link, or the link plus the wall.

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
- Tailwind CSS 4, with Archivo, Michroma, Reenie Beanie and Share Tech Mono

## Data and privacy

- Signed out, commitFM reads only public activity, the same numbers a GitHub profile already shows.
- Signed in, it asks for `read:user` and nothing more. That adds private contribution *counts* to the calendar. It never sees repo contents, never sees private repo names, and never gets write access.
- The page at `/@username` serves the public-only copy until the owner signs in and picks who can listen. Owners can hide their tape completely.
- Tapes refresh every six hours. Owners can record again at any time.

## Running locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

The only variable you need locally is `GITHUB_TOKENS`. Without MongoDB and Redis, the app still works but records every tape fresh and the wall stays empty.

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

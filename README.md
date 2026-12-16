# CommitFM

Now playing: your commits.

commitFM turns a year on GitHub into a vinyl record you can play, scratch and share. The whole site is a developer workstation: type `commitfm spin @username` in the terminal and your year comes back as a song, a tracklist, liner notes, credits and a shareable page at `commitfm.vageesh.in/@username`.

## Features

- **A song from your year.** The track is generated in the browser from your GitHub activity. The same year always produces the same song.
- **A persona, not a stat.** Every record is named after who you were this year, built from all your metrics at once: when you commit (midnight, dawn, weekends), your rhythm (relentless, steady, bursty), your range (polyglot, prolific, starlit) and the kind of work you do (refactorer, firefighter, architect, gatekeeper, specialist…). You get names like *The Midnight Refactorer* or *The Starlit Gatekeeper*.
- **A music-tier level.** A score across volume, consistency, streak, collaboration and reach places your year from Demo Tape to Diamond Record.
- **A vinyl you can scratch.** Each groove ring is a week and each arc a day. The day being played glows, a tonearm follows the song through the year, and an outer ring of weekly bars pulses with the beat. Drag the record to scrub.
- **Credits on display.** `credits.txt` sits open next to the record, so the deadpan back-cover credits are the first thing you read.
- **An IDE, not a slideshow.** Every record opens as a workbench: an explorer with your repos as files and editor tabs for `tracklist.md`, `languages.json`, `hours.log`, `stats.ts`, `lyrics.txt`, `credits.txt` and `share.sh`. The heatmap under the record lights up the exact day that is playing.
- **A terminal that narrates the mix.** As the song plays, the terminal logs every week: how many commits it had and what that did to the music (`wk 38  86 commits → DROP: full band`). Type another username into it to jump to their record.
- **Keyboard first.** Space plays and pauses, `j`/`k` skip tracks, `/` jumps to the terminal, and ⌘K opens a command palette for everything else.
- **A tracklist.** The year is split into six tracks of two months each across side A and side B. Titles depend on how busy those months were.
- **Credits.** A deadpan back cover: produced by, featuring, recorded between, mastered with, and a parental advisory if your commit messages swear.
- **One accent per genre.** Every record is inked in a colour picked by its genre, so shared links look different at a glance.
- **Export to WAV.** Render the song to a WAV file.
- **A card to share.** One tap renders your year as a record release: an album sleeve with your persona as the title, the vinyl sliding out, a level sticker, and a back cover with the Side A/B tracklist, credits and a barcode cut from your 53 weekly commit totals. It comes as a 1080×1920 story or a 1200×630 landscape card, with a progress bar while the artwork renders.
- **Share it anywhere.** On phones, Share card hands the image and caption straight to Instagram, LinkedIn, X or anything else installed. On desktop, the LinkedIn button opens the composer with your caption pre-filled and downloads the card to attach, and X opens with a short caption and the link. The caption is editable. Link previews on LinkedIn, X and Slack use the landscape card.
- **A header for your GitHub profile.** Paste one line into your profile README and get an 840×230 banner: your vinyl with tonearm, persona, level, genre and the full contribution heatmap, linking back to your record.
- **The wall.** Owners can put their record on a public leaderboard ranked by likes from signed-in listeners, with `--genre` filters and a sparkline of each year.
- **Your record, your call.** Anyone can spin up a record from public data. Signed-in owners choose who can listen in `settings.json`: only them, anyone with the link, or the link plus the wall.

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
- Tailwind CSS 4, JetBrains Mono and Martian Mono, canvas for the vinyl, `next/og` for cards

## Data and privacy

- Signed out, commitFM reads only public activity, the same numbers a GitHub profile already shows.
- Signed in, it asks for `read:user` and nothing more. That adds private contribution *counts* to the calendar. It never sees repo contents, never sees private repo names, and never gets write access.
- The page at `/@username` serves the public-only copy until the owner signs in and picks who can listen. Owners can hide their record completely.
- Records refresh every six hours. Owners can cut a fresh copy at any time.

## Protecting the GitHub quota

- Only the record page (`POST /api/album/:login`) ever calls GitHub. Cards, the profile header and link previews render records that already exist and fall back to a placeholder, so guessing usernames in image URLs costs nothing.
- New signed-out records are limited per IP (12 an hour) and by a global hourly budget. Signed-in owners use their own token.
- Records live in MongoDB with Redis as a read-through cache (one hour). Saves update MongoDB and refresh the Redis copy in the same step. Without MongoDB, Redis stores records; without both, memory does.
- Besides caching records, Redis holds rate limits and the in-progress lock. Both fall back to memory if Redis errors or runs out of quota, so swapping or wiping Redis loses nothing important.
- Likes live in MongoDB (a `likes` collection with one document per listener), and plays are counted in MongoDB with an in-memory limit.
- State-changing requests are rejected unless they come from commitFM itself.
- All limits fall back to an in-memory window when Redis is not configured.

## Running locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

The only variable you need locally is `GITHUB_TOKENS`. Without MongoDB and Redis, the app still works but builds every record fresh and the wall stays empty.

### Environment variables

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public URL, used for share links and badges. Defaults to `https://commitfm.vageesh.in`. |
| `AUTH_SECRET` | Auth.js secret. Generate with `npx auth secret`. |
| `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET` | GitHub OAuth app credentials. Callback URL: `https://commitfm.vageesh.in/api/auth/callback/github`. |
| `GITHUB_TOKENS` | Comma-separated tokens used for signed-out lookups. Fine-grained tokens with no extra permissions are enough for public data. Each one adds 5,000 points an hour. |
| `MONGODB_URI`, `MONGODB_DB` | MongoDB Atlas connection string and database name. |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis REST credentials. |
| `HEALTH_KEY` | Secret for the health check endpoint. |
| `ANON_SPINS_PER_HOUR` | Global budget of new signed-out records per hour across everyone (default 1500). When it runs out, visitors are asked to sign in and use their own GitHub quota. |

### Health check

`GET /api/health?key=<HEALTH_KEY>` pings MongoDB and returns its latency. Add `&deep=1` to ping Redis too (it costs a Redis command, so leave it off for uptime monitors). Point an uptime monitor at it. Requests without the key get a 401.

## API

| Route | Method | What it does |
| --- | --- | --- |
| `/api/album/:login` | POST | Builds or returns the record for a user. Body: `{ timeZone, force }`. |
| `/api/album/:login/visibility` | POST | Owner only. Body: `{ visibility: "hidden" \| "link" \| "wall" }`. |
| `/api/album/:login/like` | POST | Signed-in users like or unlike an album on the wall. |
| `/api/album/:login/play` | POST | Counts a play. |
| `/api/badge/:login` | GET | SVG badge for a profile README. |
| `/api/card/:login` | GET | PNG overview card. `?format=story` (1080×1920) or `wide` (1200×630), `&download=1` to save. |

## Contributing

Contributions are welcome, from a genre for your favourite language to a new instrument. See [CONTRIBUTING.md](CONTRIBUTING.md) for setup, where things live and good first changes.

## License

[MIT](LICENSE)

Not affiliated with GitHub or Spotify.

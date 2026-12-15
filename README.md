# Ember Cinema

A private full-stack streaming app built with React, TypeScript, Vinext, a Cloudflare Worker and D1. It is an independent implementation with its own brand and artwork. There is no Netflix account integration, subscription billing, commercial catalog, DRM or offline download system.

## Run locally

Use Node 24, npm, and a POSIX shell. The included catalog is ready for playback with an internet connection. Install dependencies and initialize an empty local database once.

```sh
npm ci
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_zippy_iron_lad.sql
npm run dev
```

Open the development URL printed by the server. Development uses a shared test identity on an unauthenticated local host. Keep it on loopback. Production requires the hosting platform's authenticated user headers, and rejects anonymous profile access. Never accept those headers from an untrusted client when adapting the server to another host.

## Using the app

- Play the featured title or pick a card to view details, save it to My List, like it, or choose an episode. The four featured banners support swiping.
- Search with the magnifier or the slash key. Browse movies, series, recent titles or your list by genre and sort order. Trending Now is an editorial selection. Top Picks uses genre overlap with your activity.
- Manage up to five viewer profiles through the avatar. They share one authenticated account. They are separate viewing preferences, not a parental lock or distinct sign-ins. Change autoplay for the active profile, clear history, or edit the name and avatar.
- In the player, use K to pause or play, the left and right keys to seek ten seconds, M to mute, F for full screen and Escape to close. The settings menu changes quality or speed. The subtitle selector appears for titles with indexed captions. Available languages and resolutions vary by release.
- Playback starts on a mid-sized WebM rendition where available, with alternate streams on failure. The player omits high-bitrate archival files when the host offers a 480p stream. Browser support for VP9, Opus, native fullscreen and volume varies. A source link is provided after playback failures. Progress saves every eight seconds of playback and on pause, seek, exit and page hide. The current episode and position are tracked per title.

## Catalog and credits

The catalog contains 19 films and 25 episodes across five series. Series include selected episodes. Streaming uses the individual Wikimedia Commons uploads and transcodes directly. Open Credits & sources on each title for its release page, credits and license information. Content providers include Blender Foundation and its open movie projects, NASA and the credited creators of classic films. Cover illustrations are generated interpretations. Some differ from the production style of the actual film.

- data/pages.json contains the explicitly selected file names. lib/catalog.ts contains the editorial title, credit, description, genres and episode ordering.
- scripts/catalog.py reads public file pages with Python 3 and curl. It extracts actual source tags, durations, caption links and license labels. It does not require an account or collect private data.
- For new material, first review the file's licensing, author and distribution terms. Add names in episode order, update metadata, add corresponding art and run the importer. It retains the current catalog unless given the accept option. Review work/candidate.json before accepting. Use a fresh cache after changing the file list.
- The importer is an operator tool. Visitors cannot submit arbitrary URLs. It is not scheduled and the app does not scrape on each visit. Catalog changes require a rebuild.

```sh
python3 scripts/catalog.py --refresh
python3 scripts/catalog.py --accept
```

## Verification

```sh
node_modules/.bin/tsc --noEmit
node --test tests/api.mjs
node --import tsx --test tests/catalog.ts
npm install --prefix work/qa --no-audit --no-fund jsdom@26.1.0
node --test tests/ui.mjs
python3 tests/streams.py
python3 tests/streams.py --originals
python3 tests/decode.py
npm run build
```

The API suite executes the real route handlers against SQLite with fixture identity, an emulated D1 interface and mocked caption responses. The interaction suite mounts the React application in jsdom and simulates media events. Neither suite measures real browser rendering or streaming performance. Network tests need curl. The decode check uses FFmpeg on small byte ranges to check the first video frame of each default stream. It does not play every release to completion.

## Production priorities

1. **Playback reliability.** Measure time to first frame, start failures, buffering time and quality changes. For a larger audience, verify distribution rights and serve permitted encodes through dedicated media storage and a CDN with adaptive HLS or DASH. Include an H.264/AAC fallback for browsers without WebM support. Keep source attribution alongside the streams.
2. **Device coverage.** Exercise actual iOS, Android and desktop browsers, reduced-motion and screen reader flows, slow connections, interrupted playback, captions and fullscreen. Test the hosted sign-in and a two-device resume scenario.
3. **Persistence and scale.** D1 currently stores a small versioned document per account and retries concurrent updates. Split history into per-profile, per-episode rows as the catalog grows. Coalesce progress writes, retry network outages and reconcile state on tab focus.
4. **Discovery.** Move the growing index to a paginated search API, keep large release manifests out of the initial bundle and use privacy-preserving aggregate viewing counts if live rankings are needed. Schedule rate-limited link checks and flag license changes for review.

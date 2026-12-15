# Ember test report

## Release checks

The release contains 24 titles. The 19 movies and 25 individual episodes reference 44 source pages. The catalog refresh was run against the public pages on Wikimedia Commons. Each title includes its own source and copyright information.

| Check | Result | Evidence and scope |
| --- | --- | --- |
| TypeScript | Pass | No diagnostics with the project compiler. |
| Production build | Pass | Vinext bundled the client, server and both API routes. |
| API tests | 7 passed | SQLite with the real migration, simulated identity and D1 interface. Covers rejection of anonymous and invalid changes, profile separation, concurrency, list and history updates, profile management and caption routing. |
| Catalog and recommendation tests | 5 passed | Asset completeness, stream hosts, source metadata, search, runtime display, recommendations and progress updates. |
| React interaction tests | 7 passed | The mounted app runs in a simulated DOM. Exercises navigation, filters, list changes, profile management, notifications, episodes, controls, progress, stream failure and caption errors. |
| Stream and subtitle checks | Pass | WebM signatures from 104 transcoded streams and WebVTT responses from 65 tracks. Some requests needed a retry. |
| Default video decoding | 44 passed | FFmpeg decoded one video frame from each default stream. The batch completed 42 checks before upstream rate limiting. The last two episodes of Tour of the EMS passed separate frame checks. |
| Live deployment | Partial | Verified the private sign-in gate, desktop home screenshot and libraries table in the live database. Interactive testing beyond the gate requires a signed-in session. |

## Changes prompted by testing

- Some archival source URLs hit HTTP 429 during bulk testing. The player now uses the published playback renditions and only offers an original when a 480p transcode is missing. All nine remaining originals were covered by the default-stream decode checks. Slow or broken streams fall back to a smaller rendition when possible. The automated probes make bounded requests.
- A simulated caption error did not display the intended notice. The track now handles its own error, removes the unavailable subtitle and leaves the video playing. A regression test covers the notice and the fallback path.
- The importer now considers only the main video on a file page. Related clips and their subtitle tags are excluded. Missing streams and unknown license labels stop an import before the existing catalog changes.

## Checks still needed for a public service

Play titles through to the end on desktop and mobile devices. Verify audio, caption timing, screen rotation, fullscreen, slow connections and resuming on a second device. Exercise several simultaneous viewers and measure startup time, buffering and database write volume. Review territorial rights and source-host capacity before changing the private audience. No sustained load test or commercial availability guarantee is implied.

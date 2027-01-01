# Verification record for 0.3.1

The build comparison, syntax check, 102 automated tests and isolated Brave suite passed. The new fixture has 30 conversation rows, 20 readable names and a single matching nickname. The packaged script reported 20 checked, skipped 10 blank placeholders and ignored matching text in previews.

Read-only inspection confirmed the list, row, nickname and paired conversation ID attributes in desktop Messages. The updated script was tested on synthetic data only. Live removal controls remain unverified.

# Verification record for 0.3.0

The build comparison and syntax check passed on Node 24.15.0. All 100 automated tests passed, including 14 DM tests. The packaged userscript passed the isolated Brave suite on Chromium 159.0.8154.113 at desktop and compact widths.

The synthetic inbox covered the three categories, combined selection, profile visits, stale and duplicate identities, group exclusion, locating a row, dry runs, typed confirmation, removal of only the selected chat and keeping DM metadata out of saved history. A disappearance without supporting evidence was classified as uncertain. These fixtures do not confirm live selectors, account states or server behavior. No real inbox was scanned or changed.

# Verification record for 0.2.0

The build comparison, syntax check and all 86 local test cases passed on Node 24.22.3. The packaged script passed the isolated Chromium 156.0.8078.79 suite, including local link retention, dry runs, private collection membership before removal, interrupted batch recovery and date export.

The collection picker is a synthetic fixture. Its markup and behavior remain unverified on live TikTok. No live account changes were made.

# Verification record for 0.1.0

## Read-only desktop inspection

A public profile in Brave showed Videos, Reposts, Favorites and Liked, with Latest, Popular and Oldest sorting. A profile tile opened a viewer at a creator and numeric video route. Both video and comment controls could have similar Like labels.

On a signed-in profile in the same browser, Profile and Edit profile were visible. The account showed Videos, Favorites and Liked, with no Reposts tab. Favorites had separate Posts and Collections buttons. The signed-in viewer included compact count controls. The account had no published posts. TikTok Studio’s content page showed a search field and Created on, Privacy, Views, Likes, Comments and Actions columns. Without a row, its privacy and deletion menus could not be verified.

These observations come from the browser accessibility tree. They do not establish every selector. No script was installed into the signed-in browser, no automated live account scan was performed and no account action was approved or attempted. No account data from that inspection is in these screenshots.

## Local automated checks

| Check | Result |
| --- | --- |
| Build comparison and syntax | Passed with Node 24.15.0 |
| Action adapters | 42 passing jsdom cases with direct, cinema, menu, confirmation and verification variants |
| Scanner | 13 passing cases including deduplication, missing sections, empty state, virtualized grids, account switching and interruption |
| Model, queue and runtime | 25 passing cases covering filters, export escaping, account isolation, locks, dry runs, progress, storage faults, bounded retries, refresh recovery, emergency stop, challenge and rate-limit behavior |
| Packaged script in headless Brave | Passed on local fixtures with Chromium engine 159.0.8154.113 |

The browser suite exercises all five simulated changes, the active and inactive states, post-specific confirmation, refreshed outcomes, scoped selection, filters, preview routing, compact and desktop layouts, pause, resume, emergency stop, reload, reapproval and clearing local records. Its recovery run exported 128 distinct simulated results. It uses a new profile, synthetic IDs, local illustrations and intercepted requests. It supplies mock Tampermonkey storage and exposes the shadow root to the test runner. The distributed script keeps that root closed.

### Scale observations

One Node run built 50,000 synthetic rows, deduplicated them with 1,000 repeats, applied combined filters, sorted and froze 24,999 selected rows in 125 ms. The difference between two JS heap samples was about 42.2 MiB. Neither figure measures peak browser memory or TikTok throughput. The test prints measurements for each run. The browser test asserts that a 128-item library renders fewer than 25 selection controls in the initial desktop viewport.

## Still unverified

- Installation and automatic updates through a published GitHub URL or an actual Tampermonkey script sandbox.
- Live signed-in scanning, current DOM attributes, same-origin loading, server persistence, rate-limit behavior and successful real account changes.
- Full Chrome, Firefox, Edge and cross-language compatibility, sustained large-account browser memory use and complete screen-reader coverage.

Use [the development instructions](../CONTRIBUTING.md) to reproduce local checks. Verify live behavior separately only with the necessary permission. No simulated result implies that TikTok accepts an action.

# Changelog

## 0.3.3

- DM cleanup always reviews a live inbox deletion. Type DELETE and confirm to proceed. Video dry runs are unchanged.

## 0.3.2

- Scroll through the desktop inbox, keep unique matches in memory and return to the original scroll position. Locate saved matches by restoring the list position and checking the conversation identity again.

## 0.3.1 — 2027-01-01

- Fixed the “No single chat list found” warning on TikTok’s newer desktop Messages layout. The scanner reads the nickname and verifies the conversation ID against its wrapper.
- The scan reports how many loaded rows it checked and how many it skipped. Missing rows and multiple inboxes now have separate messages.

## 0.3.0 — 2027-01-01

- Added inbox cleanup for possible deleted, blocked and banned accounts, with combinable filters and optional linked profile checks.
- Added chat location, review, dry runs and typed confirmation. DM results stay in memory and uncertain removals require manual review.
- Tested against simulated inboxes. Live TikTok DM compatibility remains unverified.

## 0.2.0 — 2026-12-31

- Added optional local repost links, TikTok Favorites and an experimental check for an existing private TikTok collection named Reposts before removing reposts.
- Preserved available repost dates across review, recovery, activity and export. Saved links show the local save date separately.
- Added fixture tests for the save sequence, ambiguous controls, interruptions and account-specific storage. Live compatibility remains unverified.

## 0.1.0 — 2026-12-25

First public preview. The working name changed from TokSweep to **TikTidy** before publication to distinguish it from an existing project.

- Added profile discovery, virtualized selection, exclusions, search, compound filters and TikTok player previews.
- Added guarded removal of reposts, likes and favorites, plus per-post privacy and deletion flows. Live deletion requires an exact count and a typed confirmation.
- Added dry runs, progress, pause, stop, keyboard emergency stop, account-aware recovery and explicit review of retryable failures.
- Added per-account history, CSV and JSON downloads, optional completion notifications and light, dark and site themes.
- Added a reproducible single-file build, simulated desktop fixtures and a browser test with locally generated screenshots.

### Validation boundary

Live inspection in Brave was read-only. The observed signed-in profile lacked a Reposts tab and published posts. All five change flows were tested with synthetic data only. Confirm each supported layout on a permitted test account before promoting this preview to a stable release.

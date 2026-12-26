# Changelog

## 0.1.0 — 2026-12-25

First public preview. The working name changed from TokSweep to **TikTidy** before publication to distinguish it from an existing project.

- Added profile discovery, virtualized selection, exclusions, search, compound filters and TikTok player previews.
- Added guarded removal of reposts, likes and favorites, plus per-post privacy and deletion flows. Live deletion requires an exact count and a typed confirmation.
- Added dry runs, progress, pause, stop, keyboard emergency stop, account-aware recovery and explicit review of retryable failures.
- Added per-account history, CSV and JSON downloads, optional completion notifications and light, dark and site themes.
- Added a reproducible single-file build, simulated desktop fixtures and a browser test with locally generated screenshots.

### Validation boundary

Live inspection in Brave was read-only. The observed signed-in profile lacked a Reposts tab and published posts. All five change flows were tested with synthetic data only. Confirm each supported layout on a permitted test account before promoting this preview to a stable release.

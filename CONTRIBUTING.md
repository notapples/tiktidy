# Contributing to TikTidy

Use **Node 22.15 or newer** and npm. The build itself uses only Node built-ins. jsdom and Playwright Core are development-only dependencies.

```sh
npm ci --ignore-scripts
npm run build
npm run check
npm test
npm run browser
```

The browser suite looks for a local Brave or Chromium executable. Set `TIKTIDY_BROWSER` to the executable's absolute path if needed. It launches a temporary profile and fulfills browser context requests from local fixtures. It never attaches to an existing session. Run `npm run browser -- --screenshots` to refresh the three screenshots.

## Source map

| File | Responsibility |
| --- | --- |
| `src/base.js` | Constants, target validation, typed errors and abortable waits |
| `src/scan.js` | Identity, grids, infinite scrolling and metadata |
| `src/dms.js` | Inbox rows, possible account states, optional profile checks and chat deletion |
| `src/actions.js` | Detail and cinema controls and verification |
| `src/model.js` | Selection, filtering, frozen plans and export formats |
| `src/runtime.js` | Web Locks, challenge checks and working pages |
| `src/queue.js` | Per-account journal, interrupted work and sequential execution |
| `src/icons.js`, `src/view.js`, `src/style.css`, `src/app.js` | Shadow DOM, SVG, layout, navigation and interaction |
| `build.mjs` | Metadata, file order and the self-contained distribution |

Edit the source and rebuild. Commit the generated `TikTidy.user.js` alongside the changes. `npm run check` compares the distribution with source and runs the JavaScript syntax checker.

## Changes to account controls

1. Describe the observed layout and the evidence for each state. Provide a synthetic HTML fixture for the intended path and a negative test for a plausible wrong target.
2. Use stable semantic attributes, a reviewed ID, current ownership and explicit state. Never infer engagement from an icon color, a count or list membership alone.
3. Resolve targets again immediately before a click. Guard every asynchronous step. Record intent before the first potentially mutating step. Require independent evidence of the outcome.
4. Test stale controls, user cancellation, page changes, dialogs and ambiguous responses. Keep unverified outcomes out of automatic retries.
5. Do not include real account content, traffic logs, signed URLs or credentials. Never run change tests on someone else's live account. Where a live check is necessary, require platform permission and explicit authorization for the exact test.

## Release checklist

- Review the [security model](SECURITY.md), [known limits](docs/troubleshooting.md) and test record. Keep the preview label while live validation is missing.
- Update the semantic version in `package.json` and the npm lockfile, then add dated release notes. Run all checks above.
- Verify the branch and owner in `build.mjs`. Forks should change the namespace and update URLs before distribution.
- For an authorized publication, place the built file at the root of `notapples/tiktidy` on `main`. Verify that the raw link opens Tampermonkey, enable private vulnerability reporting and test the update path before announcing a release.

# Security and privacy

## Report a problem

If an action targets the wrong video, an account cannot be verified or a result looks wrong, **stop immediately**. Check the original video in TikTok. Do not repeat a toggle while its state is unclear. Disable the script while investigating.

Use [GitHub private vulnerability reporting](https://github.com/notapples/tiktidy/security/advisories/new) if available. If private reporting is unavailable, ask the maintainer for a private channel without posting exploit details or account information. Include the version, browser, general layout, expected outcome and a minimal synthetic case. Keep handles, actual video IDs, exports, screenshots with personal details, page source, cookies, tokens and network captures private.

## What leaves your device

The userscript has no analytics, backend, cross-origin request grant, remote libraries, remote fonts or password form. It does not read cookies, request access tokens or intercept TikTok requests. It runs on top-level HTTPS pages at `www.tiktok.com`. Its only privileged APIs read, write, list and remove Tampermonkey values.

Ordinary browsing is visible to TikTok. Scans may load more profile content. The panel may load cover images from TikTok media domains. Opening a preview uses TikTok’s own player. Live actions open TikTok pages in a same-origin frame or an optional companion window. These requests can count as views or affect browsing history and recommendations. TikTok and the browser control their own tracking, caching and permissions. Tampermonkey can contact GitHub to check for updates. Optional completion notifications use the browser's site notification permission and contain no account details.

## Local data

| Data | Retention |
| --- | --- |
| Theme, panel position, notification and companion preferences | Shared across accounts until reset |
| Scanned captions, cover URLs, counts and filters | In the current tab's memory |
| DM scan, selections and results | In memory in this tab only. No DM exports, history or recovery. |
| Current video plan | Creator, video ID, available repost date, action, mode and progress under the account handle |
| Saved reposts (opt-in) | Video ID, creator, available repost date and local save time per handle until you clear local data |
| Video results | Last ten batches per handle, including video references, available repost dates, action, result, timestamps and brief error information |
| Exports | Wherever you save them. They may include personal data. |

Tampermonkey storage is local script storage, not an encrypted vault. Anyone with access to the browser profile may be able to read it. Avoid shared profiles. A username change can orphan the previous history. Clear stored data before relinquishing a handle. To clear all handles, remove the script and its stored values in Tampermonkey. **Clear history** keeps saved reposts and an active checkpoint. **Clear local data** removes saved repost links and unfinished work for the current handle and resets shared settings. Neither operation deletes downloaded files.

### Direct messages

The inbox scanner uses account labels and row identifiers. It does not open conversations, export messages or store chat metadata in the userscript manager. Checking linked profiles is optional and makes ordinary profile visits. Live DM actions use the current Messages page. A chat batch keeps its pending marker in memory only. After a reload, check Messages manually. The script cannot resume a chat deletion.

## Operational safeguards

- Account identity must be visible and consistent. The page you visit alone cannot establish who is signed in. Owner actions require the reviewed creator to match your account.
- A reviewed list is fixed. Changes run sequentially under an exclusive browser lock. Other profiles, devices, manual clicks and independent scripts are outside this lock.
- The queue records a possible change and checks the saved value before the first potentially modifying click. The storage API cannot guarantee a disk flush before a browser or machine crash. After an interruption, check TikTok manually.
- The script checks control state before clicking and requires action-specific evidence afterward. It attempts one additional read after a transient failure before a possible change. Missing evidence after a possible change produces an uncertain result. Those items cannot use the retry action.
- Rate limits, verification requests, permission failures and unexpected dialogs interrupt work. There is no CAPTCHA solver, rate-limit bypass or automatic restart. Three consecutive failures stop the batch.
- The panel requires trusted user interactions and uses a closed shadow root. This helps avoid accidental page interference. The site still controls its DOM and server responses. No label-based integration can eliminate changes of state between checks.

See [action-specific checks](docs/controls.md), the [test record](docs/testing.md) and the [applicable platform terms](https://in.tiktok.com/legal/page/us/terms-of-service/en).

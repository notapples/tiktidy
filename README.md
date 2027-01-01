<p align="center">
  <img src="assets/project-logo.png" width="128" alt="TikTidy logo">
</p>

# TikTidy

Review TikTok reposts, published videos, likes, favorites and DM chats in one desktop panel. Select a batch, preview its videos, export metadata and simulate the operation before changing anything.

**[Install TikTidy for Tampermonkey/Violentmonkey](https://raw.githubusercontent.com/notapples/tiktidy/main/TikTidy.user.js)** · [Safety and privacy](SECURITY.md) · [Troubleshooting](docs/troubleshooting.md) · [Test results](docs/testing.md)

**0.3.2 · Experimental preview.** See [DM cleanup](#clean-up-dms) for automatic scrolling. The save and removal flows have been tested on simulated pages. Live inspection was read-only. Real account changes and compatibility with every TikTok layout remain unverified.

> **Before scanning**
>
> TikTok's [US terms, section 3.4](https://in.tiktok.com/legal/page/us/terms-of-service/en) require written approval for automated extraction and export. Even a dry run uses a scan. Check the terms where you live and use TikTidy only with the required permission. TikTok can restrict account access. If you lack permission, use TikTok’s own manual controls.

![TikTidy with three selected reposts, one exclusion and dry run enabled on a synthetic profile](docs/library.png)

*The screenshots use local test fixtures. [Review deletion](docs/review.png) · [Compact light theme](docs/compact.png)*

## Install

1. Install [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/) in a desktop browser. Brave is the primary target. On Chromium browsers using Tampermonkey, check [Allow User Scripts](https://www.tampermonkey.net/faq.php?q=Q209) if the launcher is missing.
2. Use the install link above and confirm installation in Tampermonkey/Violentmonkey. For a local copy, create a new script in Tampermonkey/Violentmonkey, replace the entire editor contents with [TikTidy.user.js](TikTidy.user.js) and save. Only one file is required.
3. Open [TikTok](https://www.tiktok.com/) in English, sign in normally and visit your own profile. Refresh an already open page. Click the pink and teal launcher near the bottom right.

No subscription, setup server, API keys, build tools or additional accounts are needed. Tampermonkey manages script updates from the raw GitHub file according to your update settings.

## Clean up DMs

1. Open [TikTok Messages](https://www.tiktok.com/messages) in English and choose **DMs → Scan inbox**. TikTidy scrolls supported inboxes from the top and remembers matches in this tab as rows disappear. Stop to keep partial results. A scan ends after several seconds without new chats at the bottom or 600 steps. Slow loading can leave gaps. Other layouts scan loaded chats only. Rescanning replaces results. Closing the panel clears them.
2. Optionally enable **Check linked profiles on scan** before scanning. This visits each identifiable linked profile, including chats with ordinary names. Those visits may be visible to others. A profile with follower counts or other signs of activity is skipped. Profiles that fail to load cannot establish that an account is gone.
3. Combine any of the three filters below. Select individual chats or use **Select filtered**. Turning a filter off deselects those chats. The scan icon next to a match highlights its original row in the inbox.
4. Review the matches and run a **Dry run** first. To remove chats from your inbox, turn off **Dry run**, review again, type **DELETE** and confirm. TikTidy cannot restore a deleted chat. Check any uncertain result in Messages before acting again.

| Possible match | Visible clues |
| --- | --- |
| Deleted | The name is exactly **User** or **@User**, a linked profile shows only User without stats, or the account is labeled deleted or deactivated. |
| Blocked | **Account not found** appears as the name, account status or on the linked profile. |
| Banned | **user** or **@user** followed by at least five digits, or an explicit ban label. |

**These are clues.** Active users can have placeholder names, and an unavailable profile cannot prove a block or ban. Review **Name only** matches especially carefully. Unsupported rows and recognized groups are skipped. Chat results stay in this tab and are excluded from Activity, recovery and exports. Live inbox compatibility remains unverified.

![DM cleanup filters on a simulated inbox](docs/dms.png)

## Review a video batch

| Section | Available action | Check before starting |
| --- | --- | --- |
| Reposts | Remove reposts | TikTok must expose your repost grid and a definite removal state. |
| My Posts | Make private or delete | **Make private** sets the audience to **Only you**. Switching actions clears the selection. |
| Likes | Unlike | The target video's own control must show a current like. |
| Favorites | Remove favorites | This can affect collections. A collection label can filter videos where visible. |

1. Choose a section and scan. TikTidy opens the corresponding profile tab and scrolls. The count covers discovered video IDs. A loading stall can leave a partial list.
2. Search captions, creators or IDs. Combine filters for event date, age, creator, hashtags, caption, audience, pin status, duration, views and engagement. Unknown values do not satisfy filters. **Keep newest** protects ties and requires reliable dates throughout the discovered list. Publication dates never stand in for repost, like or favorite dates.
3. Select or invert the visible results. Exclusions survive **Select all** until reset. A changed filter can reveal earlier selections again. **Review** always shows the exact targets in the current filter. Click a cover to preview the video or use the arrow to open the original.
4. Keep **Dry run** enabled first. It simulates the reviewed IDs without opening action pages or changing account controls. A live run may skip items or encounter unsupported controls.
5. To proceed with an authorized change, turn off **Dry run**, review the account, action, count and list again, then confirm. For deletion, type **DELETE**. Recovery after deletion can be limited or unavailable. **CSV and JSON contain metadata only. Save any actual videos you need separately.**

Keep the tab open and active. Drag the title bar to move the panel. Minimize to keep working or press **Alt + Shift + X** in the main tab to stop. **Pause** aborts outstanding waits. A change already sent to TikTok cannot be recalled. Check **Activity** for results and manually review anything marked uncertain. After a refresh, unfinished work requires a fresh review and confirmation.

## Save reposts before removing them

After scanning **Reposts**, choose **Save before removal**. The default is **Don’t save**. Changing the option turns **Dry run** back on. Simulations never add links or favorites.

| Option | What happens before each live removal |
| --- | --- |
| TikTidy only | Save a private link for this account in this browser. A failed storage check stops the batch. |
| TikTidy + TikTok Favorites | Also favorite the video unless already saved. Verify Favorites on a fresh page. |
| TikTidy + private TikTok “Reposts” | **Create a private collection named Reposts on TikTok first.** Also verify membership in that collection on a fresh page. |

The collection option is experimental. Desktop TikTok may lack the required [controls and privacy labels](docs/controls.md). If TikTidy cannot verify the requested save, it leaves the repost in place. A link or favorite already added can remain. Check Activity before trying again.

Find local links under **Activity → Saved reposts**. You can preview, open or export them. The repost date appears only when TikTok supplies it. The saved date shows when TikTidy last stored the link. Clearing history keeps these links. Clearing local data removes them. Neither links nor favorites preserve a video if its creator makes it unavailable.

## Scope and privacy

- The script reads visible website controls. No backend, cookie access, authentication tokens, telemetry or remote code dependencies. TikTok still serves its own pages, covers and [embedded previews](https://developers.tiktok.com/docs/en/embed-player).
- Your userscript manager (Tampermonkey/Violentmonkey) stores preferences and separate progress and history per account handle. **Settings → Clear local data** removes the current account’s saved work and resets shared preferences. Previously downloaded files stay on disk.
- TikTidy operates on profile videos, their viewers and the loaded Messages list. It does not automate the Studio table, photo posts, drafts or creating collection folders. Missing tabs, unsupported languages, blocked frames and ambiguous buttons may prevent action. Web Locks coordinate tabs in one browser profile only.
- [Scanner details](docs/scanning.md) · [Action checks](docs/controls.md) · [Research and limitations](docs/research.md) · [Development](CONTRIBUTING.md) · [Release notes](CHANGELOG.md)

MIT © notapples. Independent project with no TikTok affiliation.

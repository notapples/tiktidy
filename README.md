<img align="right" src="assets/project-logo.png" width="88" alt="TikTidy logo">

# TikTidy

A TikTok cleanup userscript for desktop browsers. Review reposts, published videos, likes and favorites in batches. Preview videos, export metadata and try a dry run before making changes. A separate inbox tool helps you review direct messages.

**[Install TikTidy](https://raw.githubusercontent.com/notapples/tiktidy/main/TikTidy.user.js)** · [Video batches](#review-a-video-batch) · [DM cleanup](#clean-up-dms) · [Troubleshooting](docs/troubleshooting.md)

## Before you scan

> [!WARNING]
> **Experimental preview.** Save and removal tests used simulated pages. Live testing was read-only. Account changes and compatibility with your TikTok layout remain unverified.
>
> Check the terms for your region before scanning. TikTok’s [US terms, section 3.4](https://in.tiktok.com/legal/page/us/terms-of-service/en) require written approval for automated extraction and export. Even a dry run involves a scan. TikTok can restrict account access. If you lack permission, use TikTok’s manual controls.

![TikTidy reviewing three selected reposts with dry run enabled on a simulated profile](docs/library.png)

*Test profile* · [Review deletion](docs/review.png) · [Compact light theme](docs/compact.png) · [Test results](docs/testing.md)

## Install

1. Install [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/) in a desktop browser. Brave is the primary target.
2. [Open TikTidy.user.js](https://raw.githubusercontent.com/notapples/tiktidy/main/TikTidy.user.js) and confirm **Install**.
3. Open [TikTok](https://www.tiktok.com/) in English, sign in and visit your own profile. Refresh the tab and click the pink and teal launcher near the bottom right.

If you see source code, create a new script in your manager, replace the editor contents with [TikTidy.user.js](TikTidy.user.js) and save. If the launcher is missing on Chromium, check [Allow User Scripts](https://www.tampermonkey.net/faq.php?q=Q209).

## Review a video batch

| Section | Available action | Check before starting |
| --- | --- | --- |
| Reposts | Remove reposts | TikTok must expose your repost grid and a definite removal state. |
| My Posts | Make private or delete | **Make private** sets the audience to **Only you**. Switching actions clears the selection. |
| Likes | Unlike | The target video's own control must show a current like. |
| Favorites | Remove favorites | This can affect collections. A collection label can filter videos where visible. |

1. **Scan a section.** TikTidy opens the profile tab and scrolls. The count includes only video IDs it found. Slow loading can leave gaps.
2. **Narrow the results.** Search captions, creators or IDs, then filter by date, age, hashtag, audience, pin status, duration, views or engagement. Unknown values don’t match filters.
3. **Review your selection.** Select or invert visible results. Exclusions survive **Select all** until reset. Changing filters can reveal earlier selections. **Review** shows the current targets. Click a cover to preview a video or the arrow to open it.
4. **Try a dry run.** Leave **Dry run** on to simulate the reviewed IDs without opening action pages or changing account controls. A live run may skip an item if a control is unavailable.
5. **Confirm the action.** For an authorized change, switch off **Dry run** and check the account, action, count and list again. Deletion requires typing **DELETE** and may be irreversible.

**CSV and JSON exports contain metadata only.** Save your videos separately before deleting posts. **Keep newest** requires reliable dates for the entire list and protects ties. The script never substitutes a video’s publication date for the date you reposted, liked or saved it.

### Pause or stop a batch

Keep the tab active. Drag the title bar to move the panel or minimize it while working. **Pause** interrupts pending waits. Press **Alt + Shift + X** in the main tab to stop. TikTidy can’t recall a change already sent to TikTok.

Check **Activity** and manually review uncertain results before retrying. After a refresh, you’ll need to review and confirm unfinished work again.

## Save reposts before removing them

After scanning **Reposts**, choose **Save before removal**. The default is **Don’t save**. Changing this choice turns **Dry run** back on. Simulations never add links or favorites.

| Option | What happens before each live removal |
| --- | --- |
| TikTidy only | Save a private link for this account in this browser. A failed storage check stops the batch. |
| TikTidy + TikTok Favorites | Also favorite the video unless already saved. Verify Favorites on a fresh page. |
| TikTidy + private TikTok “Reposts” | **Create a private collection named Reposts on TikTok first.** Also verify membership in that collection on a fresh page. |

The collection option is experimental. Some desktop layouts lack the required [controls and privacy labels](docs/controls.md). If TikTidy can’t verify the save, it leaves the repost in place. An added link or favorite can remain. Check **Activity** before retrying.

Under **Activity → Saved reposts**, preview, open or export local links. The saved date tells you when TikTidy stored a link. The repost date appears only when TikTok supplies it. Clearing history keeps these links. Clearing local data removes them. A link or favorite can stop working if the creator removes the video.

## Clean up DMs

> [!CAUTION]
> **DM cleanup has no dry run.** It removes chats from your inbox only. TikTidy can’t restore a deleted chat. A placeholder name or unavailable profile alone cannot establish that someone deleted an account, blocked you or was banned.

1. Open [TikTok Messages](https://www.tiktok.com/messages) in English and choose **DMs → Scan inbox**. To retain partial results, stop the scan. Rescanning replaces results and closing the panel clears them.
2. Combine the filters below. Check **Name only** matches carefully. Use the scan icon to highlight the original row in your inbox.
3. Choose individual chats or **Select filtered**. Turning off a filter deselects its matches.
4. Review every selected chat. If you decide to remove the selection, type **DELETE** and confirm. Check uncertain results in Messages before trying again.

| Possible match | Visible clues |
| --- | --- |
| Deleted | The name is exactly **User** or **@User**, a linked profile shows only User without stats, or the account is labeled deleted or deactivated. |
| Blocked | **Account not found** appears as the name, account status or on the linked profile. |
| Banned | **user** or **@user** followed by at least five digits, or an explicit ban label. |

**Optional profile checks can be visible to others.** If you enable **Check linked profiles on scan** before scanning, TikTidy visits each identifiable profile, including ordinary names. It skips profiles with follower counts or other signs of activity. A failed page load is inconclusive.

<details>
<summary>Inbox scanning limits and example filters</summary>

TikTidy scrolls supported inboxes from the top and remembers rows as they disappear. It stops after 600 steps or several seconds without new chats at the bottom. Slow loads can leave gaps. Other layouts cover loaded chats only. The script skips recognized groups and unsupported rows.

Chat results stay in the tab and never appear in Activity, recovery or exports. Live inbox compatibility remains unverified.

![DM filters on a simulated inbox](docs/dms.png)

</details>

## Scope and privacy

- TikTidy uses visible page controls. It has no backend, cookie access, authentication tokens, telemetry or remote code dependencies. TikTok serves pages, covers and [embedded previews](https://developers.tiktok.com/docs/en/embed-player).
- Your userscript manager stores shared preferences and separate progress and history for each account handle. **Settings → Clear local data** clears the current account’s saved work and resets shared preferences. Files you downloaded stay on disk.
- The script supports profile videos, their viewers and the Messages list. It skips the Studio table, photo posts, drafts and collection creation. Missing tabs, blocked frames, unsupported languages or ambiguous controls can prevent actions. Web Locks coordinate tabs within one browser profile only.

[Safety and privacy](SECURITY.md) · [Scanning](docs/scanning.md) · [Action checks](docs/controls.md) · [Limitations](docs/research.md) · [Contributing](CONTRIBUTING.md) · [Release notes](CHANGELOG.md)

[MIT License](LICENSE) © notapples. Independent project with no TikTok affiliation.

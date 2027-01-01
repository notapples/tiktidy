# Recognizing TikTok controls

The [action adapter](../src/actions.js) targets TikTok's **English desktop video viewer**. This is a list of conditions the code checks, not a claim of compatibility with every TikTok rollout. The [desktop research notes](research.md) cover platform restrictions, reference tools and metadata.

Read-only inspection in Brave showed a profile tile opening a viewer with a video-like toggle and separate comment-like buttons. One signed-in layout exposed only a number on the apparent Favorites control. A number cannot establish whether the viewer has saved that post. The inspection did not establish the HTML attributes of every control, and no live account changes were tested. Owner privacy and delete flows in particular need validation with a consenting test account.

## Scope and evidence

The viewer must be on the exact reviewed creator and video ID. For a missing toggle on a direct page, TikTidy can try the matching profile tile before any possible change. Account guards, unexpected dialogs and post-click failures never trigger that fallback. Cinema can render neighboring posts. If cinema rows exist, the adapter uses only the row with that ID. In a standalone viewer, it checks the video ID, creator or canonical link, rejecting conflicts. A stale dialog, missing identity, mismatched owner, disabled target or ambiguous control can block the action. Checks run again before clicks.

| Action | Required evidence before changing anything | What counts as a change |
| --- | --- | --- |
| Remove repost | An explicit removal label on a recognized repost control, including a Share menu item, or the paired cinema markers with the viewer's own repost label. A new confirmation must explicitly ask about repost removal, with distinct Remove and Cancel buttons. | A switch to the inactive control. The cinema tag path can also accept a new removal notice with both markers gone. A refreshed page must show an inactive control. |
| Unlike | A pressed video-like control or an explicit unlike label. Compact counts only help identify a pressed toggle inside the matching cinema row. | The video control becomes inactive and the refreshed view confirms it. |
| Remove favorite | Recognizable favorite control with a pressed state or explicit removal label. | The control switches to its inactive state and remains inactive in the refreshed view. |
| Make private | The signed-in account owns the video, the post privacy picker exposes a known audience and the menu has a unique Only you option. | Select Only you, check the picker, submit Done or Save, then reopen the post and read Only you again. If TikTok moves the post to a different grid, the adapter may lose access and report an uncertain outcome. |
| Delete | The signed-in account owns the video. A newly opened video menu contains a specific delete action. The dialog must refer to post or video deletion and include TikTok's dedicated confirmation button. | The dialog closes, a new explicit deletion receipt appears and the refreshed video reports unavailable. Navigation away or a disappearing tile alone cannot prove deletion. |

When an action might already have reached TikTok, check the video manually before taking further action. This includes cancellation after a click, an unexpected redirect and a missing success message. **Never click the same toggle again just to see whether the first click worked.**

## Optional saves before removing reposts

The private collection adapter is based on **synthetic fixtures**. No signed-in desktop collection picker has been verified. TikTidy requires a matching active repost and a stable Favorites state before saving. It leaves an active favorite alone. A new favorite must become active. The same journal entry covers all subsequent changes for this video, so an interruption after a possible save cannot automatically retry the item.

The collection path requires a button labeled **Manage collections** or **Add to collection** in the reviewed video viewer. A newly opened dialog must identify the collection picker. Exactly one checkbox must identify **Reposts** by accessible label or collection name field, with **Private** or **Only you** in its description or privacy field. The checked state must be explicit. TikTidy checks an unchecked box once, verifies it and submits Done or Save. It reloads the video and rechecks Favorites and membership before starting removal. It never creates a folder or changes privacy settings.

If your layout lacks these controls, use the local option or manually save videos in TikTok. Check Favorites after any interrupted save. A favorite can persist even if the collection step failed.

## Implementation references

These public observations informed the choice of candidate controls. They do not provide a stable TikTok API. The adapter has its own state checks, ownership rules and tests.

- [Entity0303's selector notes](https://github.com/Entity0303/tiktok-repost-cleaner/blob/main/src/selectors.js) and [Mevmer's userscript](https://github.com/Mevmer/tiktok-unrepost/blob/main/tiktok-unrepost.user.js) describe inline and Share-menu repost variants. [Eldella's viewer observations](https://github.com/eldella/Tik-Tok-repost-remove/blob/main/content.js) document neighboring cinema rows, IDs and repost tags.
- [TikTok's Like guide](https://support.tiktok.com/en/using-tiktok/exploring-videos/liking?lang=en) explains the toggle. [TikTok Control Panel](https://greasyfork.org/en/scripts/593768-tiktok-control-panel/code) and [TikTok Bulk Unfavorite](https://greasyfork.org/en/scripts/606448-tiktok-bulk-unfavorite/code) identify candidate icon hooks. Color and keyboard focus alone carry no information about account state here.
- [An older viewer privacy workflow](https://gist.github.com/slavinskiyboris/5524dab697ab321b71ccb265d525e0b9) describes the audience picker. [A desktop privacy project](https://github.com/usama8742/tiktok-bulk-privacy-manager/blob/main/privacy_manager.py) illustrates how owner-menu triggers vary.
- [A historical delete workflow](https://gist.github.com/alejandrade/5f2c9bea835b4b80e3fd4532ff2736ad) and [a separate project's cinema-mode notes](https://github.com/XSparter/toksweep/blob/main/docs/how-it-works.md) describe different menus. TikTok's [deletion guide](https://support.tiktok.com/en/using-tiktok/creating-videos/editing-posting-and-deleting?lang=en) explains removal and recovery eligibility.

## Verifying a layout change

Run `node --test test/actions.test.mjs` after `npm ci`. These tests use local HTML fixtures, simulated clicks and simulated reloads. Add a matching positive fixture and a nearby negative case for every new control. Include a sign-out, another post and a contradictory state where relevant. Keep account data, signed URLs and real page captures out of the repository.

## DM cleanup

Use **DMs** on the English Messages page. TikTidy looks for loaded conversation rows in one visible list or a same-origin inbox frame. It reads dedicated name and account fields and ignores recognized preview elements. It skips recognized groups, message requests, duplicate identifiers and rows without a conversation identifier or unique profile link. The count covers loaded rows only.

The optional profile check visits linked profiles sequentially and rechecks profile-based matches before deleting. An empty document, redirect or loading indicator cannot establish account status. The three labels describe possible matches, and even an exact match may belong to an active account.

Before acting, TikTidy checks the account, route, chat ID, name, handle and status again. A profile-only reference also requires the original row. Only a chat-specific delete control or a delete item in the reviewed chat’s menu is eligible. A confirmation must concern chat or conversation deletion with a clear cancel option. A message deletion, an unrelated menu or a conflicting identity prevents confirmation.

Verification requires the reviewed row to disappear, plus a fresh success notice or a confirmed deletion with a matching one-row reduction in the list. If a possible change cannot be verified, check Messages manually. No automatic retry or reload recovery is offered for chats.

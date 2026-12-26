# Troubleshooting TikTidy

## The launcher is missing

Check that Tampermonkey lists one enabled TikTidy script with site access to `https://www.tiktok.com/*`. On supported Chromium browsers check [Tampermonkey’s user script guidance](https://www.tampermonkey.net/faq.php?q=Q209). Refresh a normal top-level desktop TikTok tab. TikTidy does not start inside embedded players.

## The account cannot be verified

Sign in through TikTok and open **Profile** from its navigation. Close any open video, login prompt or dialog. Use the English desktop interface. Check that the matching account handle appears in TikTidy before continuing. A profile URL or someone’s display name alone cannot prove account ownership.

## A tab is missing or no items appear

Check whether TikTok offers that tab to the active account. A missing Reposts tab can be a real layout difference. TikTidy will not use the Videos tab as a substitute. A photo-only grid, collections view or unavailable list can also produce no video results. Choose **Posts** inside Favorites where available. See [profile discovery](scanning.md).

## The count seems low

A grid can stall, virtualize content or stop loading without an end marker. Keep the profile visible and rescan after TikTok finishes loading. Review the actual list. **Select all** applies to eligible discovered items, with exclusions respected. Switching sections clears the scan. Filter changes can hide previous selections. Only the visible selected targets enter Review.

## Date, visibility or count filters remove too many items

A missing value is unknown. A rounded label such as **28.1K** is useful for display but cannot prove a numeric threshold. Engagement means likes plus comments plus shares. All three must be known. Date ranges use local calendar days, while age uses elapsed 24-hour periods. Strict older and newer boundaries exclude the selected day. **Keep newest** needs the correct event date for every discovered video and protects ties. Reset filters if TikTok does not supply those values.

## A preview or working page does not open

A private or unavailable video may lack an embedded preview. Use **Open original**. For account operations, supported layouts require readable same-origin pages with a visible account signal. If embedding fails, try **Settings → Use a separate TikTok window**. Keep the working window open and untouched. If TikTok redirects, blocks access or requests verification, stop and follow its normal process. Leave browser security protections in place.

## An action fails or a challenge appears

- **Skipped** means TikTidy found an inactive state, an already private post or explicit unavailability.
- **Failed** means the operation could not be completed. Only eligible pre-change failures offer a reviewed retry.
- **Check manually** means TikTok might already have received a change. Open the original and verify the current state yourself before doing anything else. These items are never automatically replayed.
- **Paused** means the queue is waiting for explicit input. For a challenge, use TikTok’s own verification flow. For a rate limit, stop and wait for TikTok to permit access. For an unsupported control, use TikTok manually.
- **Another tab is busy** means a same-origin lock is active. Stop the other batch or wait for it to finish. Do not launch work from another device to get around the lock.

## The page reloaded

Open **Activity** on the original account. Review the unfinished batch and confirm the remaining targets, or discard it to archive recorded results. If nothing remains, discard to finish archiving. Uncertain work stays excluded. If storage is incomplete, check TikTok manually before clearing local data. Never treat a saved export as a media backup.

## The download link returns 404

Open [the repository copy](../TikTidy.user.js) and follow the [manual installation steps](../README.md#install). Check that the link uses the main branch and the exact file name.

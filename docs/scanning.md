# Profile discovery

Start on your own profile at `www.tiktok.com/@yourname`. Keep TikTok visible while the scan opens a profile tab and scrolls. When you start on another page, TikTidy can open your profile in a separate working view. A site or browser restriction on that view may require the companion window in Settings.

## What the scan counts

The count covers distinct video IDs discovered in the current section. A scan returns to the top, moves by overlapping viewports and observes added or recycled links. Large batches yield between groups of links. If the grid changes, the account changes, or a guard stops the operation, the observer disconnects.

Only an explicit section-empty message or an end-of-list message can confirm the displayed list ended. Silence from the grid yields a partial scan. Slow loading, private or unavailable content, experiments and localization can all affect coverage. Even an end marker describes only what TikTok chose to display. Photo carousels and collection folders are excluded.

| Section | Accepted evidence |
| --- | --- |
| My Posts | Own profile, a posts grid and a video URL belonging to the same account. |
| Reposts | Repost grid, dedicated repost tiles on the selected tab or an associated ARIA panel. An absent tab does not imply zero reposts. |
| Likes | Liked grid, liked tiles on the selected tab or an associated ARIA panel. |
| Favorites | Favorites grid, associated panel or a single grid in the selected Favorites Posts view. A collection name is usable only when the tile labels it. |

TikTidy looks for the signed-in Profile link or an owner-only Edit profile control with a matching username and route. A profile URL alone proves nothing about the viewer. Conflicting account signals halt discovery. Site links are normalized to `https://www.tiktok.com/@creator/video/id` and the numeric ID stays a string. A recommendation or caption link cannot stand in for a video tile.

## Reading filters

- Unavailable values stay unknown. A short count such as **65.7K** can be displayed but cannot satisfy an exact threshold. A missing pin badge does not establish that a video is unpinned.
- Publication, repost, like and favorite dates have independent fields. A timestamp must identify the event and include a time zone. Neither a video ID nor a thumbnail URL establishes when you interacted with a post.
- Captions come from an explicit description or the caption portion of a recognized English cover label. An unlabeled image does not establish an empty caption. The alternate text can be abbreviated by TikTok.
- Only a per-video collection label is usable as a filter. Removing a favorite affects the saved video itself, potentially across collections. The scanner does not open or change collection folders.

## Evidence and scope

A read-only Brave inspection during development found a Profile link wrapping a Profile button, a video grid with creator and sound attribution, rounded views, and the **Latest**, **Popular** and **Oldest** sort controls. The signed-in owner profile showed Videos, Favorites and Liked. Reposts appeared on a public profile and was absent on that owner profile. Favorites exposed Posts and Collections buttons with IDs `posts` and `collections`, and both video and photo routes. These observations establish the visible layout. The signed-in selectors, observer behavior and event-specific metadata paths still require broader live validation.

TikTok describes the [Liked videos tab and privacy settings](https://support.tiktok.com/en/using-tiktok/exploring-videos/liking?lang=en). The following independent projects provide evidence about desktop markup. These attributes are implementation details and can change.

- [Entity0303's selector notes](https://github.com/Entity0303/tiktok-repost-cleaner/blob/main/src/selectors.js) and [eldella's desktop implementation](https://github.com/eldella/Tik-Tok-repost-remove/blob/main/content.js) describe the dedicated repost grid, tiles and selected tab.
- [judge2020's profile examples](https://gist.github.com/judge2020/159d877f71ac028ca7e3af59d82ab9dd) record separate Favorites and Liked lists. [Profile cover label observations](https://greasyfork.org/en/scripts/571250-tiktok-title-precise-date-display/code) illustrate caption attribution and grid badges.
- [An independent desktop project](https://github.com/XSparter/toksweep/blob/main/docs/how-it-works.md) documents the profile navigation link, virtualized tiles and the desktop cinema view. It has no affiliation with this project.

To exercise the scanner against local HTML fixtures, run `node --test test/scan.test.mjs` after `npm ci`. The tests use synthetic account and video data and access no TikTok service.

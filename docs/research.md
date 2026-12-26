# Desktop integration research

This review covers public documentation, source code and product listings. It establishes which workflows exist and where the interface can fail. It does **not** establish that a particular signed-in desktop layout supports a TikTidy action.

## Permission comes first

TikTok's [US Terms of Service, sections 3.4 and 5](https://in.tiktok.com/legal/page/us/terms-of-service/en) (updated July 15, 2026) require written approval for automated data extraction, including export. Violations can result in restricted access or suspension. Even a scan for a dry run can collect data. Running locally in your own session does not supply that approval. Check the terms applicable to your account and region **before scanning**. Where permission is missing, use TikTok's manual controls.

## What the evidence supports

| Workflow | Evidence | Limits for desktop automation |
| --- | --- | --- |
| Reposts | The [TikTok help center](https://support.tiktok.com/en/using-tiktok/exploring-videos/repost) covers removal. The browser projects below describe a profile tab and either a direct button or a Share menu item. | A generic repost button can add a repost. Require an unambiguous removal state for the target video. |
| Likes | [TikTok's guide](https://support.tiktok.com/en/using-tiktok/exploring-videos/liking?lang=en) describes the Liked videos tab and using Like again to reverse it. | A count or unlabelled heart cannot establish that this account likes a video. |
| Favorites | An [independent desktop example](https://gist.github.com/judge2020/159d877f71ac028ca7e3af59d82ab9dd) describes scrolling a Favorites list. TikTok documents a [toggle on another client](https://support.tiktok.com/en/using-tiktok/exploring-videos/tiktok-for-apple-vision-pro?invalid_lang=sv). | Neither source guarantees desktop labels or collection membership. Removing a favorite can affect its availability outside one collection. |
| Published posts | TikTok describes [Studio on desktop](https://newsroom.tiktok.com/helping-creators-bring-creativity-to-life-with-tiktok-studio?lang=en) and its [Posts sidebar](https://support.tiktok.com/en/using-tiktok/growing-your-audience/comment-insights-on-tiktok). It also identifies [Only you as a post audience](https://newsroom.tiktok.com/tiktok-nearby-discover-whats-happening-around-you?lang=en-GB). | Studio and profile pages can have different controls. These sources do not establish a stable privacy menu, confirmation dialog or list of all private posts. An account-wide privacy setting is never a substitute for a post audience. |
| Deletion | The [deletion guide](https://support.tiktok.com/en/using-tiktok/creating-videos/editing-posting-and-deleting?lang=en) describes More options and Delete. Eligible posts may be recoverable in the app for up to 30 days. | Treat deletion as potentially permanent. A missing card could also mean a network error, a changed filter or lost access. Metadata exports cannot restore media. |

## Identity, dates and coverage

TikTok's [video object](https://developers.tiktok.com/docs/en/tiktok-api-v2-video-object) defines an ID as a string and duration in seconds. Even the [reposted-video specification](https://developers.tiktok.com/docs/en/research-api-specs-query-user-reposted-videos) describes `create_time` as the video's publication time. [Portability data](https://developers.tiktok.com/docs/en/data-portability-data-types) lists separate dates for likes and saved videos. These definitions clarify what fields mean. They do not guarantee that any field appears on the website.

Keep IDs as strings, deduplicate across scrolls and review a fixed batch before changing a list. A stalled scroll can reflect a slow or virtualized grid. Report discovered counts and any coverage uncertainty. Missing action dates, pinned posts and alternate sort orders make grid position a poor proxy for chronology.

## Reference projects

These are observations from the linked materials. No third-party software was installed or run, and no source or assets were incorporated.

| Source | Design lesson |
| --- | --- |
| [Entity0303](https://github.com/Entity0303/tiktok-repost-cleaner) | A default dry run and movable controls help review. Its [selector module](https://github.com/Entity0303/tiktok-repost-cleaner/blob/main/src/selectors.js) and README identify different grid hooks, illustrating how quickly selectors age. |
| [Mevmer](https://github.com/Mevmer/tiktok-unrepost) | The author reports skipped entries as removals shift the grid. Its [script](https://github.com/Mevmer/tiktok-unrepost/blob/main/tiktok-unrepost.user.js) distinguishes menu and inline controls. Avoid compensating clicks when state is unclear. |
| [SouthVirginia19](https://github.com/SouthVirginia19/tiktok-repost-remover/blob/main/script.js) | The console loop clicks a matching repost control and advances. A match alone cannot establish the direction or outcome of a toggle. |
| [ravejsreal](https://github.com/ravejsreal/tiktok-repost-remover) | The indexed README describes cursor positioning, color matching and a stop key. A stop control is useful. A pixel color cannot identify a video. |
| [MrCOLINSKI](https://github.com/MrCOLINSKI/TikTok-repost-remover) | The indexed README describes a separate persistent Chromium profile and a local app. A userscript avoids another login environment and local server. |
| [ByeTok](https://chromewebstore.google.com/detail/byetok-remove-all-tiktok/fhiddbmdpiamminpojeefmfonoalancp?hl=en-US) | The store listing advertises batch exclusions and individual video review. It also advertises a daily free quota. Its undo claims do not establish restoration support for deleted posts. |
| [ClearTok](https://cleartok.io/tiktok-cleaner-extension/) | The vendor describes a Share menu flow, a recency filter and an exportable URL log. The listing does not establish how repost dates are obtained. |

Direct GitHub retrieval was unavailable for ravejsreal and MrCOLINSKI. Indexed copies may describe older versions. Commercial feature claims have not been independently verified.

## Browser boundaries

- [Tampermonkey](https://www.tampermonkey.net/) lists Chrome, Edge and Firefox. [Desktop Brave](https://brave.com/learn/what-are-web-browser-extensions/) supports Chrome Web Store extensions. On Chromium, check [Allow User Scripts](https://www.tampermonkey.net/faq.php?q=Q209) if a script does not run. These are compatibility targets, not a browser test matrix.
- A frame's [document](https://developer.mozilla.org/en-US/docs/Web/API/HTMLIFrameElement/contentDocument) is accessible only while it is same-origin. [Frame policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors) and [X-Frame-Options](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/X-Frame-Options) may block loading altogether. A redirect, blocked frame or challenge must stop interaction. Leave browser protections intact.
- [Web Locks](https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API) can coordinate same-origin tabs within a browser profile. They cannot serialize work on other devices, in separate browser profiles or through manual clicks.

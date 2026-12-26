// Only bind a video to a section through that section's grid or selected ARIA panel.
const SCAN_SECTIONS = Object.freeze({
  posts: {
    grid: 'user-post-item-list', tab: 'post-tab', name: /^(?:Videos|Posts)$/i,
    empty: /^(?:No (?:posts|videos) yet|You haven't posted any videos yet)\.?$/i
  },
  reposts: {
    grid: 'user-repost-item-list', tab: 'repost-tab', name: /^Reposts?$/i,
    empty: /^(?:No reposts(?: yet)?|You haven't reposted any videos yet)\.?$/i
  },
  likes: {
    grid: 'user-liked-item-list', tab: 'liked-tab', name: /^(?:Liked(?: videos)?|Likes)$/i,
    empty: /^(?:No liked videos(?: yet)?|You haven't liked any videos yet)\.?$/i
  },
  favorites: {
    grid: 'favorites-item-list', tab: 'favorites-tab', name: /^Favou?rites?$/i,
    empty: /^(?:No favou?rites?(?: yet)?|You haven't added any videos to your favou?rites yet)\.?$/i
  }
});
const SCAN_CARD = '[data-e2e="user-post-item"],[data-e2e="user-repost-item"],[data-e2e="user-liked-item"],[data-e2e="favorites-item"],[role="listitem"],[role="gridcell"],article';
const SCAN_LINK = 'a[href*="/video/"]';
const SCAN_MEDIA = SCAN_LINK + ',a[href*="/photo/"]';
const SCAN_STATUS = '[role="status"],[data-e2e="user-empty-title"],[data-e2e="user-post-empty"],[data-e2e="end-of-list"]';
const SCAN_EXCLUDE = '[hidden],[aria-hidden="true"],[inert],[data-e2e*="recommend"],[data-e2e="video-desc"],[data-e2e*="comment"],[role="dialog"]';

function scanVisible(el) {
  if (!el || !el.isConnected || el.closest('[hidden],[aria-hidden="true"],[inert]')) return false;
  if (el.checkVisibility) return el.checkVisibility({ checkVisibilityCSS: true, checkOpacity: true });
  const win = el.ownerDocument.defaultView;
  for (let parent = el; parent; parent = parent.parentElement) {
    const css = win.getComputedStyle(parent);
    if (css.display === 'none' || css.visibility === 'hidden' || css.visibility === 'collapse' || css.opacity === '0') return false;
  }
  return true;
}

function scanProfileName(url) {
  if (url?.origin !== ORIGIN || url.username || url.password) return null;
  return /^\/@([a-z0-9_.]{1,24})\/?$/i.exec(url.pathname)?.[1].toLowerCase() || null;
}

// A visited page, its title or a creator's profile link alone cannot identify the viewer.
function readAccount(doc) {
  if (doc?.location?.origin !== ORIGIN) return null;
  if ([...doc.querySelectorAll('#header-login-button,[data-e2e="top-login-button"],[data-e2e="nav-login-button"]')].some(scanVisible)) return null;
  const names = new Set();
  const profileLinks = '[data-e2e="nav-profile"],:is(nav,[role="navigation"]) a[aria-label="Profile" i],a[href*="/@"] :is(button,[role="button"])';
  for (const el of doc.querySelectorAll(profileLinks)) {
    if (el.dataset.e2e !== 'nav-profile') {
      if (!/^Profile$/i.test((el.getAttribute('aria-label') || el.textContent).trim())) continue;
      if (el.closest('main,[role="main"],[data-e2e*="suggest"],[data-e2e*="recommend"]')) continue;
    }
    if (el.closest('[data-e2e$="-item-list"],[data-e2e="feed-video"],article,[role="dialog"]')) continue;
    if (!scanVisible(el)) continue;
    const parentLink = el.closest('a[href]');
    if (parentLink) names.add(scanProfileName(parentLink));
    else for (const link of el.querySelectorAll('a[href]')) {
      if (scanVisible(link)) names.add(scanProfileName(link));
    }
  }
  const current = scanProfileName(doc.location);
  if (current && scanVisible(doc.querySelector('[data-e2e="edit-profile-entrance"],[data-e2e="edit-profile"]'))) {
    const title = doc.querySelector('[data-e2e="user-title"]');
    if (scanVisible(title) && title.textContent.trim().toLowerCase().replace(/^@/, '') === current) {
      names.add(current);
    }
  }
  return names.size === 1 ? [...names][0] : null;
}

function scanURL(anchor, account, section) {
  if (anchor.origin !== ORIGIN || anchor.username || anchor.password) return null;
  const match = /^\/@([a-z0-9_.]{1,24})\/video\/([0-9]{1,20})\/?$/i.exec(anchor.pathname);
  if (!match) return null;
  const creator = match[1].toLowerCase();
  if (section === 'posts' && creator !== account) return null;
  return { creator, id: match[2], url: ORIGIN + '/@' + creator + '/video/' + match[2] };
}

function scanThumbnail(img) {
  if (!img || !img.getAttribute('src') && !img.currentSrc) return null;
  try {
    const url = new URL(img.currentSrc || img.src);
    if (url.protocol === 'https:' && !url.username && !url.password &&
      /(?:^|\.)(?:tiktok(?:cdn|cdn-us|cdn-eu|v)?\.com|ttwstatic\.com|byteoversea\.com)$/i.test(url.hostname)) {
      return url.href;
    }
  } catch { /* Some skeletons have an invalid image source. */ }
  return null;
}

function scanCount(text) {
  if (/^\d+$/.test(text) || /^\d{1,3}(?:,\d{3})+$/.test(text)) {
    const value = Number(text.replaceAll(',', ''));
    if (Number.isSafeInteger(value)) return value;
  }
  return null; // A compact figure such as 2.3M cannot support an exact threshold.
}

function scanDuration(text) {
  if (/^\d{1,3}:[0-5]\d(?::[0-5]\d)?$/.test(text)) {
    return text.split(':').reduce((s, part) => s * 60 + Number(part), 0);
  }
  const iso = /^PT(?:(\d{1,3})H)?(?:(\d{1,5})M)?(?:(\d{1,7})S)?$/.exec(text);
  if (!iso || text === 'PT') return null;
  return Number(iso[1] || 0) * 3600 + Number(iso[2] || 0) * 60 + Number(iso[3] || 0);
}

function scanTime(text) {
  // Require an explicit zone. Avoid inferring an event, precision or day from relative labels.
  const day = /^(\d{4}-\d\d-\d\d)T\d\d:\d\d(?::\d\d(?:\.\d{1,3})?)?(?:Z|[+-]\d\d:\d\d)$/.exec(text)?.[1];
  if (!day || !Number.isFinite(Date.parse(day)) || new Date(day).toISOString().slice(0, 10) !== day) return null;
  const ms = Date.parse(text);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : null;
}

const SCAN_AUDIENCE = new Map([['only you', 'private'], ['only me', 'private'], ['everyone', 'public'],
  ['public', 'public'], ['friends', 'friends'], ['followers', 'followers']]);

function scanCardScope(link, grid, account, section, data) {
  let card = link.closest(SCAN_CARD);
  if (!card || !grid.contains(card)) {
    // A tile can be an empty overlay anchor with its cover and counts alongside it.
    card = link;
    for (let wrapper = link.parentElement; wrapper && wrapper !== grid; wrapper = wrapper.parentElement) {
      if (wrapper.querySelector(SCAN_MEDIA) !== link || wrapper.querySelectorAll(SCAN_MEDIA).length !== 1) break;
      if (wrapper.querySelector('img,[data-e2e="video-views"]')) {
        card = wrapper;
        break;
      }
    }
  }
  if (!scanVisible(card)) return null;
  for (const other of card.querySelectorAll(SCAN_LINK)) {
    if (other === link || other.closest(SCAN_EXCLUDE)) continue;
    if (scanURL(other, account, section)?.url !== data.url) return null;
  }
  return card;
}

function scanMetadata(card, link, section) {
  const field = selector => {
    const el = card.querySelector(selector);
    return (el?.getAttribute('datetime') ?? el?.getAttribute('content') ?? el?.textContent)?.trim() ?? null;
  };
  const img = link.querySelector('img') || card.querySelector('img');
  let caption = field('[data-e2e="video-desc"],[itemprop="description"]');
  if (caption === null) {
    // English cover labels may append attribution and music. Never treat an empty alt as a blank caption.
    caption = /^(.+)\screated by .+ with .+$/s.exec(img?.alt || '')?.[1].trim() || null;
  }
  const visibility = field('[data-e2e="video-visibility"]')?.toLowerCase();
  const badges = card.querySelectorAll('[data-e2e="video-card-badge"],[aria-label="Pinned" i]');
  const pinned = [...badges].some(el => /^pinned$/i.test((el.getAttribute('aria-label') || el.textContent).trim()));
  const views = field('[data-e2e="video-views"]');
  return {
    caption, thumbnail: scanThumbnail(img),
    publishedAt: scanTime(field('[itemprop="datePublished"],[data-e2e="video-publish-time"]')),
    repostedAt: section === 'reposts' ? scanTime(field('[data-e2e="repost-time"]')) : null,
    likedAt: section === 'likes' ? scanTime(field('[data-e2e="like-time"]')) : null,
    favoritedAt: section === 'favorites' ? scanTime(field('[data-e2e="favorite-time"]')) : null,
    views: scanCount(views),
    ...(/^\d{1,3}(?:[.,]\d{1,2})?[KMB]$/i.test(views) ? { viewsLabel: views } : {}),
    likes: scanCount(field('[data-e2e="like-count"]')),
    comments: scanCount(field('[data-e2e="comment-count"]')),
    shares: scanCount(field('[data-e2e="share-count"]')),
    duration: scanDuration(field('[data-e2e="video-duration"],[itemprop="duration"]')),
    visibility: SCAN_AUDIENCE.get(visibility) || null,
    pinned: section !== 'posts' ? null : pinned || (card.getAttribute('data-pinned') === 'false' ? false : null),
    collection: section === 'favorites' ? field('[data-e2e="collection-name"]') || null : null
  };
}

function scanTab(doc, spec) {
  const tabs = [...doc.querySelectorAll('[data-e2e="' + spec.tab + '"],[role="tab"]')].filter(el =>
    (el.dataset.e2e === spec.tab || spec.name.test((el.getAttribute('aria-label') || el.textContent).trim())) &&
      !el.closest('[role="dialog"],[aria-modal="true"],article,[data-e2e$="-item-list"]') && scanVisible(el));
  const unique = [...new Set(tabs.map(el => el.closest('[role="tab"]') || el))];
  if (unique.length > 1) throw new SweepError('layout', 'Several profile tabs match. Check the TikTok layout.');
  return unique[0];
}

function scanFavoritePosts(doc) {
  const main = doc.querySelector('main,[role="main"]');
  const posts = main?.querySelector('button#posts,[role="button"]#posts');
  const collections = main?.querySelector('button#collections,[role="button"]#collections');
  if (!scanVisible(posts) || !scanVisible(collections)) return null;
  if (!/^Posts\s*(?:[\d,]+)?$/i.test(posts.textContent.trim()) ||
      !/^Collections\s*(?:[\d,]+)?$/i.test(collections.textContent.trim())) return null;
  const active = '[aria-pressed="true"],[aria-selected="true"],[data-state="active"],[aria-current="true"]';
  if (collections.matches(active) && posts.matches(active)) throw new SweepError('layout', 'The Favorites view is ambiguous.');
  return { posts, inCollections: collections.matches(active) || posts.matches('[aria-pressed="false"],[aria-selected="false"]') };
}

// Some layouts expose a single main grid without any test attribute. Accept it
// only inside the specific Posts subview of the selected Favorites tab.
function scanFavoriteGrid(subview) {
  const main = subview.posts.closest('main,[role="main"]');
  let grid = null;
  for (const link of main.querySelectorAll(SCAN_MEDIA)) {
    if (grid?.contains(link)) continue;
    if (!(subview.posts.compareDocumentPosition(link) & 4) || link.closest(SCAN_EXCLUDE)) continue;
    if (link.closest('[data-e2e$="-item-list"],[role="tabpanel"][aria-hidden="true"]')) continue;
    for (let el = link.parentElement; el && el !== main; el = el.parentElement) {
      if (el.matches('[role="grid"],[role="list"]') || el.ownerDocument.defaultView.getComputedStyle(el).display === 'grid') {
        if (scanVisible(el)) {
          if (grid) throw new SweepError('layout', 'More than one Favorites grid is visible.');
          grid = el;
        }
        break;
      }
    }
  }
  return grid;
}

function scanGrid(doc, spec, tab) {
  if (tab?.getAttribute('aria-selected') === 'false') return null;
  const favorites = spec === SCAN_SECTIONS.favorites ? scanFavoritePosts(doc) : null;
  if (favorites?.inCollections) return null;
  const grids = [...doc.querySelectorAll('[data-e2e="' + spec.grid + '"]')].filter(scanVisible);
  if (grids.length > 1) throw new SweepError('layout', 'More than one matching video grid is visible.');
  if (grids.length) return grids[0];
  if (tab?.getAttribute('aria-selected') !== 'true') return null;
  const panel = doc.getElementById(tab.getAttribute('aria-controls') || '');
  if (panel?.matches('[role="tabpanel"]') && scanVisible(panel)) {
    // An active tab can precede its content. Do not adopt a previous section's grid.
    if (panel.querySelector('[data-e2e$="-item-list"]')) return null;
    const grids = panel.querySelectorAll('[role="grid"],[role="list"]');
    if (grids.length === 1 && scanVisible(grids[0])) return grids[0];
  }
  // Some versions label every tile, but omit the wrapper's test attribute.
  const tileSelector = '[data-e2e="' + spec.grid.slice(0, -5) + '"]';
  const tile = doc.querySelector(tileSelector);
  if (tile && !tile.closest('[data-e2e$="-item-list"]') && scanVisible(tile)
      && !tile.parentElement.matches('html,body,main,[role="main"]')) return tile.parentElement;
  if (favorites) return scanFavoriteGrid(favorites);
  if (spec === SCAN_SECTIONS.posts) {
    const root = doc.querySelector('main,[role="main"]');
    const mainGrids = [...root?.querySelectorAll('[role="grid"]') || []].filter(el =>
      !el.closest(SCAN_EXCLUDE + ',[data-e2e$="-item-list"]') && scanVisible(el) && el.querySelector(SCAN_LINK));
    if (mainGrids.length === 1) return mainGrids[0];
  }
  return null;
}

function scanStatus(root, pattern) {
  return [...root.querySelectorAll(SCAN_STATUS)].some(el =>
    !el.closest(SCAN_CARD) && pattern.test(el.textContent.trim().replaceAll('’', "'")) && scanVisible(el));
}

function scanEmpty(doc, section, tab, grid) {
  if (grid && scanStatus(grid, SCAN_SECTIONS[section].empty)) return true;
  if (tab?.getAttribute('aria-selected') !== 'true') return false;
  if (scanStatus(doc, SCAN_SECTIONS[section].empty)) return true;
  if (section !== 'posts') return false;
  // Require both parts of the owner onboarding prompt on a page with no post links.
  const root = doc.querySelector('main,[role="main"]');
  if (!root || root.querySelector(SCAN_MEDIA)) return false;
  const text = (root.innerText || root.textContent).replace(/\s+/g, ' ');
  return /Upload your first video\s*Your videos will appear here/i.test(text);
}

function scanScrollHost(grid) {
  const doc = grid.ownerDocument;
  for (let el = grid; el && el !== doc.body; el = el.parentElement) {
    if (el.scrollHeight <= el.clientHeight || !el.clientHeight) continue;
    const style = doc.defaultView.getComputedStyle(el);
    if (/^(auto|scroll|overlay)$/.test(style.overflowY || style.overflow)) return el;
  }
  return doc.scrollingElement || doc.documentElement;
}

function scanProfile(options) {
  return scanWalk(options);
}

async function locateProfileVideo({ doc, account, section = 'posts', signal, guard, item }) {
  if (!item) return null;
  const found = await scanWalk({ doc, account, section, signal, guard }, item);
  return found.anchor || null;
}

async function scanWalk({ doc, account, section, signal, guard, onItems }, target) {
  const spec = SCAN_SECTIONS[section];
  if (!Object.hasOwn(SCAN_SECTIONS, section)) throw new SweepError('layout', 'Unknown profile section.');
  const check = () => {
    signal.throwIfAborted();
    guard();
    if (!account || scanProfileName(doc.location) !== account || readAccount(doc) !== account) {
      throw new SweepError('account', 'Open your own profile and check the signed-in account.');
    }
  };
  let clicked = false, clickedPosts = false, grid;
  for (let attempt = 0; attempt < 40; attempt++) {
    check();
    const tab = scanTab(doc, spec);
    grid = scanGrid(doc, spec, tab);
    if (grid) break;
    if (tab?.getAttribute('aria-selected') === 'true') {
      if (scanEmpty(doc, section, tab)) return { complete: true, reason: 'TikTok reports this section is empty.' };
      const subview = section === 'favorites' ? scanFavoritePosts(doc) : null;
      if (subview?.inCollections && !clickedPosts && !subview.posts.matches(':disabled,[aria-disabled="true"]')) {
        check();
        subview.posts.click();
        clickedPosts = true;
      }
    } else if (tab && !clicked) {
      if (tab.matches(':disabled,[aria-disabled="true"]')) throw new SweepError('permission', 'That profile tab is disabled.');
      check();
      tab.click();
      clicked = true;
    }
    await delay(200, signal);
  }
  if (!grid) {
    check();
    if (!scanTab(doc,spec))
      throw new SweepError('layout', 'No '+SECTIONS[section][0]+' tab was found on this profile. The tab may be unavailable or the layout may have changed.');
    throw new SweepError('layout', 'TikTok did not show a recognizable video grid. Check the selected tab on your profile.');
  }

  const start = scanScrollHost(grid);
  if (start.scrollTop > 0) {
    check();
    start.scrollTop = 0;
    await delay(200, signal);
    check();
  }
  const seen = new Set();
  const typedCard = '[data-e2e="' + spec.grid.slice(0, -5) + '"]';
  const typedOnly = !grid.matches('[data-e2e="' + spec.grid + '"]') && !!grid.querySelector(':scope > ' + typedCard);
  const pending = new Set(grid.querySelectorAll(SCAN_LINK));
  // Never scroll or click from an observer. It only marks new/recycled links for the checked loop.
  const observer = new doc.defaultView.MutationObserver(records => {
    for (const change of records) {
      if (change.type === 'attributes') pending.add(change.target);
      for (const node of change.addedNodes) {
        if (node.nodeType !== 1) continue;
        if (node.matches(SCAN_LINK)) pending.add(node);
        for (const child of node.querySelectorAll(SCAN_LINK)) pending.add(child);
      }
    }
  });
  observer.observe(grid, { subtree: true, attributes: true, attributeFilter: ['href'], childList: true });
  try {
    let quiet = 0, sawPhotos = false;
    while (true) {
      check();
      const tab = scanTab(doc, spec);
      if (scanGrid(doc, spec, tab) !== grid) {
        throw new SweepError('layout', 'The selected profile grid changed during the scan.');
      }
      sawPhotos ||= !!grid.querySelector('a[href*="/photo/"]');
      const prevSize = seen.size;
      const items = [];
      let processed = 0;
      for (const link of pending) {
        if (++processed > 96) break;
        pending.delete(link);
        if (!grid.contains(link) || !link.matches(SCAN_LINK) || link.closest(SCAN_EXCLUDE)) continue;
        if (typedOnly && !link.closest(typedCard)) continue;
        const data = scanURL(link, account, section);
        if (!data || seen.has(data.id)) continue;
        const card = scanCardScope(link, grid, account, section, data);
        if (!card) continue;
        if (target) {
          if (data.id === target.id && data.creator === target.creator && data.url === target.url) {
            check();
            return { anchor: link };
          }
          seen.add(data.id);
          continue;
        }
        items.push({ ...data, ...scanMetadata(card, link, section) });
        seen.add(data.id);
      }
      if (items.length) onItems(items);
      if (pending.size) {
        await delay(0, signal);
        continue;
      }
      check();
      const host = scanScrollHost(grid);
      const before = host.scrollTop;
      const bottom = Math.max(0, host.scrollHeight - host.clientHeight);
      if (before < bottom - 1) {
        // Overlap each viewport so virtualized rows are observed before they are recycled.
        host.scrollTop = Math.min(bottom, before + Math.max(1, Math.floor(host.clientHeight * 0.8)));
      }
      quiet = seen.size > prevSize || host.scrollTop > before ? 0 : quiet + 1;
      const busy = grid.matches('[aria-busy="true"]') || grid.querySelector('[aria-busy="true"],[role="progressbar"]');
      if (!busy && before >= bottom - 1 && quiet >= 2) {
        if (!seen.size && !sawPhotos && scanEmpty(doc, section, tab, grid)) return { complete: true, reason: 'TikTok reports this section is empty.' };
        if (scanStatus(grid, /^(?:No more (?:videos|posts|results)|End of (?:list|results))\.?$/i)) {
          if (!seen.size && sawPhotos) return { complete: false, reason: 'Only photo posts were visible. TikTidy scans videos only.' };
          if (!seen.size) return { complete: false, reason: 'The list ended without a recognizable video or empty message.' };
          return { complete: true, reason: 'Reached the end of the visible list.' };
        }
      }
      if (quiet >= (busy || !seen.size ? 40 : 16)) {
        return { complete: false, reason: seen.size
          ? 'TikTok stopped loading videos without confirming the end. Only discovered videos are included.'
          : sawPhotos ? 'Only photo posts were visible. TikTidy scans videos only.'
          : 'No video links appeared. TikTok did not confirm an empty list.' };
      }
      await delay(200, signal);
    }
  } finally {
    observer.disconnect();
  }
}

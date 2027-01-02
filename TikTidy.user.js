// ==UserScript==
// @name         TikTidy
// @namespace    https://github.com/notapples/tiktidy
// @version      0.3.3
// @description  Review and manage TikTok reposts, posts, likes, favorites and DM chats locally, with dry runs and verified batch actions.
// @author       notapples
// @license      MIT
// @match        https://www.tiktok.com/*
// @run-at       document-idle
// @noframes
// @sandbox      DOM
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_listValues
// @homepageURL  https://github.com/notapples/tiktidy
// @supportURL   https://github.com/notapples/tiktidy/issues
// @updateURL    https://raw.githubusercontent.com/notapples/tiktidy/main/TikTidy.user.js
// @downloadURL  https://raw.githubusercontent.com/notapples/tiktidy/main/TikTidy.user.js
// ==/UserScript==

(() => {
'use strict';
if (window.top !== window.self) return;
const VERSION = "0.3.3";
const STYLES = ":host{all:initial!important;position:fixed!important;inset:0!important;z-index:2147483646!important;pointer-events:none!important;display:block!important}\n*{box-sizing:border-box}\n.shell{\n  --bg:#17181b;--field:#202125;--lift:#2a2b30;--hover:#25262a;--fg:#f6f6f7;--sub:#aeafb8;\n  --line:#303136;--accent:#ff4167;--primary:#db1745;--active:#ff5b7c;--good:#56dacf;\n  --tint:#331f29;--alert:#ffcc8a;--note:#30291f;--ring:#60d9dc;\n  color-scheme:dark;color:var(--fg);font:14px/1.45 -apple-system,BlinkMacSystemFont,\"Segoe UI\",Arial,sans-serif;\n  text-align:left;direction:ltr;letter-spacing:normal;-webkit-font-smoothing:antialiased;\n}\n.shell[data-theme=light]{\n  --bg:#fff;--field:#f6f6f8;--lift:#e8e9ed;--hover:#f4f4f6;--fg:#18191e;--sub:#61626e;\n  --line:#e5e6ea;--active:#ca103e;--good:#00756a;--tint:#fff0f3;--alert:#854608;--note:#fff5e7;--ring:#02787b;color-scheme:light\n}\n.dock,.panel{pointer-events:auto;position:fixed;background:var(--bg);border:1px solid var(--line);box-shadow:0 8px 32px #0003,0 24px 80px #0003}\n.panel{width:min(784px,calc(100vw - 28px));height:min(686px,calc(100dvh - 32px));max-height:calc(100vh - 16px);display:flex;flex-direction:column;overflow:hidden;border-radius:18px;isolation:isolate;container-type:inline-size}\n.panel:focus{outline:none}\n.dock{bottom:28px;right:24px;display:flex;align-items:center;gap:3px;border-radius:30px;padding:3px}\n.dock .launch{height:40px;min-width:40px;padding:7px;border-radius:24px}\n.miniCount{font-size:12px;padding-right:5px}\n.dock .tool{color:var(--active)}\nbutton,input,select,a{font:inherit;color:inherit;letter-spacing:inherit;outline-offset:2px}\nbutton,a,select,input[type=checkbox],.switch{cursor:pointer}\nbutton:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible,.list:focus-visible{outline:2px solid var(--ring)}\nbutton,a,.inline,.heading,.bar,.bottom,.pair,.bulk,.searchline,.bounds,.row,.progressHead,.notice,.footnote,.views,.search,.switch{display:flex;align-items:center;gap:9px;min-width:0}\nbutton,a{background:none;border:0;text-decoration:none;font-size:13px;font-weight:600;justify-content:center;gap:7px;white-space:nowrap;padding:0 12px;min-height:34px;border-radius:9px;transition:color .14s,background .14s}\nbutton:hover,a.tool:hover{background:var(--lift);color:var(--fg)}\nbutton:disabled{opacity:.45;pointer-events:none}\nbutton:active:not(:disabled){transform:translateY(1px)}\na:not(.tool){display:inline-flex;color:var(--good);font-weight:500;gap:4px;padding:0;min-height:0;font-size:inherit}\na:not(.tool):hover{text-decoration:underline}\n.tool{width:32px;min-height:32px;padding:0;color:var(--sub);flex:none}\nsvg{flex:none;display:block}\ninput,select{background:var(--field);border:1px solid var(--line);min-height:36px;font-weight:400;font-size:13px;padding:6px 10px;border-radius:9px;min-width:0}\ninput::placeholder{color:var(--sub);opacity:.9}\nselect{font-weight:500;max-width:100%;padding-right:8px}\ninput[type=checkbox]{width:16px;height:16px;min-height:0;accent-color:var(--primary);margin:0;flex:none}\ninput[type=checkbox]:disabled{cursor:default}\ninput[name=confirm]{width:108px;font-weight:600;letter-spacing:.08em}\ninput:disabled,select:disabled{opacity:.5}\n.primary,.danger{background:var(--primary);color:white;min-height:37px;padding:0 17px}\n.primary:hover,.danger:hover{background:#c4103a;color:white}\n.big{min-height:42px;padding:0 20px;font-size:14px}\n.outline{border:1px solid var(--line);background:var(--field)}\n.tinted,.tinted:hover{color:var(--active);background:var(--tint)}\n.quiet,.text,.muted,.views{color:var(--sub)}\n.text{font-size:12px;min-height:28px;padding:0 8px}\n.small{font-size:12px}\nh2,h3,strong,p{margin:0;line-height:1.4}\nh2{font-size:20px;letter-spacing:-.45px;font-weight:700}\nh3{font-size:16px;letter-spacing:-.2px;font-weight:650}\nstrong{font-weight:600}\np{overflow-wrap:anywhere}\n.spacer{flex:1 1 auto}\n.grow{flex:1 1 0;min-height:0}\n.stack{display:flex;flex-direction:column;gap:5px}\n.bar{padding:11px 16px 10px 22px;gap:5px;cursor:move;touch-action:none;user-select:none}\n.brand{font-size:18px;letter-spacing:-.65px;font-weight:750;margin-right:8px}\n.identity{font-size:12px;line-height:1.4;color:var(--sub);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border-left:1px solid var(--line);padding-left:13px}\nnav{display:flex;gap:22px;padding:0 24px;border-bottom:1px solid var(--line);overflow:auto;scrollbar-width:none;flex:none}\n.tab{color:var(--sub);position:relative;border-radius:0;height:43px;padding:0 2px;min-width:max-content;font-weight:550;outline-offset:-3px}\n.tab:hover,.active{background:none;color:var(--fg)}\n.tab.active::after{content:\"\";position:absolute;inset:auto 0 0;height:2px;background:var(--accent);border-radius:3px}\n.tab.active svg{color:var(--active)}\n.heading{padding:18px 24px 14px;gap:8px;flex:none}\n.count,.badge{background:var(--lift);border-radius:7px;color:var(--sub);font-size:12px;font-weight:600;padding:3px 7px;font-variant-numeric:tabular-nums}\n.notice,.footnote{padding:10px 13px;font-size:12.5px;line-height:1.5;border-radius:10px;color:var(--sub);background:var(--field);margin:0 24px 14px;overflow-wrap:anywhere}\n.notice svg,.footnote svg{flex-shrink:0}\n.notice.error{background:var(--note);color:var(--alert);margin-top:10px}\n.footnote{padding:13px 16px;margin-bottom:20px;gap:12px}\n.footnote>svg{color:var(--good)}\n.footnote strong{color:var(--fg)}\n.center{display:flex;align-items:center;justify-content:center;flex-direction:column;text-align:center;gap:13px;overflow:auto;padding:24px}\n.center p{max-width:340px;margin-bottom:7px;line-height:1.55}\n.center>.muted{max-width:450px}\n.emptyMark{width:66px;height:66px;display:grid;place-items:center;background:var(--field);border:1px solid var(--line);border-radius:20px;color:var(--active);margin-bottom:3px}\n.searchline{padding:0 24px;gap:10px}\n.searchline button,.searchline select{height:37px}\n.search{gap:9px;padding:0 12px;color:var(--sub);background:var(--field);border:1px solid var(--line);border-radius:9px;flex:1}\n.search:focus-within{border-color:var(--ring)}\n.search input{padding:0;color:var(--fg);background:none;border:0;flex:1;min-height:35px;outline:none}\n.bulk{padding:9px 24px 8px 16px;gap:3px}\n.list,.scroller{overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:var(--lift) transparent}\n.list{border-top:1px solid var(--line);outline-offset:-3px;overflow-anchor:none}\n.canvas{position:relative}\n.slot{position:absolute;width:100%}\n.row{padding:8px 18px 8px 24px;height:70px;gap:13px;position:relative;isolation:isolate}\n.row:after{content:\"\";position:absolute;inset:auto 24px 0;height:1px;background:var(--line);z-index:-1}\n.row:last-child:after{display:none}\n.row:hover{background:var(--hover)}\n.chosen,.chosen:hover{background:var(--tint)}\n.locked .copy,.locked .cover{opacity:.52}\n.cover{width:41px;height:52px;border-radius:7px;background:var(--lift);flex:none;padding:0;position:relative;overflow:hidden;color:white}\n.cover img{width:100%;height:100%;object-fit:cover;position:absolute;inset:0}\n.cover svg{position:relative;fill:white;stroke:white;filter:drop-shadow(0 1px 3px #0009)}\n.cover:hover svg{scale:1.15}\n.copy{flex:1;min-width:0;display:grid;gap:4px}\n.copy strong,.copy span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}\n.copy strong{font-size:14px;unicode-bidi:plaintext}\n.copy span,.views{font-size:12px;color:var(--sub)}\n.views{font-variant-numeric:tabular-nums;gap:6px}\n.row .tool+.tool{margin-left:-11px}\n.row [aria-pressed=true]{color:var(--good)}\n.bottom{gap:14px;padding:15px 24px;border-top:1px solid var(--line);flex:none;background:var(--bg)}\n.selection{gap:1px;font-variant-numeric:tabular-nums}\n.switch{position:relative;white-space:nowrap;font-weight:500;font-size:13px}\n.switch input{opacity:0;position:absolute}\n.track{display:block;width:32px;height:19px;padding:3px;background:#72747d;border-radius:20px;transition:background .16s}\n.track:before{content:\"\";display:block;width:13px;height:13px;background:white;box-shadow:0 1px 2px #0003;border-radius:50%;transition:transform .16s}\n.switch input:checked+.track{background:#008a83}\n.switch input:checked+.track:before{transform:translateX(13px)}\n.switch input:focus-visible+.track{outline:2px solid var(--ring);outline-offset:2px}\n.actionLabel{font-weight:600;font-size:13px;padding-right:12px;border-right:1px solid var(--line)}\n.settings,.form{padding:4px 24px 24px;display:flex;flex-direction:column;gap:15px}\n.settings h3,.form h3{font-size:14px;margin-top:7px}\n.settings .muted,.form .stack,.form .inline{font-size:13px}\n.pair{justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--line);font-size:13px}\n.fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 16px}\n.bounds{display:grid;grid-template-columns:1.1fr 1fr 1fr;font-size:13px}\n.review{display:flex;flex-direction:column;gap:7px;padding:0 24px 15px}\n.review .notice{margin:4px 0 0}\n.preview{display:grid;grid-template-columns: minmax(200px,45%) 1fr;gap:24px;padding:4px 24px 24px}\n.preview iframe{width:100%;height:100%;min-height:360px;max-height:570px;border:none;background:black;border-radius:12px}\n.preview .notice{margin:10px 0}\n.preview .pair{overflow-wrap:anywhere}\n.history{width:calc(100% - 32px);padding:15px 8px;margin:0 16px;text-align:left;border-bottom:1px solid var(--line);border-radius:5px;font-weight:400}\n.badge.success,.badge.simulated{color:var(--good)}\n.badge.failed,.badge.uncertain{color:var(--active)}\n.progress{padding:32px clamp(20px,8%,80px);gap:22px;font-variant-numeric:tabular-nums}\n.progressHead{width:100%;font-size:18px}\nprogress{width:100%;height:8px;accent-color:var(--accent);border:0;border-radius:8px;background:var(--field);overflow:hidden}\nprogress::-webkit-progress-bar{background:var(--field)}\nprogress::-webkit-progress-value{background:var(--accent)}\n.metrics{display:grid;grid-template-columns:repeat(4,1fr);width:100%;padding:13px 0}\n.metrics strong{font-size:23px}\n.spinner{width:32px;height:32px;border:3px solid var(--lift);border-top-color:var(--accent);border-radius:50%;animation:spin 1s linear infinite}\n@keyframes spin{to{transform:rotate(360deg)}}\n@container (max-width:620px){\n  nav{gap:18px;padding:0 14px}\n  .heading,.searchline,.row,.bottom,.bar,.form,.settings{padding-left:14px;padding-right:14px}\n  .bulk{padding-left:6px;padding-right:12px;overflow-x:auto;scrollbar-width:thin}\n  .bulk>*{flex-shrink:0}\n  .bulk .small,.row .views,.tab svg,.actionLabel{display:none}\n  .notice,.footnote{margin-left:14px;margin-right:14px}\n  .row{gap:8px}\n  .bottom{flex-wrap:wrap;gap:8px}\n  .bottom .spacer{min-width:0}\n  .bottom .primary{margin-left:auto}\n  .bottom:has(select[name=action]) .selection{flex-basis:100%;flex-direction:row;align-items:center;gap:10px}\n  .searchline{flex-wrap:wrap;gap:7px}\n  .searchline .search{flex-basis:100%}\n  .searchline select{flex:1}\n  .preview{display:flex;flex-direction:column}\n  .heading{flex-wrap:wrap}\n  .heading button{padding:0 8px}\n  .fields{grid-template-columns:1fr}\n  .history{flex-wrap:wrap;white-space:normal}\n  .switch{white-space:normal}\n}\n@media(max-height:500px){\n  .panel{overflow:auto}\n  .grow{min-height:180px}\n  .bar,.bottom{padding-top:6px;padding-bottom:6px}\n}\n@media(prefers-reduced-motion:reduce){*,:before{animation:none!important;transition:none!important}}\n.saveRow{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;padding:8px 24px;border-top:1px solid var(--line);font-size:13px}\n.saveRow label{flex:1 1 345px;white-space:nowrap}\n.saveRow select{flex-shrink:1}\n@container (max-width:520px){\n  .saveRow{padding:6px 14px}\n  .saveRow label{justify-content:space-between}\n  .saveRow button{margin-left:auto}\n}\n\n.dmStart{align-items:center;gap:10px}\n.dmStart button{margin-top:8px}\n.dmTypes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:0 24px}\n.dmType{cursor:pointer;display:flex;align-items:center;gap:10px;border:1px solid var(--line);padding:12px;border-radius:11px}\n.dmType:has(:checked){background:var(--field)}\n.dmType:hover{border-color:var(--sub)}\n.dmType .stack{gap:2px}\n.dmInfo{display:grid;gap:3px;padding:12px 24px 0}\n@container (max-width:620px){\n  .dmTypes,.dmInfo{padding-left:14px;padding-right:14px}\n  .dmTypes{gap:5px}\n  .dmType{flex-wrap:wrap;gap:5px;padding:8px;font-size:12px}\n  .dmType .stack{width:100%;order:1}\n  .heading:has([name=checkProfiles]) .switch{order:1;width:100%}\n}";

// src/base.js
const ORIGIN = 'https://www.tiktok.com';
const SECTIONS = {
  reposts: ['Reposts', 'unrepost', 'repostedAt', 'Repost'],
  posts: ['My Posts', 'private', 'publishedAt', 'Publication'],
  likes: ['Likes', 'unlike', 'likedAt', 'Like'],
  favorites: ['Favorites', 'unfavorite', 'favoritedAt', 'Favorite'],
  dms: ['DMs','deleteChat']
};
const REPOST_OPTIONS = {
  unrepost:'Don’t save',
  archive:'TikTidy only',
  favorite:'TikTidy + TikTok Favorites',
  collect:'TikTidy + private TikTok “Reposts”'
};
const sectionOf = action => Object.hasOwn(REPOST_OPTIONS,action) ? 'reposts' :
  Object.keys(SECTIONS).find(k=>SECTIONS[k][1]===action) || 'posts';
const ACTIONS = { deleteChat:'Delete chats', unrepost: 'Remove reposts', archive:'Save links and remove reposts',
  favorite:'Favorite and remove reposts', collect:'Save to Reposts and remove reposts', private: 'Make private', delete: 'Delete posts', unlike: 'Unlike videos', unfavorite: 'Remove favorites' };
class SweepError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

function delay(ms, signal) {
  return new Promise((resolve, reject) => {
    const abort = () => {
      clearTimeout(timer);
      reject(signal.reason || new DOMException('Cancelled', 'AbortError'));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', abort);
      resolve();
    }, ms);
    if (signal?.aborted) abort();
    else signal?.addEventListener('abort', abort, {once: true});
  });
}

function canonical(item) {
  if (!/^[a-z0-9_.]{1,32}$/i.test(item.creator) || !/^\d{1,25}$/.test(item.id))
    throw new SweepError('layout', 'Invalid video reference. Scan again.');
  return ORIGIN + '/@' + item.creator + '/video/' + item.id;
}
function assertTarget(item, action, account) {
  if (action==='deleteChat') {
    if (!account || item.account!==account) throw new SweepError('account','The inbox owner changed.');
    const match=dmMatch(item,item.profile);
    if (!match || match.kind!==item.kind || !Object.hasOwn(DM_KINDS,item.kind) ||
        !/^(?:id:[\w:.-]{1,128}|profile:[\w.]{1,24})$/.test(item.id) || !item.row)
      throw new SweepError('layout','Invalid chat reference. Rescan Messages.');
    return;
  }
  if (!Object.hasOwn(ACTIONS, action) || !item.creator || typeof item.id !== 'string' ||
      item.url !== canonical(item)) throw new SweepError('layout', 'The video address changed.');
  if (['private','delete'].includes(action) && item.creator.toLowerCase() !== account)
    throw new SweepError('account', 'This post does not belong to the active account.');
}
function userMessage(error) {
  return error instanceof SweepError ? error.message : 'Unexpected error. Work halted. Refresh and check TikTok.';
}

// src/scan.js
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

// src/actions.js
// Only operate on controls bound to the requested post. Missing state is not
// "off", a vanished button is not success, and a click is never retried here.
const actionUI = {
  row: '[data-cinema-mode-snap-row]',
  detail: '[data-e2e="video-detail-container"], [data-e2e="browse-video-container"]',
  author: '[data-e2e="video-author-uniqueid"], [data-e2e="browse-username"], [data-e2e="cinema-creator-avatar"]',
  dialog: 'dialog[open], [role="dialog"], [role="alertdialog"], [aria-modal="true"]',
  notices: '[role="alert"], [role="status"], [data-e2e="toast"], [data-e2e="toast-message"]',
  unavailable: '[data-e2e="video-unavailable"], [data-e2e="video-error"], [data-e2e="error-page"], [role="alert"], main h1, main h2',
  menu: '[data-e2e="video-setting"], [data-e2e="cinema-more-menu-trigger"], [data-e2e="browse-action-more"], [data-e2e="video-setting-button"], [data-e2e="video-more-button"]',
  delete: '[data-e2e="video-delete"], [data-e2e="more-menu-popover_delete-content"]',
  confirm: '[data-e2e="video-modal-delete"]',
  private: '[data-e2e="video-privacy-settings"], [data-e2e="more-menu-popover_privacy-settings"]',
  choose: '[data-e2e="video-setting-choose"]',
  option: '[data-e2e="video-watch-list"]',
  done: '[data-e2e="video-setting-down"]',
  exclude: '[data-e2e*="comment"], [aria-label*="comment" i], [data-e2e*="recommend"], [data-e2e="feed-video"], [data-e2e="user-post-item"]',
  tag: '[data-e2e="repost-tag"]',
  tagAction: '[data-e2e="repost-action-tag"]',
  share: '[data-e2e="share-icon"], [data-e2e="browse-share-icon"], button[data-e2e="share-btn"]',
  shareMenuItem: '[data-e2e="share-repost"]',
  unrepost: '[data-e2e="video-share-repost"], [data-e2e="browse-share-repost"], [data-e2e="share-repost"]',
  unlike: '[data-e2e="like-icon"], [data-e2e="browse-like-icon"], [data-e2e="like-button"]',
  unfavorite: '[data-e2e="favorite-icon"], [data-e2e="browse-save-icon"], [data-e2e="browse-favorite-icon"]'
};

async function performAction({ doc, item, action, saveTo, account, signal, guard, commit, refresh }) {
  const fail = (code, message) => { throw new SweepError(code, message); };
  const skipped = reason => ({ status: 'skipped', reason });
  const success = reason => ({ status: 'success', reason });
  const author = item.creator?.toLowerCase();
  const url = new URL(item.url);
  const route = /^\/@([\w.]{1,24})\/video\/(\d{1,20})\/?$/i;
  const requested = url.pathname.match(route);
  const ownerOnly = action === 'delete' || action === 'private';
  if (!['private', 'delete', 'unlike', 'unfavorite', 'unrepost'].includes(action)) fail('layout', 'Unsupported account action.');
  if (!requested || url.origin !== 'https://www.tiktok.com' || url.username || url.password ||
      requested[1].toLowerCase() !== author || requested[2] !== item.id) {
    fail('layout', 'The post URL and the reviewed video do not match.');
  }
  if (ownerOnly && (!account || account.toLowerCase() !== author)) {
    fail('permission', 'This is not a post by the signed-in account.');
  }
  const text = el => el?.textContent?.replace(/\s+/g, ' ').trim() || '';
  function visible(el) {
    if (!el?.isConnected || el.closest('[hidden], [inert], [aria-hidden="true"]')) return false;
    if (el.checkVisibility) return el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
    for (let node = el; node; node = node.parentElement) {
      const style = doc.defaultView.getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return false;
    }
    return true;
  }
  const all = (root, selector) => [...root.querySelectorAll(selector)].filter(visible);
  function one(root, selector) {
    const found = all(root, selector);
    if (found.length > 1) fail('layout', 'More than one matching TikTok control is visible.');
    return found[0];
  }
  const matchesPost = link => {
    const match = link.pathname.match(route);
    return link.origin === url.origin && match?.[1].toLowerCase() === author && match[2] === item.id;
  };
  let committed = false;
  let expected = '';
  let viewer = null;

  const dialogs = () => all(doc, actionUI.dialog).filter(el =>
    !el.querySelector(`[data-cinema-mode-snap-row="${item.id}"]`));

  function repostConfirmation() {
    if (expected !== 'unrepost' || action !== 'unrepost' || !committed) return null;
    const [dialog, extra] = dialogs();
    if (!dialog || extra || !scope()) return null;
    const title = one(dialog, 'h1, h2, h3, [role="heading"]');
    if (!/^remove (?:your )?repost\?$/i.test(text(title))) return null;
    const choices = all(dialog, 'button, [role="button"]');
    const remove = choices.filter(el => /^remove(?: repost)?$/i.test(text(el)));
    return remove.length === 1 && choices.some(el => /^cancel$/i.test(text(el))) ? remove[0] : null;
  }

  function check() {
    signal.throwIfAborted();
    guard();
    if (!matchesPost(doc.location)) fail('layout', 'TikTok navigated away from the reviewed post.');
    for (const el of all(doc, actionUI.notices)) {
      const message = text(el);
      if (/too (?:many|fast)|rate limit|slow down|try again later/i.test(message)) fail('rate', 'TikTok asked you to slow down. Try again later.');
      if (/verify (?:your identity|you are human)|captcha|security check/i.test(message)) fail('challenge', 'Complete TikTok verification before continuing.');
      if (/not allowed|not permitted|permission denied|do not have permission/i.test(message)) fail('permission', 'TikTok did not allow the action.');
      if (/network error|connection (?:lost|error)|something went wrong|failed to/i.test(message)) {
        fail(committed ? 'ambiguous' : 'transient', 'TikTok reported an error loading or saving the post.');
      }
    }
    const open = dialogs();
    if (open.length && (open.length !== 1 || !expected ||
        !(expected === 'unrepost' ? repostConfirmation() : open[0].querySelector(expected)))) {
      fail('dialog', 'TikTok opened an unexpected dialog. Review it manually.');
    }
  }
  const unavailable = () => all(doc, actionUI.unavailable).some(el =>
    /^(?:(?:this |the )?(?:video|post) (?:is |was )?(?:unavailable|not available|deleted|removed|no longer available)|couldn.t find this video)[.!]?$/i.test(text(el)));

  function scope() {
    // Cinema can pre-render the previous and next posts in the same dialog.
    const cinema = doc.querySelector(actionUI.row);
    const root = cinema ? one(doc, `[data-cinema-mode-snap-row="${item.id}"]`) : one(doc, actionUI.detail) || doc;
    if (!root) fail('layout', 'The requested video is not the active cinema row.');
    if (root.dataset?.videoId && root.dataset.videoId !== item.id) fail('layout', 'The video player changed posts.');
    const names = all(root, actionUI.author).map(el => {
      const link = el.closest('a[href]') || el.querySelector('a[href]');
      if (link) return link.pathname.match(/^\/@([\w.]+)\/?$/)?.[1]?.toLowerCase();
      return text(el).match(/^@?([\w.]+)$/)?.[1]?.toLowerCase();
    }).filter(Boolean);
    if (names.some(name => name !== author)) fail('layout', 'The on-screen creator does not match the reviewed video.');
    if (cinema) {
      viewer = root.closest(actionUI.dialog);
      return root;
    }
    const canonical = doc.querySelector('link[rel="canonical"][href]');
    if (canonical && !matchesPost(new URL(canonical.href))) fail('layout', 'The canonical video URL changed.');
    if (!names.length && root.dataset?.videoId !== item.id && !canonical) return null;
    return root;
  }

  // Resolve the node again synchronously just before each click. A promise
  // returned by a waiter is never a license to click a stale node.
  function validateTarget(el) {
    if (!visible(el) || el.closest(':disabled, [aria-disabled="true"], [contenteditable="true"]') ||
        el.closest(actionUI.exclude)) {
      fail('layout', 'The expected control is no longer usable.');
    }
    const targetId = el.closest('[data-video-id]')?.dataset.videoId;
    const rowId = el.closest(actionUI.row)?.dataset.cinemaModeSnapRow;
    if ((targetId && targetId !== item.id) || (rowId && rowId !== item.id)) fail('layout', 'The control belongs to another video.');
    // A standalone page may contain suggested posts with identical controls.
    const article = el.closest('article, [role="article"]');
    if (!rowId && article) {
      const links = all(article, 'a[href*="/video/"]').filter(link => route.test(link.pathname));
      if (links.some(link => !matchesPost(link)) ||
          (!links.length && !targetId && !all(article, actionUI.author).length)) {
        fail('layout', 'Could not bind the video control to the reviewed post.');
      }
    }
  }
  function click(resolve, changes = false) {
    check();
    const el = resolve();
    validateTarget(el);
    if (changes && !committed) {
      commit();
      committed = true;
    }
    check();
    if (resolve() !== el) fail('layout', 'The control changed before the action.');
    validateTarget(el);
    el.click();
  }
  async function wait(read, message, ms = 4500, missingToggle = false) {
    const end = Date.now() + ms;
    for (let tries = Math.ceil(ms / 150); tries > 0; tries--) {
      check();
      const value = read();
      if (value) return value;
      await delay(150, signal);
      if (Date.now() >= end) break;
    }
    check();
    const error = new SweepError(committed ? 'ambiguous' : 'layout', message);
    if (missingToggle && !committed) error.missingToggle = true;
    throw error;
  }
  const missing = 'TikTok did not expose a supported control for this video.';
  const unknown = 'The change could not be verified. Check this video manually.';
  check();
  if (unavailable()) return skipped('Video unavailable or removed.');
  await wait(() => unavailable() || scope(), missing);
  if (unavailable()) return skipped('Video unavailable or removed.');

  if (!ownerOnly) {
    const labels = {
      unrepost: [/^(?:undo|remove|delete) (?:your )?repost$/i, /^(?:add )?repost(?: this video)?$/i],
      unlike: [/^(?:unlike|remove like)(?: (?:this )?(?:video|post))?$/i, /^like(?: (?:this )?(?:video|post))?$/i],
      unfavorite: [/^(?:remove from (?:your )?favorites|unfavorite)$/i, /^(?:add to (?:your )?favorites|favorite)$/i]
    };
    let shareOpened = false;
    function readToggle(kind = action) {
      const states = labels[kind];
      const root = scope();
      if (!root) return null;
      const markers = [...root.querySelectorAll(actionUI[kind])].filter(el =>
        !el.closest(actionUI.exclude) && visible(el.closest('button,[role="button"]') || el));
      if (markers.length > 1) fail('layout', 'Multiple video actions match this post.');
      let marker = markers[0];
      if (!marker && kind === 'unrepost' && shareOpened) {
        const portal = one(doc, actionUI.shareMenuItem);
        if (portal && !portal.closest(actionUI.row)) marker = portal;
      }
      if (!marker && kind !== 'unrepost' && root !== doc) {
        const accessible = kind === 'unlike'
          ? 'button[aria-pressed][aria-label^="Like video" i], button[aria-label^="Unlike video" i]'
          : 'button[aria-label^="Remove from Favorites" i], button[aria-label^="Add to Favorites" i]';
        const candidates = all(root, accessible).filter(el => !el.closest(actionUI.exclude));
        if (kind === 'unlike' && root.matches(actionUI.row)) {
          for (const el of all(root, 'button[aria-pressed]')) {
            const name = el.getAttribute('aria-label') || text(el);
            if (!el.closest(actionUI.exclude) && /^[\d,.]+[KMB]? likes?$/i.test(name)) candidates.push(el);
          }
        }
        if (candidates.length === 1) marker = candidates[0];
      }
      const tag = kind === 'unrepost' && one(root, actionUI.tag);
      const tagButton = kind === 'unrepost' && one(root, actionUI.tagAction);
      if (!marker) {
        const tagLabel = tagButton && (tagButton.getAttribute('aria-label') || tagButton.title || text(tagButton));
        if (tag && tagButton && root.matches?.(actionUI.row) && /^you reposted(?: this)?$/i.test(text(tag)) &&
            (!tagLabel || states[0].test(tagLabel)) && tagButton.getAttribute('aria-pressed') !== 'false') {
          return { node: tagButton, on: true, tagged: true };
        }
        return null;
      }
      const node = marker.closest('button,[role="button"]') || marker;
      const signals = new Set();
      let removalLabel = false;
      const pressedState = node.getAttribute('aria-pressed') ?? marker.getAttribute('aria-pressed');
      for (const el of new Set([node, marker])) {
        const pressed = el.getAttribute('aria-pressed');
        if (pressed === 'true' || pressed === 'false') signals.add(pressed === 'true');
        for (const label of [el.getAttribute('aria-label'), el.title, text(el)]) {
          const normalized = label?.trim()
            .replace(/[.,]?\s+[\d.,KMB]+ (?:likes?|added to favorites)$/i, '').replace(/\.$/, '');
          if (states[0].test(normalized)) {
            removalLabel = true;
            signals.add(true);
          }
          // A toggle named "Like video" may keep that name while pressed.
          const staticName = kind === 'unlike' && pressedState === 'true' && /^like video$/i.test(normalized);
          if (!staticName && states[1].test(normalized)) signals.add(false);
        }
      }
      if (signals.size !== 1 || (signals.has(false) && (tag || tagButton))) return null;
      if (kind === 'unrepost' && signals.has(true) && !removalLabel) return null;
      return { node, on: signals.has(true), pressed: pressedState };
    }
    // Only open a recognized Share menu. Never choose a recipient, fall
    // through to the first menu item or treat a generic repost icon as active.
    function revealRepost() {
      if (action !== 'unrepost' || readToggle() || one(doc, actionUI.shareMenuItem)) return;
      const share = () => {
        const root = scope();
        if (!root || one(root, actionUI.tagAction) || one(root, actionUI.unrepost)) return null;
        const icon = one(root, actionUI.share);
        const button = icon?.closest('button,[role="button"]');
        const name = button?.getAttribute('aria-label') || text(button);
        return /^share(?: video)?(?: [\d,.]+[KMB]? shares?)?$/i.test(name) ? button : null;
      };
      if (share()) {
        click(share);
        shareOpened = true;
      }
    }
    revealRepost();
    const noToggle = 'No unambiguous active or inactive state was visible.';
    const first = await wait(readToggle, noToggle, 4500, true);
    await delay(350, signal);
    check();
    let current = readToggle();
    if (!current || current.on !== first.on) fail('layout', 'The action state changed while the post was loading.');
    if (!current.on) return skipped('Already removed.');
    const saveFavorite = action==='unrepost' && (saveTo==='favorite' || saveTo==='collect');
    const favorite = () => readToggle('unfavorite');
    const saveError = 'Could not verify Favorites. Repost removal was not started.';
    const collectionError = 'Could not verify the private Reposts collection. Repost removal was not started.';

    // Accept only an explicit, post-scoped collection picker. A folder name
    // by itself, a lock icon or a generic success toast cannot prove privacy.
    async function collection(verifyOnly) {
      const trigger = () => {
        const root=scope();
        return root && root!==doc && one(root,
          'button[aria-label="Manage collections" i], button[aria-label="Add to collection" i]');
      };
      await wait(trigger,collectionError);
      click(trigger);
      expected='[role="checkbox"], input[type="checkbox"]';
      function picker() {
        const dialog=dialogs()[0];
        if (!dialog || !scope()) return null;
        validateTarget(dialog);
        const title=one(dialog,'h1,h2,h3,[role="heading"]');
        if (!/^(?:manage collections|add to collections?)$/i.test(text(title))) return null;
        return dialog;
      }
      function membership() {
        const dialog=picker();
        if (!dialog) return null;
        const names=el=>[el.getAttribute('aria-label'),text(one(el,'[data-e2e="collection-name"]'))].filter(Boolean);
        const rows=all(dialog,expected).filter(el=>names(el).includes('Reposts'));
        if (rows.length!==1) return null;
        const node=rows[0];
        validateTarget(node);
        if (names(node).some(name=>name!=='Reposts')) return null;
        const privacy=[node.getAttribute('aria-description'),text(one(node,'[data-e2e="collection-privacy"]'))].filter(Boolean);
        if (!privacy.length || !privacy.every(value=>/^(?:private|only you)$/i.test(value))) return null;
        const aria=node.getAttribute('aria-checked');
        const checked=node.matches('input') ? String(node.checked) : aria;
        if (!['true','false'].includes(checked) || node.indeterminate || (aria!==null && aria!==checked)) return null;
        return {node,on:checked==='true'};
      }
      const entry=await wait(membership,collectionError);
      if (!entry.on) {
        if (verifyOnly) fail('ambiguous',collectionError);
        click(()=>{
          const row=membership();
          return row && !row.on && row.node===entry.node ? row.node : null;
        },true);
        await wait(()=>membership()?.on,collectionError);
      }
      const done=()=>{
        if (!membership()?.on) return null;
        const buttons=all(picker(),'button').filter(el=>/^(?:done|save)$/i.test(text(el)));
        return buttons.length===1 ? buttons[0] : null;
      };
      await wait(done,collectionError);
      click(done,true);
      await wait(()=>!dialogs().length,collectionError);
      expected='';
    }
    if (saveFavorite) {
      if (!refresh) fail('layout',saveError);
      validateTarget(current.node);
      const initial=await wait(favorite,saveError);
      await delay(350,signal);
      check();
      const state=favorite();
      if (!state || state.on!==initial.on || !readToggle()?.on) fail('layout',saveError);
      validateTarget(state.node);
      if (!state.on) {
        click(()=>{
          const next=favorite();
          return next && !next.on && next.node===state.node && readToggle()?.on ? next.node : null;
        },true);
        await wait(()=>favorite()?.on,saveError);
      }
      if (saveTo==='collect') {
        validateTarget(favorite()?.node);
        await collection(false);
      }
      check();
      doc=await refresh();
      shareOpened=false;
      viewer=null;
      await wait(scope,saveError);
      await wait(()=>favorite()?.on,saveError);
      if (saveTo==='collect') {
        validateTarget(favorite()?.node);
        await collection(true);
      }
      revealRepost();
      await wait(()=>readToggle()?.on,saveError);
      await delay(350,signal);
      check();
      current=readToggle();
      if (!current?.on) fail('layout',saveError);
    }
    const before = new Set(all(doc, actionUI.notices).map(text));
    click(() => {
      if (saveFavorite) {
        const saved=favorite();
        if (!saved?.on) fail('layout',saveError);
        validateTarget(saved.node);
      }
      const result = readToggle();
      return result?.on && result.node === current.node ? result.node : null;
    }, true);
    if (action === 'unrepost') expected = 'unrepost';
    const changed = () => {
      const next = readToggle();
      if (next?.on === false) {
        // A missing aria-pressed attribute during hydration cannot prove
        // that a pressed heart became unpressed.
        return action !== 'unlike' || current.pressed !== 'true' || next.pressed === 'false';
      }
      if (!current.tagged) return false;
      const root = scope();
      return root?.matches?.(actionUI.row) && !one(root, actionUI.tag) && !one(root, actionUI.tagAction) &&
        all(doc, actionUI.notices).some(el => !before.has(text(el)) && /^(?:repost removed|removed (?:your )?repost)[.!]?$/i.test(text(el)));
    };
    if (shareOpened) {
      await delay(450, signal);
      check();
      if (!repostConfirmation()) revealRepost();
    }
    const outcome = await wait(() => repostConfirmation() ? 'confirm' : changed(), unknown);
    if (outcome === 'confirm') {
      click(repostConfirmation, true);
      await wait(() => !dialogs().length && changed(), unknown);
    }
    expected = '';
    if (refresh) {
      check();
      doc = await refresh();
      viewer = null;
      shareOpened = false;
      await wait(scope, unknown);
      revealRepost();
      await wait(() => readToggle()?.on === false && changed(), unknown);
    }
    await delay(650, signal);
    check();
    if (!changed()) fail('ambiguous', unknown);
    if (saveFavorite && !favorite()?.on) fail('ambiguous','Check Favorites and repost status manually.');
    if (saveTo==='collect') return success('Verified private Reposts membership and removal.');
    if (saveTo==='favorite') return success('Verified Favorites and repost removal.');
    if (saveTo==='archive') return success('Saved link locally and verified repost removal.');
    return success('TikTok confirmed removal.');
  }

  // Owner menus are often portalled outside the video row. Accept only a
  // freshly opened, post-specific menu, never a page-wide Delete text match.
  function menuItem() {
    const row = one(doc, actionUI[action]);
    if (!row) return null;
    const button = one(row, 'button, [role="menuitem"]') || row;
    const label = button.getAttribute('aria-label') || text(button);
    return (action === 'delete' ? /^delete(?: (?:video|post))?$/i : /^privacy settings$/i).test(label) ? button : null;
  }
  async function openMenu() {
    const trigger = () => {
      const root = scope();
      return root && one(root, actionUI.menu);
    };
    const node = await wait(trigger, missing);
    if (menuItem() || one(doc, actionUI.confirm) || one(doc, actionUI.choose)) fail('dialog', 'An account menu was already open.');
    if (node.dataset.e2e === 'video-setting') {
      check();
      if (trigger() !== node) fail('layout', missing);
      validateTarget(node);
      node.dispatchEvent(new doc.defaultView.MouseEvent('mouseover', { bubbles: true }));
    } else {
      click(trigger);
    }
    await wait(menuItem, 'No supported owner menu was found for this video.');
  }
  await openMenu();
  if (action === 'delete') {
    const before = new Set(all(doc, actionUI.notices).map(text));
    // Journal before the menu choice too. A changed layout might make this
    // the final destructive step instead of opening a confirmation.
    click(() => scope() && menuItem(), true);
    expected = actionUI.confirm;
    function confirmation() {
      const confirm = one(doc, actionUI.confirm);
      if (!confirm || !scope()) return null;
      const dialog = confirm.closest(actionUI.dialog);
      if (!dialog || dialog === viewer || !/\bdelete\b/i.test(text(dialog)) ||
          !/\b(?:video|post)\b/i.test(text(dialog)) || !/^delete$/i.test(text(confirm))) return null;
      return confirm;
    }
    await wait(confirmation, 'Missing post deletion confirmation. Check this video manually.');
    click(confirmation, true);
    const receipt = () => !one(doc, actionUI.confirm) && all(doc, actionUI.notices).some(el =>
      !before.has(text(el)) && /^(?:(?:your )?(?:post|video) (?:was |has been )?(?:successfully )?deleted(?: successfully)?|successfully deleted (?:your )?(?:post|video))[.!]?$/i.test(text(el)));
    await wait(receipt, unknown);
    if (refresh) {
      expected = '';
      check();
      doc = await refresh();
      viewer = null;
      await wait(unavailable, unknown);
    }
    return success('TikTok confirmed deletion.');
  }

  function privacyValue() {
    const picker = one(doc, actionUI.choose);
    if (!picker || !scope()) return null;
    const value = text(picker.querySelector('p') || picker);
    if (!/^(?:everyone|public|friends(?: \(.*\))?|followers|only you)$/i.test(value)) return null;
    return { picker, private: /^only you$/i.test(value) };
  }
  async function openPrivacy() {
    click(() => scope() && menuItem());
    expected = actionUI.choose;
    return wait(privacyValue, 'TikTok did not show the current post visibility.');
  }
  if ((await openPrivacy()).private) return skipped('Already set to Only you.');
  click(() => privacyValue()?.picker);
  const option = () => {
    const options = all(doc, actionUI.option).filter(el => /^only you$/i.test(text(el)));
    return options.length === 1 && privacyValue()?.private === false ? options[0] : null;
  };
  await wait(option, 'No unique Only you option was found.');
  click(option, true);
  await wait(() => privacyValue()?.private, unknown);
  const save = () => {
    const button = one(doc, actionUI.done);
    return privacyValue()?.private && /^(?:done|save)$/i.test(text(button)) ? button : null;
  };
  await wait(save, unknown);
  click(save, true);
  await wait(() => !one(doc, actionUI.choose), unknown);
  expected = '';
  if (refresh) {
    check();
    doc = await refresh();
    viewer = null;
  }
  await delay(650, signal);
  await openMenu();
  if (!(await openPrivacy()).private) fail('ambiguous', unknown);
  return success('Reopened privacy settings and verified Only you.');
}

// src/dms.js
// Inbox data stays in memory. Never derive a target from a display name, list
// position, last message, or a member of a group chat.
const DM_KINDS = {deleted:'Deleted', blocked:'Blocked', banned:'Banned'};
const DM_LIST = '[data-e2e="dm-new-conversation-list"]';
const DM_CONVERSATION = '[data-e2e="dm-new-conversation-item"]';
const DM_NICK = '[data-e2e="dm-new-conversation-nickname"]';
const DM_ROW = DM_LIST+' '+DM_CONVERSATION+',[data-e2e="chat-list-item"],[data-e2e="conversation-item"],[data-e2e="chat-item-container"][data-chat-id],[role="listitem"][data-conversation-id]';
const DM_NAME = '[data-e2e="chat-list-item-name"],[data-e2e="chat-list-item-nickname"],[data-e2e="conversation-title"],[data-e2e="chat-name"],[data-e2e="conversation-name"],[data-e2e="chat-nickname"],[data-e2e="user-name"],[class*="PName"],[class*="SpanNickName"]';
const dmVisible = (root,selector)=>[...root.querySelectorAll(selector)].filter(scanVisible);
const DM_IGNORE='[data-e2e*="preview"],[data-e2e*="last-message"],[data-e2e="chat-item"],[data-e2e="message-content"],[data-e2e="chat-list-item-message"],[class*="LastMessage"]';
const dmFields=(row,selector)=>dmVisible(row,selector).filter(el=>!el.closest(DM_IGNORE) && el.closest(DM_ROW)===row);
const dmText = el=>el?.textContent.replace(/\s+/g,' ').trim() || '';
const dmFail = message=>{throw new SweepError('layout',message);};
function dmOnly(nodes) { return nodes.length===1 ? nodes[0] : null; }
function dmValue(root,selector) {
  const elements=root.matches?.(DM_ROW) ? dmFields(root,selector) : dmVisible(root,selector);
  const values=new Set(elements.map(dmText).filter(Boolean));
  return values.size>1 ? null : [...values][0] || '';
}

function dmStatus(value) {
  if (/^account not found[.!]?$/i.test(value)) return 'blocked';
  if (/^(?:(?:this )?account (?:has been |is )?(?:permanently )?banned|banned account)[.!]?$/i.test(value)) return 'banned';
  if (/^(?:deleted account|(?:this )?account (?:has been |is )?(?:deleted|deactivated))[.!]?$/i.test(value)) return 'deleted';
  return '';
}

function dmMatch({name,handle,accountStatus},profile='') {
  if (profile==='active' || profile==='unknown') return null;
  if (accountStatus && !dmStatus(accountStatus)) return null;
  const explicit=dmStatus(accountStatus) || dmStatus(name);
  if (explicit && profile && explicit!==profile) return null;
  if (explicit || profile) return {kind:profile || explicit, evidence:profile?'Profile':'Account label'};
  if (/^@?user\s*\d{5,}$/i.test(name) || (/^@?user$/i.test(name) && /^user\d{5,}$/i.test(handle))) return {kind:'banned',evidence:'Name only'};
  if (/^@?user$/i.test(name)) return {kind:'deleted',evidence:'Name only'};
  return null;
}

function dmIdentity(row) {
  if (row.matches(DM_CONVERSATION)) {
    // Virtualized rows can be recycled. Require the direct chat and its wrapper to agree.
    const key=row.dataset.convId;
    if (!/^0:1:\d{1,24}:\d{1,24}$/.test(key) ||
        row.parentElement?.dataset.conversationId!==key ||
        (row.id && row.id!=='more-action-icon-'+key)) return '';
    return 'id:'+key;
  }
  const key=row.dataset.conversationId || row.dataset.chatId || row.dataset.userId || row.dataset.conversationShortId;
  if (key) return /^[\w:.-]{1,128}$/.test(key) ? 'id:'+key : '';
  const links=dmFields(row,'a[href]');
  if (row.matches('a[href]')) links.push(row);
  const ids=new Set();
  for (const a of links) {
    if (a.origin!==ORIGIN || !/^\/messages(?:\/[\w:.-]+)?\/?$/.test(a.pathname)) continue;
    const url=new URL(a.href);
    const id=url.searchParams.get('conversation_id') || url.searchParams.get('conversationId') ||
      /^\/messages\/(\d+)\/?$/.exec(a.pathname)?.[1];
    if (id && /^[\w:.-]{1,128}$/.test(id)) ids.add(id);
  }
  if (ids.size) return ids.size===1 ? 'id:'+[...ids][0] : '';
  const handles=new Set(links.map(scanProfileName).filter(Boolean));
  return handles.size===1 && !/^user$/.test([...handles][0]) ? 'profile:'+[...handles][0] : '';
}

function dmRead(row,account) {
  if (row.matches('[data-is-group="true"],[aria-label*="group chat" i]') ||
      row.querySelector('[data-e2e*="group"],[data-e2e="chat-members"],[data-e2e="group-avatar"]') ||
      row.closest('[data-e2e="message-requests"],[data-e2e="chat-item"],[role="dialog"]')) return null;
  const type=row.dataset.conversationType || row.dataset.chatType;
  if (type && !/^(?:direct|private|single|1)$/i.test(type)) return null;
  const id=dmIdentity(row);
  if (row.matches(DM_CONVERSATION)) {
    // The adjacent, unmarked paragraph is the message preview. Never use its text or links.
    const nick=dmOnly(dmFields(row,DM_NICK));
    const name=dmText(nick);
    if (!id || !name || name.length>100) return null;
    const links=dmFields(row,'a[href]').filter(a=>a.closest(DM_NICK+',[data-e2e="dm-new-conversation-avatar"]'));
    const handles=new Set(links.map(scanProfileName).filter(Boolean));
    if (handles.size>1 || handles.has(account)) return null;
    return {id,name,handle:[...handles][0] || '',accountStatus:'',account};
  }
  const name=dmValue(row,DM_NAME);
  const status=dmValue(row,'[data-e2e="account-status"],[data-e2e="chat-account-status"]');
  const label=dmValue(row,'[data-e2e="chat-username"],[data-e2e="user-unique-id"]');
  if (!id || name===null || status===null || label===null || name.length>100 ||
      (!name && !/^@?user\d{5,}$/i.test(label))) return null;
  const handles=new Set(dmFields(row,'a[href]').map(scanProfileName).filter(Boolean));
  if (label && /^@?[\w.]{1,24}$/.test(label)) handles.add(label.replace(/^@/,'').toLowerCase());
  if (handles.size>1 || handles.has(account)) return null;
  const handle=[...handles][0] || '';
  return {id,name:name || label,handle,accountStatus:status,account};
}

function dmInbox(doc,account) {
  checkPage(doc,account,true);
  if (!/^\/messages\/?$/.test(doc.location.pathname)) dmFail('Open TikTok Messages and scan again.');
  const docs=[doc];
  for (const frame of dmVisible(doc,'iframe')) {
    const child=frame.contentDocument;
    if (child?.location.origin===ORIGIN && dmVisible(child,DM_ROW).length) docs.push(child);
  }
  const matches=docs.filter(d=>dmVisible(d,DM_ROW).length);
  if (!matches.length) dmFail('Messages is open, but TikTidy couldn’t find any chat rows. Wait for names to appear and scan again. If chats are visible, this layout may be unsupported.');
  const inbox=dmOnly(matches);
  if (!inbox || dmVisible(inbox,DM_LIST).length>1) dmFail('Multiple chat lists detected. Close any extra inbox panels and scan again.');
  if (inbox!==doc) {
    checkPage(inbox,null);
    if (readAccount(inbox) && readAccount(inbox)!==account) throw new SweepError('account','The inbox account changed.');
  }
  return inbox;
}

function dmProfile(doc,handle) {
  if (scanProfileName(doc.location)!==handle || doc.readyState==='loading' ||
      dmVisible(doc,'main [aria-busy="true"],main [role="progressbar"]').length) return 'unknown';
  const statuses=dmVisible(doc,'main h1,main h2,[data-e2e="user-status"],[data-e2e="user-error-title"],[data-e2e="error-title"],[data-e2e="user-unavailable"]')
    .map(el=>dmStatus(dmText(el))).filter(Boolean);
  const stats=dmVisible(doc,'[data-e2e="followers-count"],[data-e2e="following-count"],[data-e2e="likes-count"],[data-e2e="user-post-item"],[data-e2e="follow-button"],[data-e2e="user-bio"]:not(:empty)');
  if (stats.length) return 'active';
  if (statuses.length) return new Set(statuses).size===1 ? statuses[0] : 'unknown';
  const title=dmValue(doc,'[data-e2e="user-title"]');
  const nick=dmValue(doc,'[data-e2e="user-subtitle"]');
  if (title && /^@?user$/i.test(title) && (nick==='' || /^@?user$/i.test(nick))) return 'deleted';
  if (/^@?user\d{5,}$/i.test(title) && (nick==='' || /^@?user(?:\d+)?$/i.test(nick))) return 'banned';
  return 'unknown';
}

async function dmInspect(site,handle,signal) {
  const doc=await site.open(ORIGIN+'/@'+handle,signal);
  try {
    let last='';
    for (let i=0;i<8;i++) {
      await delay(300,signal);
      site.guard(signal);
      const state=dmProfile(doc,handle);
      if (state==='active' || (state!=='unknown' && state===last && i>=3)) return state;
      last=state;
    }
    return 'unknown';
  } finally { site.closePage(); }
}

function dmCurrent(doc,item) {
  const row=dmOnly(dmVisible(doc,DM_ROW).filter(el=>dmIdentity(el)===item.id));
  const now=row && dmRead(row,item.account);
  if (!now || now.name!==item.name || now.handle!==item.handle || now.accountStatus!==item.accountStatus ||
      (item.id.startsWith('profile:') && row!==item.row)) dmFail('Chat unavailable or changed. Rescan Messages.');
  return row;
}

function dmScroller(inbox) {
  const list=dmOnly(dmVisible(inbox,DM_LIST));
  if (!list) return null;
  for (let node=list.querySelector(DM_CONVERSATION)?.parentElement;node && list.contains(node);node=node.parentElement) {
    if (node.clientHeight && node.scrollHeight>node.clientHeight &&
        /^(auto|scroll|overlay)$/.test(inbox.defaultView.getComputedStyle(node).overflowY)) return node;
  }
  return null;
}

async function dmRestore(doc,item,signal) {
  const inbox=dmInbox(doc,item.account);
  if (inbox!==item.row.ownerDocument) dmFail('Inbox changed. Rescan Messages.');
  const hasRow=()=>dmVisible(inbox,DM_ROW).some(row=>dmIdentity(row)===item.id);
  if (item.scroller && !hasRow()) {
    if (dmScroller(inbox)!==item.scroller) dmFail('Inbox changed. Rescan Messages.');
    item.scroller.scrollTop=item.offset;
    for (let i=0;i<12 && !hasRow();i++) {
      await delay(150,signal);
      if (dmInbox(doc,item.account)!==inbox) dmFail('Inbox changed. Rescan Messages.');
    }
  }
  return dmCurrent(inbox,item);
}

async function scanDMs(options) {
  const {doc,account,signal,onProgress}=options;
  checkPage(doc,account);
  const inbox=dmInbox(doc,account);
  const scroller=dmScroller(inbox);
  const seen=new Set(), skipped=new Set();
  const initial=scroller?.scrollTop;
  let idle=0,limit=true,unknown=0;
  try {
    if (initial) {scroller.scrollTop=0;await delay(500,signal);}
    for (let step=0;step<600;step++) {
      signal.throwIfAborted();
      if (dmInbox(doc,account)!==inbox || (scroller && !scroller.isConnected))
        dmFail('Inbox changed. Rescan Messages.');
      const before=seen.size;
      const stats=await dmWindow(options,inbox,scroller,seen,skipped);
      if (!scroller) return stats;
      unknown+=stats.unknownProfiles;
      onProgress?.(seen.size);
      const pos=scroller.scrollTop;
      const end=pos+scroller.clientHeight>=scroller.scrollHeight-1;
      idle=end && before===seen.size ? idle+1 : 0;
      if (idle>=6) {limit=false;break;}
      if (!end) scroller.scrollTop=pos+Math.ceil(scroller.clientHeight*0.75);
      await delay(end?750:450,signal);
    }
    if (!seen.size) dmFail('No readable chats found. Wait for names to appear and try again.');
    return {complete:false,reason:'Checked '+countText(seen.size)+' unique chats. '+
      (skipped.size?countText(skipped.size)+' unresolved IDs. ':'')+
      (unknown?countText(unknown)+' inconclusive profile checks. ':'')+
      (limit?'Scroll limit reached.':'No more chats loaded.')};
  } finally {
    if (scroller?.isConnected && doc.location.pathname.startsWith('/messages')) scroller.scrollTop=initial;
  }
}

async function dmWindow({doc,account,signal,onItems,inspect},inbox,scroller,seen,skipped) {
  const offset=scroller?.scrollTop;
  const rows=dmVisible(inbox,DM_ROW);
  const counts=new Map();
  for (const row of rows) {
    const id=dmIdentity(row);
    counts.set(id,(counts.get(id)||0)+1);
  }
  let unsupported=0,unknownProfiles=0;
  for (const [index,row] of rows.entries()) {
    if (index && index%50===0) {
      await delay(0,signal);
      if (inbox!==dmInbox(doc,account)) dmFail('Inbox changed. Rescan Messages.');
    }
    signal.throwIfAborted();
    if (!row.isConnected || !scanVisible(row)) {unsupported++;continue;}
    const key=dmIdentity(row);
    if (scroller && seen.has(key)) continue;
    const info=dmRead(row,account);
    if (!info || counts.get(info.id)!==1) {
      if (key) skipped.add(key);
      unsupported++;continue;
    }
    skipped.delete(key);
    seen.add(key);
    let profile='';
    if (inspect && info.handle) {
      profile=await inspect(info.handle,signal);
      signal.throwIfAborted();
      if (inbox!==dmInbox(doc,account)) dmFail('Inbox changed. Rescan Messages.');
      if (profile==='unknown') unknownProfiles++;
    }
    const match=dmMatch(info,profile);
    if (!match) continue;
    const item={...info,...match,row,profile,scroller,offset};
    if (inspect && dmCurrent(inbox,item)!==row) dmFail('The chat list changed. Scan again.');
    onItems([item]);
  }
  const checked=rows.length-unsupported;
  if (scroller) return {unknownProfiles};
  if (!checked && rows.some(row=>row.matches(DM_CONVERSATION)))
    dmFail('No readable, uniquely identified chats. Scroll until names appear and scan again.');
  return {complete:false,reason:'Checked '+countText(checked)+' of '+countText(rows.length)+' loaded chats. '+
    (unsupported?countText(unsupported)+' skipped (missing names or unverified chats). ':'')+
    (unknownProfiles?countText(unknownProfiles)+' inconclusive profile checks. ':'')+'Scroll in Messages and rescan for more.'};
}

// No conversation metadata, profile names or message text in GM storage.
// The existing sequential queue still records intent before a possible change.
function dmJournal() {
  return {
    create(action,dryRun,items) {
      return {action,dryRun,total:items.length,cursor:0,pending:false,elapsed:0};
    },
    save(){},
    append(head,row){ this.appendBlock(head,[row]); },
    appendBlock(head,rows){ head.cursor+=rows.length; head.pending=false; },
    finish(){}
  };
}

const DM_BUTTONS='button,[role="button"],[role="menuitem"],[data-e2e="chat-delete"],[data-e2e="chat-more"]';
const dmLabel=el=>el.getAttribute('aria-label')?.trim() || dmText(el);
const dmButtons=root=>dmVisible(root,DM_BUTTONS).filter(el=>!el.matches(':disabled,[aria-disabled="true"]') &&
  !el.closest(DM_IGNORE) && (!root.matches(DM_ROW) || el.closest(DM_ROW)===root));
const dmDeleteButton=root=>dmOnly(dmButtons(root).filter(el=>/^delete (?:this )?(?:chat|conversation)$/i.test(dmLabel(el)) ||
  (el.dataset.e2e==='chat-delete' && /^delete$/i.test(dmLabel(el)))));

function dmConfirm(dialog,item) {
  const text=dmText(dialog);
  if (!/^(?:are you sure you want to )?delete (?:this |the )?(?:chat|conversation)\?/i.test(text) ||
      /unsend|everyone|both (?:sides|people)|delete (?:this |a )?message|leave group/i.test(text)) return null;
  const bound=dialog.dataset.conversationId || dialog.dataset.chatId || dialog.dataset.userId;
  if (bound && 'id:'+bound!==item.id) return null;
  const name=dmValue(dialog,DM_NAME+','+DM_NICK);
  if (name===null || (name && name!==item.name)) return null;
  if (dmVisible(dialog,'a[href]').map(scanProfileName).some(handle=>handle && handle!==item.handle)) return null;
  const buttons=dmButtons(dialog);
  if (!buttons.some(b=>/^cancel$/i.test(dmLabel(b)))) return null;
  return dmOnly(buttons.filter(b=>/^delete(?: chat| conversation| for me)?$/i.test(dmLabel(b))));
}

async function deleteDM({doc,item,account,signal,commit,inspect}) {
  assertTarget(item,'deleteChat',account);
  const inbox=dmInbox(doc,account);
  if (inbox!==item.row.ownerDocument) dmFail('The inbox changed. Rescan Messages.');
  const start=doc.URL;
  const guard=(dialog=false)=>{
    signal.throwIfAborted();
    if (doc.URL!==start || !/^\/messages\/?$/.test(doc.location.pathname) || !inbox.defaultView ||
        (doc!==inbox && inbox.defaultView.frameElement?.contentDocument!==inbox)) dmFail('Messages changed. Rescan the inbox.');
    checkPage(doc,account,dialog && doc===inbox);
    if (doc!==inbox) {
      checkPage(inbox,null,dialog);
      const owner=readAccount(inbox);
      if (owner && owner!==account) throw new SweepError('account','The inbox account changed.');
    }
    if (doc.defaultView.navigator.onLine===false) throw new SweepError('transient','Connection lost.');
  };
  const current=(dialog=false)=>{
    guard(dialog);
    return dmCurrent(inbox,item);
  };
  const waitFor=async(read,reason)=>{
    for (let i=0;i<25;i++) {
      const result=read();
      if (result) return result;
      await delay(120,signal);
    }
    dmFail(reason);
  };
  await dmRestore(doc,item,signal);
  current();
  if (item.profile && await inspect(item.handle,signal)!==item.profile)
    return {status:'skipped',reason:'Profile changed or unavailable. Rescan to review it.'};
  const row=current();
  row.scrollIntoView?.({block:'nearest'});
  row.dispatchEvent(new inbox.defaultView.MouseEvent('mouseover',{bubbles:true}));
  await delay(150,signal);
  if (current()!==row) dmFail('The inbox refreshed. Scan again.');
  let trigger;
  function removeControl() {
    const live=current();
    if (live!==row) dmFail('The reviewed chat moved. Scan again.');
    let scope=live;
    if (trigger) {
      if (!live.contains(trigger)) dmFail('Chat menu changed.');
      const id=trigger.getAttribute('aria-controls');
      const menu=id && inbox.getElementById(id);
      if (menu?.dataset.conversationId && 'id:'+menu.dataset.conversationId!==item.id) dmFail('Chat menu belongs to another conversation.');
      if (menu && scanVisible(menu) && menu.matches('[role="menu"]') &&
          trigger.getAttribute('aria-expanded')==='true' && !menu.closest(DM_ROW)) scope=menu;
    }
    const del=dmDeleteButton(scope);
    if (del) return del;
    if (trigger) {
      const menu=scope===live ? dmOnly(dmVisible(live,'[role="menu"]')) : scope;
      if (menu) return dmOnly(dmButtons(menu).filter(el=>/^delete$/i.test(dmLabel(el))));
    }
  }
  if (!removeControl()) {
    trigger=dmOnly(dmButtons(row).filter(el=>el.dataset.e2e==='chat-more' ||
      /^(?:more(?: options)?|chat options|conversation options)$/i.test(dmLabel(el))));
    if (!trigger || trigger.getAttribute('aria-expanded')==='true') dmFail('No supported chat menu. Check Messages manually.');
    trigger.click();
    await waitFor(removeControl,'No chat deletion option in the reviewed row.');
  }
  const dialogs=()=>dmVisible(inbox,actionUI.dialog);
  const notices=()=>dmVisible(inbox,actionUI.notices).filter(el=>/^(?:chat|conversation) (?:successfully )?deleted(?: successfully)?[.!]?$/i.test(dmText(el)));
  const prior=new Set(notices());
  const before=new Set(dmVisible(inbox,DM_ROW));
  const button=removeControl();
  if (!button) dmFail('The delete option changed.');
  commit();
  if (removeControl()!==button) dmFail('Chat changed before deletion.');
  button.click();
  let confirmed=false;
  let stable=0;
  await waitFor(()=>{
    guard(true);
    const open=dialogs();
    if (open.length) {
      const dialog=dmOnly(open);
      if (confirmed && dialog===confirmed) return false;
      const confirm=!confirmed && dialog && dmConfirm(dialog,item);
      if (!confirm || current(true)!==row) throw new SweepError('ambiguous','Unexpected chat confirmation. Check Messages manually.');
      confirmed=dialog;
      confirm.click();
      return false;
    }
    const after=dmVisible(inbox,DM_ROW);
    const gone=!row.isConnected && !after.some(el=>dmIdentity(el)===item.id);
    const shrank=after.length>0 && before.size===after.length+1 && after.every(el=>before.has(el));
    const success=notices().some(el=>!prior.has(el)) || (confirmed && shrank);
    stable=gone && success ? stable+1 : 0;
    return stable>=2;
  },'Chat removal could not be verified. Check Messages manually.');
  return {status:'success',reason:'Chat removed from your inbox.'};
}

// src/model.js
const COUNTERS = {views:'Views', likes:'Likes', comments:'Comments', shares:'Shares', duration:'Seconds', engagement:'Engagement'};
const cleanText = x => String(x ?? '').toLowerCase().trim();
const countText = n => n.toLocaleString('en-US');
const timeOf = x => x ? Date.parse(x) : NaN;
const isoNow = () => new Date().toISOString();
const dateOnly = x => Number.isFinite(timeOf(x)) ? new Date(x).toLocaleDateString(undefined, {month:'short',day:'numeric',year:'numeric'}) : 'Unavailable';
function formatTime(ms) {
  const seconds = Math.max(0, Math.ceil(ms/1000));
  if (seconds >= 3600) return Math.floor(seconds/3600) + 'h ' + Math.floor(seconds/60%60) + 'm';
  if (seconds >= 60) return Math.floor(seconds/60) + 'm ' + seconds%60 + 's';
  return seconds + 's';
}

function mergeItems(map, rows, section, account) {
  for (const item of rows) {
    assertTarget(item, SECTIONS[section][1], account);
    if (!map.has(item.id)) map.set(item.id, Object.freeze({...item}));
  }
}

function eligible(item, action) {
  return !(action === 'private' && item.visibility === 'private');
}

function metric(item, key) {
  if (key !== 'engagement') return item[key];
  const totals = [item.likes,item.comments,item.shares];
  return totals.every(Number.isFinite) ? totals.reduce((a,b)=>a+b,0) : null;
}

// Date boundaries use local calendar days. An event date never falls back to publishedAt.
function selectRows(rows, section, filters = {}, sort = 'scan', now = Date.now()) {
  if (section==='dms') return rows.filter(row=>filters[row.kind]!==false);
  const key = SECTIONS[section][2], f = filters;
  const recent = Number(f.keep || 0);
  const from = f.from ? Date.parse(f.from + 'T00:00:00') : -Infinity;
  const to = f.to ? Date.parse(f.to + 'T23:59:59.999') : Infinity;
  const cutoff = f.age ? now - Number(f.age)*86400000 : Infinity;
  const before = f.before ? Date.parse(f.before+'T00:00:00') : Infinity;
  const after = f.after ? Date.parse(f.after+'T23:59:59.999') : -Infinity;
  const useDate = !!(f.from || f.to || f.before || f.after || f.age || recent);
  const bounds = Object.keys(COUNTERS)
    .filter(k => f[k+'Min'] || f[k+'Max'] || f[k+'Min'] === 0 || f[k+'Max'] === 0)
    .map(k => [k, Number(f[k+'Min'] || 0), f[k+'Max'] === '0' || f[k+'Max'] === 0 ? 0 : Number(f[k+'Max'] || Infinity)]);
  const q = cleanText(f.query), creator = cleanText(f.creator).replace(/^@/, '');
  const keywords = cleanText(f.caption).split(/\s+/).filter(Boolean);
  const tags = cleanText(f.tags).split(/[\s,#]+/).filter(Boolean);
  const collection = cleanText(f.collection);
  if (!(from <= to && after < before && from < before && to > after) || !Number.isInteger(recent) || recent < 0 || bounds.some(([,a,b])=>!(a>=0 && a<=b)))
    throw new SweepError('filter', 'Check the date range, counts and minimums.');
  let keepThreshold = Infinity;
  if (recent) {
    const dates = rows.map(x=>timeOf(x[key]));
    if (!dates.every(Number.isFinite))
      throw new SweepError('filter', 'Keep newest needs a reliable ' + SECTIONS[section][3].toLowerCase() + ' date for every item.');
    // Protect all ties at the boundary.
    keepThreshold = dates.sort((a,b)=>b-a)[recent-1] ?? -Infinity;
  }
  const result = rows.filter(x=>{
    if (useDate) {
      const t = timeOf(x[key]);
      if (!(t>=from && t<=to && t>after && t<before && t<cutoff && t<keepThreshold)) return false;
    }
    if (creator && cleanText(x.creator)!==creator) return false;
    if (collection && cleanText(x.collection)!==collection) return false;
    if (f.visibility && x.visibility !== f.visibility) return false;
    if (f.pinned && x.pinned !== (f.pinned === 'yes')) return false;
    if (f.empty && (x.caption == null || cleanText(x.caption))) return false;
    if (q || keywords.length || tags.length) {
      const c = cleanText(x.caption);
      if (q && !(('@'+cleanText(x.creator)+' '+c+' '+x.id).includes(q))) return false;
      if (!keywords.every(k=>c.includes(k))) return false;
      if (tags.length) {
        const found = new Set((c.match(/#[\p{L}\p{N}\p{M}_]+/gu) || []).map(t=>t.slice(1)));
        if (!tags.every(t=>found.has(t))) return false;
      }
    }
    return bounds.every(([k,a,b])=>{
      const n = metric(x,k);
      return Number.isFinite(n) && n>=a && n<=b;
    });
  });
  if (sort === 'creator') result.sort((a,b)=>a.creator.localeCompare(b.creator));
  else if (sort !== 'scan') {
    const value = row => ['recent','oldest'].includes(sort) ? timeOf(row[key]) : metric(row,sort);
    result.sort((a,b)=>{
      const x=value(a), y=value(b);
      if (!Number.isFinite(x) || !Number.isFinite(y)) return Number(Number.isFinite(y))-Number(Number.isFinite(x));
      return sort === 'oldest' ? x-y : y-x;
    });
  }
  return result;
}

function planRows(rows, selected, excluded, action, account) {
  const plan = new Map();
  for (const item of rows) {
    if (!selected.has(item.id) || excluded.has(item.id) || !eligible(item, action)) continue;
    assertTarget(item, action, account);
    plan.set(item.id, Object.freeze({...item}));
  }
  return Object.freeze([...plan.values()]);
}

const FIELDS = ['id','url','creator','caption','publishedAt','repostedAt','savedAt','likedAt','favoritedAt','views','likes','comments','shares','duration','visibility','pinned','collection','action','dryRun','status','timestamp','reason'];
function exportData(items, format) {
  const rows = items.map(item => Object.fromEntries(FIELDS.map(k=>[k,item[k] ?? null])));
  if (format === 'json') return JSON.stringify(rows,null,2);
  const cell = (val,key) => {
    let s=String(val ?? '');
    // Keep long identifiers as text and neutralize spreadsheet formula injection.
    if ((key==='id' && s) || /^[\s\u0000-\u001f\uFEFF]*[=+@\-＝＋－＠]/u.test(s) || /^[\t\r\n]/.test(s)) s="'"+s;
    return '"' + s.replaceAll('"','""') + '"';
  };
  return '\uFEFF'+FIELDS.join(',')+'\r\n'+rows.map(x=>FIELDS.map(k=>cell(x[k],k)).join(',')).join('\r\n')+'\r\n';
}
function download(items, format, label) {
  const url = URL.createObjectURL(new Blob([exportData(items, format)], {type:format==='json'?'application/json':'text/csv;charset=utf-8'}));
  const a=document.createElement('a');
  a.href=url;
  a.download='TikTidy-'+label+'-'+isoNow().slice(0,10)+'.'+format;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}

// src/runtime.js
const PREF_KEY = 'ts:settings';
const preferences = () => ({theme:'dark', notify:false, companion:false, position:null, ...GM_getValue(PREF_KEY,{})});

async function withLease(fn, locks = navigator.locks) {
  if (!locks?.request) throw new SweepError('lock','This browser cannot lock TikTok tabs. Use a browser with Web Locks.');
  return locks.request('TikTidy:exclusive', {ifAvailable:true}, lock => {
    if (!lock) throw new SweepError('lock','Another TikTok tab is busy. Finish or stop that operation first.');
    return fn();
  });
}

function checkPage(doc, account, allowViewer = false) {
  if (!doc?.defaultView || doc.location?.origin !== ORIGIN) throw new SweepError('layout','The TikTok page closed or changed origin.');
  const present = selector => [...doc.querySelectorAll(selector)].some(scanVisible);
  if (present('#captcha-verify-container,[id*="captcha_container"],[data-e2e*="captcha"],iframe[src*="captcha"],iframe[title*="verification" i]'))
    throw new SweepError('challenge','Verification requested. Resolve it on TikTok before continuing.');
  if (/^\/(?:login|signup)(?:\/|$)/.test(doc.location.pathname) || present('#login-modal-title,#header-login-button,[data-e2e="top-login-button"]'))
    throw new SweepError('account','Sign in to TikTok again and reopen your profile.');
  for (const el of doc.querySelectorAll('[role="alert"],[role="status"],[data-e2e="toast"],[data-e2e="toast-message"],main h1,main h2,[role="dialog"] h2')) {
    if (!scanVisible(el)) continue;
    const msg = el.textContent.trim();
    if (/too (?:many|fast)|slow down|rate limit|try again later/i.test(msg)) throw new SweepError('rate','TikTok asked you to wait. Stop and try again later.');
    if (/captcha|verify (?:your|you are)|security check/i.test(msg)) throw new SweepError('challenge','Complete verification on TikTok before continuing.');
    if (/access denied|not permitted|permission denied/i.test(msg)) throw new SweepError('permission','TikTok denied access. Check your account permissions.');
    if (/network error|something went wrong|connection lost/i.test(msg)) throw new SweepError('transient','TikTok reported a connection problem.');
  }
  if (!allowViewer && present('dialog[open],[role="dialog"],[role="alertdialog"],[aria-modal="true"]'))
    throw new SweepError('dialog','Dismiss the unexpected TikTok dialog and check your profile.');
  if (account && readAccount(doc) !== account) throw new SweepError('account','The signed-in account changed or could not be verified.');
}

class Site {
  constructor(account, companion = false) {
    this.account = account;
    this.start = location.href;
    if (companion) {
      this.popup = window.open('about:blank','_blank','popup,width=1100,height=780');
      if (!this.popup) throw new SweepError('layout','The companion window could not open. Check the browser’s popup controls.');
    }
  }

  closePage() {
    this.muteObserver?.disconnect();
    this.frame?.remove();
    this.frame = null;
    this.doc = null;
  }
  dispose() {
    this.closePage();
    if (this.popup && !this.popup.closed) this.popup.close();
  }
  main(signal, movingProfile = false) {
    signal.throwIfAborted();
    if (!movingProfile && location.href !== this.start) throw new SweepError('layout','The main TikTok page changed. Reopen your profile.');
    checkPage(document, this.account);
    if (navigator.onLine === false) throw new SweepError('transient','Connection lost. Check your network.');
  }

  guard(signal, viewer = false) {
    this.main(signal);
    if (!this.doc || this.childDocument() !== this.doc) throw new SweepError('layout','The working page changed unexpectedly.');
    checkPage(this.doc, this.account, viewer);
  }

  childDocument() {
    try {
      return this.popup ? !this.popup.closed && this.popup.document : this.frame?.contentDocument;
    } catch { return null; }
  }

  async open(url, signal) {
    this.main(signal);
    this.closePage();
    const previous = this.childDocument();
    if (this.popup) {
      if (!previous) throw new SweepError('layout','The companion window closed or left TikTok.');
      this.popup.location.replace(url);
    } else {
      const frame = this.frame = document.createElement('iframe');
      frame.title='TikTidy working page';
      frame.tabIndex=-1;
      frame.setAttribute('aria-hidden','true');
      frame.setAttribute('allow',"autoplay 'none'; camera 'none'; microphone 'none'");
      frame.style.cssText='position:fixed!important;left:-1600px!important;top:0!important;width:1280px!important;height:850px!important;pointer-events:none!important;border:0!important';
      frame.src=url;
      document.body.append(frame);
    }
    const target = new URL(url);
    let observed = false;
    for (let i=0; i<90; i++) {
      await delay(200, signal);
      this.main(signal);
      const doc = this.childDocument();
      if (!doc && i>=8) throw new SweepError('layout','Cannot read the TikTok page. Check login or try a companion window in Settings.');
      if (!doc || doc===previous || doc.URL==='about:blank' || !doc.body) continue;
      checkPage(doc,null,true);
      if (doc.location.pathname.replace(/\/$/,'').toLowerCase()!==target.pathname.toLowerCase())
        throw new SweepError('layout','TikTok redirected the working page. Check the video and your login.');
      if (doc !== this.doc) {
        this.doc = doc;
        this.silence(doc);
      }
      if (doc.readyState==='loading') continue;
      observed = true;
      const current = readAccount(doc);
      if (current && current!==this.account) throw new SweepError('account','The working page belongs to another account.');
      if (current) {
        await delay(350, signal);
        this.guard(signal,true);
        return doc;
      }
    }
    throw observed ? new SweepError('account','The working page did not identify the signed-in account. Open your own profile.')
      : new SweepError('transient','Loading TikTok timed out. Check your connection or try a companion window.');
  }

  silence(doc) {
    this.muteObserver?.disconnect();
    const silence = node => {
      if (node.nodeType !== 1) return;
      for (const v of node.matches('video,audio') ? [node] : node.querySelectorAll('video,audio')) {
        v.muted=true;
        v.pause();
      }
    };
    silence(doc.body);
    doc.addEventListener('play',event=>silence(event.target),true);
    this.muteObserver = new doc.defaultView.MutationObserver(records=>{
      for (const change of records) for (const node of change.addedNodes) silence(node);
    });
    this.muteObserver.observe(doc.body,{subtree:true,childList:true});
  }

  async scan(section, signal, onItems, checkProfiles=false,onProgress) {
    if (section==='dms') return scanDMs({doc:document, account:this.account, signal,onItems,onProgress,
      inspect:checkProfiles ? (handle,sig)=>dmInspect(this,handle,sig) : null});
    const profile = ORIGIN+'/@'+this.account;
    const local = !this.popup && scanProfileName(document.location)===this.account;
    const doc = local ? document : await this.open(profile,signal);
    return scanProfile({doc,account:this.account,section,signal,onItems,
      guard:()=>local ? this.main(signal,true) : this.guard(signal)});
  }

  async cinema(item, signal, section='posts') {
    const doc = await this.open(ORIGIN+'/@'+this.account,signal);
    const guard=()=>this.guard(signal);
    const anchor = await locateProfileVideo({doc, account:this.account, signal, guard, item, section});
    guard();
    if (!anchor) throw new SweepError('layout','The reviewed tile could not be found on your profile.');
    if (!anchor.isConnected || anchor.origin+anchor.pathname.replace(/\/$/,'').toLowerCase()!==item.url ||
        (anchor.target && anchor.target!=='_self') || !scanVisible(anchor))
      throw new SweepError('layout','The post link changed before it could be opened.');
    anchor.click();
    for (let i=0;i<40;i++) {
      await delay(150,signal);
      this.guard(signal,true);
      if (doc.location.origin+doc.location.pathname.replace(/\/$/,'').toLowerCase()===item.url) return doc;
    }
    throw new SweepError('layout','TikTok did not open the selected post in the viewer.');
  }

  async perform({item,action,signal,commit}) {
    const account = this.account;
    assertTarget(item,action,account);
    if (action==='deleteChat') return deleteDM({doc:document,item,account,signal,commit,
      inspect:(handle,sig)=>dmInspect(this,handle,sig)});
    const guard = () => this.guard(signal,true);
    const detail = () => this.open(item.url, signal);
    const source = sectionOf(action)==='posts' ? null : sectionOf(action);
    const saveTo = source==='reposts' ? action : null;
    if (saveTo) action='unrepost';
    const cinema = () => this.cinema(item,signal,source || 'posts');
    let sent = false;
    const attempt = async load => {
      const doc=await load();
      guard();
      return performAction({doc,item,action,saveTo,account,signal,guard,
        commit:()=>{ commit();sent=true; },refresh:action==='private'?cinema:detail});
    };
    try {
      return await attempt(source?detail:cinema);
    } catch (error) {
      // Some controls exist only when entering the viewer from a profile tile.
      // Never change views on a guard failure or after a possible mutation.
      if (!source || sent || error.code!=='layout' || !error.missingToggle) throw error;
      guard();
      return await attempt(cinema);
    } finally { this.closePage(); }
  }
}

// src/queue.js
// Keep captions and signed image URLs in memory only. Store reviewed IDs in chunks,
// with a separate small cursor and write-ahead marker for each possible change.
const BLOCK = 128;
const storage = {
  get: key => GM_getValue(key,null),
  put: (key,val) => GM_setValue(key,val),
  remove: key => GM_deleteValue(key),
  keys: () => GM_listValues()
};
function historyRow(item, action, dryRun, result) {
  if (action==='deleteChat') return {id:item.id,action,dryRun,...result,retryable:false,timestamp:isoNow()};
  return {id:item.id,creator:item.creator,url:canonical(item),repostedAt:item.repostedAt ?? null,action,dryRun,...result,timestamp:isoNow()};
}
function progressOf(rows) {
  const counts={done:0,failed:0,skipped:0,uncertain:0};
  for (const row of rows) {
    if (row.status==='failed' || row.status==='uncertain') counts.failed++;
    else if (row.status==='skipped') counts.skipped++;
    else counts.done++;
    if (row.status==='uncertain') counts.uncertain++;
  }
  return counts;
}
class Journal {
  constructor(account, db=storage) {
    if (!/^[a-z0-9_.]{1,24}$/.test(account || '')) throw new SweepError('account','Sign in and open your own TikTok profile.');
    this.prefix='ts:a:'+account+':';
    this.account=account;
    this.db=db;
  }
  read(k) { return this.db.get(this.prefix+k); }
  put(k,v) {
    try {
      this.db.put(this.prefix+k,v);
      if (JSON.stringify(this.read(k)) !== JSON.stringify(v)) throw new Error('Write mismatch');
    }
    catch { throw new SweepError('storage','Could not save progress. Check Tampermonkey storage before continuing.'); }
  }
  // One key per video, independent of the rolling ten-batch history.
  saveRepost(item) {
    assertTarget(item,'unrepost',this.account);
    const key='repost-'+item.id;
    const prior=this.read(key);
    this.put(key,{id:item.id,creator:item.creator,repostedAt:item.repostedAt ?? prior?.repostedAt ?? null,
      savedAt:isoNow()});
  }
  savedReposts() {
    const rows=[];
    for (const key of this.db.keys()) {
      if (!key.startsWith(this.prefix+'repost-')) continue;
      const x=this.db.get(key);
      if (!x || key!==this.prefix+'repost-'+x.id) throw new SweepError('storage','Invalid saved repost.');
      const row={...x,url:canonical(x),collection:'Reposts'};
      assertTarget(row,'unrepost',this.account);
      rows.push(row);
    }
    return rows.sort((a,b)=>timeOf(b.savedAt)-timeOf(a.savedAt));
  }
  get active() { return this.read('active'); }
  create(action, dryRun, items) {
    if (action==='deleteChat') throw new SweepError('storage','Chat plans must stay in memory.');
    if (this.active) throw new SweepError('lock','Review the interrupted batch in Activity before starting another.');
    const id=crypto.randomUUID();
    const seen=new Set();
    for (const x of items) {
      assertTarget(x,action,this.account);
      if (seen.has(x.id)) throw new SweepError('layout','Duplicate video in the reviewed batch.');
      seen.add(x.id);
    }
    if (!items.length) throw new SweepError('layout','Select at least one eligible video.');
    for (let i=0;i<items.length;i+=BLOCK)
      this.put(id+':plan:'+i/BLOCK,items.slice(i,i+BLOCK).map(x=>[x.id,x.creator,x.repostedAt ?? null]));
    const head={id,action,dryRun,total:items.length,cursor:0,pending:false,elapsed:0,started:isoNow()};
    this.save(head);
    return head;
  }
  save(head) {
    this.put('active',head);
    const copy=this.active;
    if (!copy || copy.id!==head.id || copy.cursor!==head.cursor || copy.pending!==head.pending)
      throw new SweepError('storage','Progress could not be verified. Open Activity to check this batch.');
  }
  append(head,row) { this.appendBlock(head,[row]); }
  appendBlock(head,rows) {
    const key=head.id+':results:'+Math.floor(head.cursor/BLOCK);
    const page=(this.read(key)||[]).slice(0,head.cursor%BLOCK);
    if (page.length!==head.cursor%BLOCK) throw new SweepError('storage','Previous results are missing. Check the batch manually.');
    if (!rows.length || page.length+rows.length>BLOCK || (rows.length>1 && !head.dryRun)) throw new SweepError('storage','Invalid results block.');
    page.push(...rows);
    this.put(key,page);
    head.cursor+=rows.length;
    head.pending=false;
    this.save(head);
  }
  readPages(head,kind,length) {
    const rows=[];
    for (let i=0;i<length;i+=BLOCK) {
      const block=this.read(head.id+':'+kind+':'+i/BLOCK);
      if (!Array.isArray(block) || block.length<Math.min(BLOCK,length-i))
        throw new SweepError('storage','Stored batch data is incomplete. Check your account before starting again.');
      rows.push(...block.slice(0,length-i));
    }
    return rows;
  }
  results(head) { return this.readPages(head,'results',head.cursor); }
  recovery() {
    const head=this.active;
    if (!head) return null;
    if (!Number.isSafeInteger(head.total) || head.total<1 || !Number.isSafeInteger(head.cursor) ||
        head.cursor<0 || head.cursor>head.total || typeof head.pending!=='boolean' || typeof head.dryRun!=='boolean' ||
        (head.pending && (head.dryRun || head.cursor===head.total)))
      throw new SweepError('storage','The stored progress is inconsistent. Check your account manually.');
    const seen=new Set();
    const items=this.readPages(head,'plan',head.total).map(([id,creator,repostedAt=null])=>{
      if (seen.has(id)) throw new SweepError('storage','Duplicate target in recovery data. Check your account manually.');
      seen.add(id);
      const x={id,creator,repostedAt,url:canonical({id,creator})};
      assertTarget(x,head.action,this.account);
      return x;
    });
    const results=this.results(head);
    if (results.some((row,i)=>row.url!==items[i].url || row.id!==items[i].id || row.action!==head.action || row.dryRun!==head.dryRun))
      throw new SweepError('storage','The stored results do not match this batch. Check your account manually.');
    if (head.pending && items[head.cursor]) results.push(historyRow(items[head.cursor],head.action,false,
      {status:'uncertain',reason:'Interrupted after recording a possible change. Check manually.'}));
    return {head,items,results,remaining:items.slice(results.length)};
  }
  get history() { return this.read('history') || []; }
  finish(head,results,state) {
    const record={...head,ended:isoNow(),state,...progressOf(results)};
    const next=[record,...this.history.filter(x=>x.id!==head.id)];
    this.put('history',next.slice(0,10));
    this.db.remove(this.prefix+'active');
    this.collect();
  }
  collect() {
    const keep=new Set(this.history.map(h=>h.id));
    const active=this.active?.id;
    for (const key of this.db.keys()) {
      if (!key.startsWith(this.prefix)) continue;
      const [id,kind]=key.slice(this.prefix.length).split(':');
      if (kind && id!==active && (kind==='plan' || !keep.has(id))) this.db.remove(key);
    }
  }
  clearHistory() {
    this.db.remove(this.prefix+'history');
    this.collect();
  }
  clear() {
    for (const key of this.db.keys()) if (key.startsWith(this.prefix) || key===PREF_KEY) this.db.remove(key);
  }
}

class Batch {
  constructor({journal,items,action,dryRun,perform,report=()=>{},pace=3000,recovery=null}) {
    this.journal=journal;
    this.items=items;
    this.action=action;
    this.dryRun=dryRun;
    this.perform=perform;
    this.report=report;
    this.pace=pace;
    this.recovery=recovery;
    this.state='ready';
    this.reason='';
    this.results=[];
    this.saved=0;
    this.failures=0;
  }
  get elapsed() { return this.saved+(this.started==null?0:Date.now()-this.started); }
  get remaining() { return this.items.length-this.results.length; }
  interrupt(state,reason) {
    if (!['running','paused'].includes(this.state)) return;
    this.saved=this.elapsed;
    this.started=null;
    this.state=state;
    this.reason=reason;
    this.ctrl?.abort();
    this.wake?.();
    this.report(this);
  }
  pause(reason='Paused. Check TikTok before resuming.') {
    if (this.state==='running') this.interrupt('paused',reason);
  }
  stop(emergency=false,reason='') {
    this.interrupt('stopped',reason || (emergency ? 'Emergency stop. Check any unverified item manually.' : 'Stopped. Remaining items were cancelled.'));
  }
  resume() {
    if (this.state!=='paused') return;
    this.state='running';
    this.started=Date.now();
    this.reason='';
    this.wake?.();
    this.report(this);
  }
  check(signal) {
    signal.throwIfAborted();
    if (this.state!=='running') throw new SweepError('cancelled','Batch interrupted.');
  }
  record(item,result) {
    const row=historyRow(item,this.action,this.dryRun,result);
    this.head.elapsed=this.elapsed;
    this.journal.append(this.head,row);
    this.results.push(row);
    if (result.status==='failed' || result.status==='uncertain') this.failures++;
    else this.failures=0;
    this.report(this);
  }
  async step(item) {
    this.ctrl=new AbortController();
    const signal=this.ctrl.signal;
    const commit=()=>{
      this.check(signal);
      if (this.head.pending || this.dryRun) throw new SweepError('ambiguous','Duplicate or simulated change blocked.');
      this.head.pending=true;
      this.head.elapsed=this.elapsed;
      this.journal.save(this.head);
      this.check(signal);
    };
    let outcome;
    try {
      if (this.dryRun) {
        // Simulations have no remote effects. Persist a bounded group together.
        await delay(this.results.length<128?60:10,signal);
        this.check(signal);
        const start=this.results.length;
        const size=Math.min(start<128?16:BLOCK,BLOCK-start%BLOCK);
        const block=this.items.slice(start,start+size).map(x=>historyRow(x,this.action,true,
          {status:'simulated',reason:'Planned only. No account controls used.'}));
        this.head.elapsed=this.elapsed;
        this.journal.appendBlock(this.head,block);
        this.results.push(...block);
        this.report(this);
        return;
      } else {
        if (this.results.length) await delay(this.pace,signal);
        this.check(signal);
        if (sectionOf(this.action)==='reposts' && this.action!=='unrepost') this.journal.saveRepost(item);
        for (let attempt=0;attempt<2;attempt++) {
          this.check(signal);
          try {
            outcome=await this.perform({item,signal,action:this.action,commit});
            break;
          } catch(error) {
            if (error.code!=='transient' || attempt || this.head.pending || signal.aborted) throw error;
            await delay(1800,signal);
          }
        }
        this.check(signal);
        if (!outcome || (outcome.status==='success')!==this.head.pending || !['success','skipped'].includes(outcome.status))
          throw new SweepError('ambiguous','The operation returned an inconsistent result.');
      }
    } catch (error) {
      if (error.code==='storage') throw error;
      const interrupted=signal.aborted;
      const uncertain=this.head.pending || error.code==='ambiguous';
      const reason=interrupted ? 'Interrupted after a possible change. Check manually.' : userMessage(error);
      const blocking=['rate','challenge','dialog','account','permission'].includes(error.code);
      if (uncertain || (!interrupted && !blocking)) {
        this.record(item,{status:uncertain?'uncertain':'failed',reason,retryable:!uncertain && ['transient','layout'].includes(error.code)});
      }
      if (!interrupted) {
        if (error.code==='account' || !(error instanceof SweepError) || this.failures>=3)
          this.stop(false,this.failures>=3 ? 'Stopped after three consecutive failures. Check Activity.' : reason);
        else if (blocking || uncertain) this.pause(reason);
      }
      return;
    }
    this.record(item,outcome);
  }
  async run() {
    try { return await this.execute(); }
    catch (error) {
      this.stop(true,userMessage(error));
      if (this.state==='ready') this.state='stopped';
      throw error;
    }
  }
  async execute() {
    if (this.state!=='ready') throw new SweepError('lock','Batch already started.');
    if (this.recovery) {
      const snap=this.journal.recovery();
      const prev=this.recovery.head;
      if (!snap || snap.head.id!==prev.id || snap.head.cursor!==prev.cursor || snap.head.pending!==prev.pending ||
          snap.head.action!==this.action || snap.head.dryRun!==this.dryRun ||
          snap.items.length!==this.items.length || snap.items.some((x,i)=>x.url!==this.items[i].url))
        throw new SweepError('lock','The saved batch changed. Reopen Activity.');
      this.head=snap.head;
      this.results=snap.results;
      this.saved=this.head.elapsed;
      if (this.head.pending) this.journal.append(this.head,this.results.at(-1));
    } else this.head=this.journal.create(this.action,this.dryRun,this.items);
    this.started=Date.now();
    this.state='running';
    this.report(this);
    while (this.state!=='stopped' && this.remaining) {
      if (this.state==='paused') {
        await new Promise(resolve=>{ this.wake=resolve; });
        this.wake=null;
        continue;
      }
      await this.step(this.items[this.results.length]);
    }
    this.saved=this.elapsed;
    this.started=null;
    if (this.state!=='stopped') this.state='finished';
    this.head.elapsed=this.saved;
    this.journal.finish(this.head,this.results,this.state);
    this.report(this);
    return this.results;
  }
}

// src/icons.js
const GLYPHS = {
  reposts:'M4 10V8a3 3 0 0 1 3-3h12m-3-3 3 3-3 3M20 14v2a3 3 0 0 1-3 3H5m3 3-3-3 3-3',
  posts:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  likes:'M12 21 3.6 12.5C-2 6 6 0 12 6c6-6 14 0 8.4 6.5Z',
  favorites:'M5 21V5q0-2 2-2h10q2 0 2 2v16l-7-5z',
  dms:'M21 11a9 8 0 0 1-9 8H9l-5 3 1-6a9 8 0 1 1 16-5ZM8 10h8m-8 4h5',
  activity:'M3 11a9 9 0 1 1 2 7M3 5v6h5m4-4v6l4 2',
  settings:'M9 4 10 2h4l1 2 2 1 2-.2 2 3.4-1.5 2v3.6l1.5 2-2 3.4-2-.2-2 1-1 2h-4l-1-2-2-1-2 .2-2-3.4 1.5-2v-3.6L3 8.2l2-3.4 2 .2zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6',
  filters:'M3 7h6m4 0h8M3 17h11m4 0h3M13 7a2 2 0 1 0-4 0 2 2 0 0 0 4 0m5 10a2 2 0 1 0-4 0 2 2 0 0 0 4 0',
  close:'M6 6l12 12M18 6 6 18', minimize:'M5 12h14',back:'M11 5l-7 7 7 7M4 12h16',
  scan:'M9 3H5q-2 0-2 2v4m18 0V5q0-2-2-2h-4M3 15v4q0 2 2 2h4m6 0h4q2 0 2-2v-4M2 12h20',
  export:'M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
  open:'M14 4h6v6m0-6L10 14m-1-9H5a2 2 0 0 0-2 2v12q0 2 2 2h12q2 0 2-2v-4',
  arrow:'M4 12h16m-6-6 6 6-6 6',
  play:'M7 4v16l13-8z',
  exclude:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 12h8',
  views:'M2 12q10-15 20 0-10 15-20 0M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  check:'M5 12l5 5 10-11',pause:'M8 5v14m8-14v14',stop:'M5 5h14v14H5z',
  info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v.2',
  repeat:'M4 10a8 8 0 1 1 1 7M4 4v6h6',
  down:'M6 9l6 6 6-6', sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  shield:'M12 2 4 5v6c0 6 5 9 8 11 3-2 8-5 8-11V5zM8 12l3 3 5-6',
  logo:'M8 5h13l-8 14H6a3 3 0 0 1-3-3l3-5h7M14 5l-8 14'
};
function icon(key,size=18) {
  const make = tag=>document.createElementNS('http://www.w3.org/2000/svg',tag);
  const svg=make('svg');
  for (const [k,v] of Object.entries({viewBox:'0 0 24 24',width:size,height:size,fill:'none',stroke:'currentColor',
    'stroke-width':key==='logo'?2.6:1.8,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'})) svg.setAttribute(k,v);
  const path=make('path');
  path.setAttribute('d',GLYPHS[key]);
  svg.append(path);
  if (key==='logo') {
    path.setAttribute('stroke','#ff385e');
    const mark=make('path');
    mark.setAttribute('stroke','#2acec6');
    mark.setAttribute('d','M3 5h1M2 10h1');
    svg.append(mark);
  }
  return svg;
}

// Never interpret a caption, account name, error or persisted value as markup.
function h(tag,attrs,...children) {
  const el=document.createElement(tag);
  if (typeof attrs==='string') el.className=attrs;
  else for (const [key,value] of Object.entries(attrs||{})) {
    if (value==null || value===false) continue;
    el.setAttribute(key,value===true?'':String(value));
  }
  el.append(...children.flat().filter(x=>x!=null && x!==false));
  return el;
}
const div=(cls,...children)=>h('div',cls,...children);
const txt=(content,cls='')=>h('span',cls,content);
const btn=(key,label,glyph,cls='',attrs={})=>h('button',{type:'button','data-act':key,class:cls,...attrs},glyph&&icon(glyph,16),label);
const tool=(key,title,glyph,attrs={})=>btn(key,null,glyph,'tool',{title,'aria-label':title,...attrs});
const field=(name,value='',attrs={})=>h('input',{name,value,...attrs});
const optionList=(name,options,value,attrs={})=>h('select',{name,...attrs},Object.entries(options).map(([k,label])=>h('option',{value:k,selected:k===value},label)));
const linkOut=(href,label,cls='')=>h('a',{href,class:cls,target:'_blank',rel:'noopener noreferrer',referrerpolicy:'no-referrer'},label,icon('open',14));
const switcher=(name,checked,label)=>h('label','switch',field(name,'',{type:'checkbox',checked}),txt('','track'),label);

// src/view.js
const STATUS = {failed:'Failed',uncertain:'Check manually',success:'Verified',skipped:'Skipped',simulated:'Simulated'};
const VIS = {public:'Everyone',friends:'Friends',followers:'Followers',private:'Only you'};
const warning = reason=>reason && div('notice',icon('info',16),txt(reason));
const spacer = ()=>div('spacer');
const mini = (s)=>txt(s,'muted small');
const exportsFor = target=>div('inline', ...['csv','json'].map(f=>btn('export',f.toUpperCase(),'export','outline',{ 'data-kind':target,'data-format':f })));
const panelTitle = (title, ...actions)=>div('heading',h('h2','',title),spacer(),...actions);
const subheading = (title,...actions)=>div('heading',tool('back','Go back','back'),h('h2','',title),spacer(),...actions);
const bottom = (...children)=>div('bottom',...children);
const helpLink = ()=>linkOut('https://www.tiktok.com/legal/page/us/terms-of-service/en','TikTok terms');
const infoLine = (title,value)=>div('pair',txt(title,'muted'),txt(value??'Unavailable'));
const nameOf = x=>x.caption || (x.caption==='' ? 'No caption' : 'Video '+x.id);
const eta = n=>formatTime(n*11000);
const dateName = section=>SECTIONS[section][3]+' date';
const labelOf = (n,what='video')=>countText(n)+' '+what+(n===1?'':'s');

function navigation(s) {
  const labels={...Object.fromEntries(Object.entries(SECTIONS).map(([key,v])=>[key,v[0]])),activity:'Activity'};
  return h('nav',{'aria-label':'Library'},...Object.entries(labels).map(([k,v])=>
    btn('tab',v,k,'tab'+(s.tab===k?' active':''),{'data-key':k,'aria-current':s.tab===k?'page':null})));
}

function emptyView(s) {
  const name=SECTIONS[s.tab][0];
  const descriptions={
    reposts:'Find videos you’ve reposted and choose which reposts to remove.',
    posts:'Review your published videos before changing visibility or deleting posts.',
    likes:'Find videos you’ve liked and choose which ones to unlike.',
    favorites:'Choose saved videos to remove from Favorites across your account.'
  };
  return [div('center grow',div('emptyMark',icon(s.tab,34)),
    h('h2','',s.scanned?'No videos found':name),
    h('p','muted',s.scanned?s.coverage:descriptions[s.tab]),
    s.account ? btn('scan',s.scanned?'Scan again':'Scan '+(s.tab==='posts'?'my posts':s.tab),'scan','primary big')
      :div('stack',txt('Sign in to TikTok and open your own profile.'),btn('detect','Check account','repeat','outline'))),
    div('footnote',icon('shield',19),div('',h('strong','','Only scan with permission. '),
      'TikTok’s US terms require written approval for automated extraction, including scans and exports. ',helpLink()))];
}

function tile(x) {
  return btn('preview',[
    x.thumbnail && h('img',{src:x.thumbnail,loading:'lazy',decoding:'async',referrerpolicy:'no-referrer',alt:''}),
    icon('play',15)],null,'cover',{'data-id':x.id,'aria-label':'Preview video '+x.id,title:'Preview video'});
}

function videoRow(s,x,mode,index) {
  const choose=mode==='select', excluded=choose && s.excluded.has(x.id);
  const locked=choose && (!eligible(x,s.action) || excluded);
  const selected=choose && !locked && s.selected.has(x.id);
  const section=mode==='saved' ? 'reposts' : s.review?.section || s.section;
  const date=dateOnly(x[SECTIONS[section][2]]);
  const state= x.visibility && VIS[x.visibility];
  const info=['@'+x.creator, x.pinned?'Pinned':'',state,date && date!=='Unavailable'?date:''].filter(Boolean);
  const views=x.viewsLabel || (Number.isFinite(x.views)?countText(x.views):null);
  const meta=mode==='saved' ? '@'+x.creator+' · '+(date==='Unavailable'?'Repost date unknown':'Reposted '+date)+' · Saved '+dateOnly(x.savedAt) :
    x.status ? x.reason : info.join('   ·   ');
  const tooltip=x.status?meta:info.slice(0,date && date!=='Unavailable'?-1:info.length).join(' · ')+' · '+dateName(section)+' — '+date;
  return h('div',{class:'row'+(selected?' chosen':'')+(locked?' locked':''),'data-index':index,role:'listitem','aria-posinset':index+1,'aria-setsize':s.listSize},
    choose && field('pick','',{type:'checkbox','data-id':x.id,checked:selected,disabled:locked,'aria-label':'Select video '+x.id}),
    tile(x),div('copy',h('strong',{title:nameOf(x)},nameOf(x)),h('span',{title:mode==='saved'?meta:tooltip},meta)),
    x.status ? txt(STATUS[x.status],'badge '+x.status)
      :locked ? mini(excluded?'Excluded':'Already private')
      :views && div('views',icon('views',15),views),
    h('a',{href:x.url,class:'tool',title:'Open original video','aria-label':'Open original video '+x.id,target:'_blank',rel:'noopener noreferrer'},icon('open',16)),
    choose && tool('exclude',excluded?'Include video':'Exclude video',excluded?'repeat':'exclude',{'data-id':x.id,'aria-pressed':String(excluded)}));
}

// Render only the viewport plus overscan. Keyboard users can step through virtual rows.
function itemList(s,rows,mode,dm=false) {
  if (dm && !rows.length) return div('center grow',h('h3','','No matching chats'),mini('Try a different filter.'));
  if (!rows.length) return div('center grow',h('h3','','No matching videos'),mini('Try a different search or filter.'));
  s.listSize=rows.length;
  s.listRows=rows;
  const step=70;
  const slot=div('slot');
  const canvas=div('canvas',slot);
  canvas.style.height=(rows.length*step)+'px';
  const list=h('div',{class:'list grow',role:'list',tabindex:0,'aria-label':labelOf(rows.length,dm?'chat':'video')},canvas);
  let first=-1,last=-1;
  function paint() {
    const a=Math.max(0,Math.floor(list.scrollTop/step)-4);
    const b=Math.min(rows.length,Math.ceil((list.scrollTop+list.clientHeight)/step)+5);
    if (a===first && b===last) return;
    first=a; last=b;
    slot.style.top=a*step+'px';
    slot.replaceChildren(...rows.slice(a,b).map((x,i)=>(dm?dmRow:videoRow)(s,x,mode,a+i)));
  }
  list.addEventListener('scroll',()=>{s.offset=list.scrollTop;paint();},{passive:true});
  list.addEventListener('keydown',e=>{
    const row=e.target.closest('[data-index]');
    if (!row || !['ArrowDown','ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    const next=Number(row.dataset.index)+(e.key==='ArrowDown'?1:-1);
    if (!rows[next]) return;
    list.scrollTop=Math.max(0,next*step-2*step);
    paint();
    const dest=slot.querySelector('[data-index="'+next+'"]');
    (dest.querySelector('input:enabled') || dest.querySelector('button') || dest).focus();
  });
  s.after=()=>{ list.scrollTop=s.offset || 0;paint(); };
  return list;
}

function dmRow(s,x,mode,index) {
  const choose=mode==='select';
  const selected=choose && s.selected.has(x.id);
  const title=x.name+(x.handle && cleanText(x.name).replace(/^@/,'')!==x.handle?' · @'+x.handle:'');
  const ref=x.id.startsWith('id:')?'Chat '+x.id.slice(3):'@'+x.handle;
  const detail=x.reason || x.evidence+' · '+ref;
  return h('div',{class:'row'+(selected?' chosen':''),'data-index':index,tabindex:-1,role:'listitem','aria-posinset':index+1,'aria-setsize':s.listSize},
    choose && field('pick','',{type:'checkbox','data-id':x.id,checked:selected,'aria-label':'Select chat '+title+' '+x.id}),
    div('copy',h('strong',{title},title),h('span',{title:detail},detail)),
    txt(STATUS[x.status] || DM_KINDS[x.kind],'badge '+(x.status || '')),
    mode!=='results' && tool('locate','Show in inbox','scan',{'data-id':x.id}));
}

function dmView(s) {
  const here=/^\/messages\/?$/.test(location.pathname);
  const checking=switcher('checkProfiles',s.checkProfiles,'Check linked profiles on scan');
  if (!s.items.length || !here) return [
    div('center grow',div('emptyMark',icon('dms',34)),h('h2','',here && s.scanned?'No matching chats':'Clean up DMs'),
      h('p','muted',here && s.scanned?s.coverage:'Find chats labeled User, Account not found or @user followed by numbers. Review each match before deleting.'),
      !here ? linkOut(ORIGIN+'/messages','Open TikTok Messages') :
      !s.account ? div('stack','Sign in and make sure your Profile link is visible.',btn('detect','Check account','repeat','outline')) :
      div('stack dmStart',checking,mini('Optional visits to linked profiles can appear in profile view history.'),
        btn('scan',s.scanned?'Scan again':'Scan inbox','scan','primary big'))),
    div('footnote',icon('shield',19),div('','Scan only with permission. TikTidy does not open conversations or save chat data. ',helpLink()))];
  const n=s.plan.length;
  const pending=s.checkedProfiles!==s.checkProfiles;
  const hints={deleted:'User',blocked:'Account not found',banned:'@user + 5 or more digits'};
  return [
    panelTitle('DM cleanup',checking,btn('scan','Rescan','repeat','outline')),
    div('dmTypes',...Object.entries(DM_KINDS).map(([kind,label])=>
      h('label','dmType',field('dmKind',kind,{type:'checkbox',checked:s.filters[kind]!==false}),
        div('stack',h('strong','',label),mini(hints[kind])),spacer(),txt(countText(s.items.filter(x=>x.kind===kind).length),'count')))),
    div('dmInfo',mini(pending?'Rescan to apply your profile check setting. Linked profile visits may be visible to others.':s.coverage),
      mini('Possible matches only. Active accounts can use these names. Use the scan icon to locate a chat.')),
    div('bulk',btn('all','Select filtered ('+countText(s.filtered.length)+')',null,'text'),
      btn('none','Deselect all',null,'text'),spacer(),mini('Results stay in this tab')),
    itemList(s,s.filtered,'select',true),
    bottom(h('strong','',countText(n)+' selected'),spacer(),txt('Live deletion','actionLabel'),
      btn('review',['Review',icon('arrow',16)],null,'primary',{disabled:!n || pending}))];
}

function libraryView(s) {
  if (s.tab==='dms') return dmView(s);
  if (!s.items.length) return emptyView(s);
  const n=s.plan.length, m=s.filtered.length;
  const fcount=Object.keys(s.filters).filter(k=>k!=='query' && !!s.filters[k]).length;
  const scoped=!!(fcount || s.filters.query);
  const dateKnown=s.items.some(x=>x[SECTIONS[s.tab][2]]);
  const sort={scan:'Scan order',creator:'Creator A–Z',views:'Most views',likes:'Most likes'};
  if (dateKnown) Object.assign(sort,{recent:'Newest first',oldest:'Oldest first'});
  return [
    div('heading',h('h2','',SECTIONS[s.tab][0]),txt(countText(s.items.length),'count'),spacer(),
      btn('exportPage','Export','export','quiet'),btn('scan','Rescan','repeat','outline')),
    s.coverage && warning(s.coverage),
    div('searchline',h('label','search',icon('search',17),field('query',s.filters.query,{placeholder:'Search captions, creators or IDs',type:'search','aria-label':'Search videos'})),
      optionList('sort',sort,s.sort,{'aria-label':'Sort videos'}),btn('filters','Filters'+(fcount?' · '+fcount:''),'filters',fcount?'tinted':'outline')),
    div('bulk',btn('all',scoped?'Select filtered ('+countText(m)+')':'Select all',null,'text'),
      btn('invert','Invert',null,'text'),btn('none','Deselect all',null,'text'),scoped && btn('reset','Clear filters',null,'text'),
      spacer(),s.excluded.size>0 && btn('includeAll',s.excluded.size+' excluded · Reset',null,'text'),
      !s.excluded.size && mini(countText(m)+' shown')),
    s.filterError ? div('center grow',warning(s.filterError)) : itemList(s,s.filtered,'select'),
    s.tab==='reposts' && div('saveRow',
      h('label','inline','Save before removal',optionList('saveTo',REPOST_OPTIONS,s.action)),
      btn('saved','Saved reposts','favorites','quiet')),
    bottom(div('stack selection',h('strong','',countText(n)+' selected'),mini(n?'About '+eta(n)+' live':'Choose videos')),
      spacer(),s.tab==='posts'?optionList('action',{private:'Make private',delete:'Delete posts'},s.action,{'aria-label':'Post action'}):txt(ACTIONS[SECTIONS[s.tab][1]],'actionLabel'),
      switcher('dry',s.dry,'Dry run'),btn('review',['Review',icon('arrow',16)],null,'primary',{disabled:!n}))
  ];
}

function filtersView(s) {
  const f=s.filters;
  const labeled=(label,el)=>h('label','stack',label,el);
  const input=(name,label,type='text',extra={})=>labeled(label,field(name,f[name],{type,...extra}));
  const menu=(name,label,choices)=>labeled(label,optionList(name,choices,f[name]||''));
  const key=SECTIONS[s.tab][2], available=s.items.filter(x=>x[key]).length;
  const col=[...new Set(s.items.map(x=>x.collection).filter(Boolean))].sort();
  const groups=div('form scroller grow',
    h('h3','',dateName(s.tab)),mini((available?countText(available)+' of '+countText(s.items.length)+' available. ':'Unavailable on these videos. ')+
      (key==='publishedAt'?'Use local calendar dates.':'Publication dates are never substituted.')),
    div('fields',
      input('from','From, inclusive','date',{disabled:!available}),
      input('to','Through, inclusive','date',{disabled:!available}),
      input('after','Newer than','date',{disabled:!available}),
      input('before','Older than','date',{disabled:!available}),
      menu('age','Older than',{'':'Any age',30:'30 days',60:'60 days',90:'90 days',180:'180 days',365:'365 days'}),
      input('keep','Keep newest','number',{min:0,placeholder:'Number of videos',disabled:available!==s.items.length})),
    h('h3','','Content'),
    div('fields',input('creator','Creator','text',{placeholder:'@username'}),input('caption','Caption contains','text',{placeholder:'All words'}),
      input('tags','Hashtags','text',{placeholder:'#travel #city'}),
      menu('pinned','Pinned',{'':'Any',yes:'Pinned',no:'Not pinned'}),
      menu('visibility','Visibility',{'':'Any',...VIS}),
      col.length>0 && menu('collection','Collection',Object.fromEntries([['','Any'],...col.map(v=>[v,v])]))),
    h('label','inline',field('empty','',{type:'checkbox',checked:!!f.empty}),'Only videos with an explicitly empty caption'),
    h('h3','','Performance'),
    mini('Engagement adds likes, comments and shares. Unknown or rounded values cannot pass a numeric filter.'),
    ...Object.entries(COUNTERS).map(([k,label])=>div('bounds',txt(label),
      ...['Min','Max'].map(bound=>field(k+bound,f[k+bound],{type:'number',min:0,placeholder:bound,'aria-label':label+' '+bound})))),
    mini('All conditions must match. Keep newest protects ties and requires dates for every discovered video.'));
  groups.querySelector('[name=age]').disabled=!available;
  return [subheading('Filters'),groups,bottom(btn('reset','Reset filters',null,'quiet'),spacer(),btn('apply','Apply filters','check','primary'))];
}

function reviewView(s) {
  const {rows,action,dryRun,recovery}=s.review;
  const dm=action==='deleteChat';
  const deletion=(dm || action==='delete') && !dryRun;
  const n=labelOf(rows.length,dm?'chat':action==='delete'?'post':'video');
  return [subheading(dryRun?'Review dry run':'Review changes',!dm && exportsFor('review')),
    div('review',h('h3','',(deletion?'Delete '+n:ACTIONS[action]+' · '+n)+' · @'+s.account),
      dm ? mini('Check each chat carefully. A name or missing profile cannot prove a deletion, block or ban.') : mini('About '+eta(rows.length)+' live. Exports contain metadata only, never video files.'),
      action==='archive' && mini('Keep links in TikTidy’s private Reposts list on this browser before removal.'),
      action==='favorite' && mini('Keep local links and verify TikTok Favorites before removal. No TikTok folder is selected.'),
      action==='collect' && mini('Create a private Reposts collection on TikTok first. TikTidy keeps local links and adds Favorites. If private membership can’t be verified, the favorite may remain and the repost stays.'),
      recovery && warning('Interrupted batch. Only the remaining items are listed. Any uncertain item is excluded.'),
      warning(dryRun?'Simulation only. This lists the exact targets. No account changes or live eligibility checks.':
        dm?'This permanently removes the selected chats from your inbox only. TikTidy cannot restore them. Results stay in this tab only.':
        deletion?'You are deleting '+n+'. Recovery may be limited or unavailable. Save any videos you want to keep first.':
        {private:'Sets the audience to Only you. People who could previously view these posts will lose access.',
         unrepost:'Removes your reposts. Original videos stay with their creators.',
         unlike:'Removes your likes from these videos.',
         unfavorite:'Removes the selected videos from Favorites, which can affect collections.'}[sectionOf(action)==='reposts'?'unrepost':action])),
    itemList(s,rows,'review',dm),
    bottom(deletion?h('label','inline','Type DELETE',field('confirm','',{autocomplete:'off',maxlength:6,'aria-label':'Type DELETE'})):mini('Keep this tab open and active.'),
      spacer(),btn('start',dryRun?'Run simulation':deletion?'Delete '+n:'Confirm '+n,null,deletion?'danger':'primary',{disabled:deletion}))];
}

function previewView(s) {
  const x=s.preview;
  const section=x.savedAt ? 'reposts' : s.review?.section || (x.action ? sectionOf(x.action) : s.section);
  return [subheading('Preview',linkOut(x.url,'Open original')),div('scroller grow preview',
    h('iframe',{src:ORIGIN+'/player/v1/'+x.id+'?autoplay=0&rel=0',title:'TikTok preview',referrerpolicy:'no-referrer',allowfullscreen:true}),
    div('stack',h('h3','','@'+x.creator),h('p','',nameOf(x)),
      infoLine('Video ID',x.id),infoLine('Published',dateOnly(x.publishedAt)),
      section!=='posts' && infoLine(dateName(section),dateOnly(x[SECTIONS[section][2]])),
      infoLine('Visibility',VIS[x.visibility]),infoLine('Pinned',x.pinned==null?null:x.pinned?'Yes':'No'),
      x.savedAt && infoLine('Saved locally',dateOnly(x.savedAt)),
      x.collection && infoLine('Collection',x.collection),
      x.status && infoLine(STATUS[x.status],x.reason),
      ...Object.entries(COUNTERS).map(([k,v])=>infoLine(v,k==='views' && x.viewsLabel || metric(x,k))),
      warning('If playback is unavailable here, open the original on TikTok.')))];
}

function progressView(s) {
  const b=s.batch, paused=b.state==='paused';
  return [panelTitle(b.dryRun?'Dry run':ACTIONS[b.action],mini('Keep this tab open and active')),
    div('grow center progress',div({class:'progressHead',role:'status','aria-live':'polite'},txt(paused?'Paused':b.dryRun?'Simulating':'Working'),spacer(),h('strong',{id:'ratio'})),
      h('progress',{max:b.items.length,value:b.results.length,'aria-label':'Batch progress'}),
      div({class:'metrics',id:'counts'}),div({id:'clock',class:'muted'}),
      div({id:'current',class:'muted'}),warning(b.reason)),
    bottom(btn('panic','Emergency stop','stop','danger',{title:'Alt + Shift + X'}),spacer(),btn('stop','Stop',null,'outline'),
      btn(paused?'resume':'pause',paused?'Resume':'Pause',paused?'play':'pause','primary'))];
}

function settingsView(s) {
  const p=s.prefs;
  return [subheading('Settings',mini('v'+VERSION)),div('scroller grow settings',
    h('h3','','Appearance'),
    h('label','pair','Panel theme',optionList('theme',{dark:'Dark',light:'Light',site:'Match TikTok'},p.theme)),
    div('pair','Panel position',btn('recenter','Center panel',null,'outline')),
    h('h3','','Operations'),
    switcher('notify',p.notify,'Notify me when a batch ends'),
    switcher('companion',p.companion,'Use a separate TikTok window'),
    mini('Try a separate window if embedded pages cannot load. Keep it open and leave its controls alone. Live actions always require review.'),
    h('h3','','Privacy'),
    h('p','muted','DM results stay in this tab. Your script manager stores preferences, unfinished video work and the last ten video batches per account.'),
    div('inline',btn('clear','Clear local data',null,'outline',{disabled:!s.account}),helpLink()),
    mini('Use only where authorized. Alt + Shift + X stops work immediately.'))];
}

function activityView(s) {
  if (!s.account) return [div('center grow','Open your signed-in profile to see Activity.')];
  const history=s.journal.history;
  const shown=history.filter(x=>!s.historyFilter || (s.historyFilter==='dry' ? x.dryRun : !x.dryRun && x.action===s.historyFilter));
  const pending=s.journal.active;
  return [panelTitle('Activity',optionList('historyFilter',{'':'All batches',dry:'Dry runs',...Object.fromEntries(Object.entries(ACTIONS).filter(([k])=>k!=='deleteChat'))},s.historyFilter,{'aria-label':'Filter activity'}),
    btn('saved','Saved reposts','favorites','quiet'),
    btn('clearHistory','Clear history',null,'quiet',{disabled:!history.length})),
    pending && div('notice',txt('Unfinished batch · '+ACTIONS[pending.action]),spacer(),btn('recover','Review',null,'outline'),btn('discard','Discard',null,'quiet')),
    shown.length ? div('scroller grow',...shown.map(x=>btn('details',[
      div('stack',h('strong','',(x.dryRun?'Dry run · ':'')+ACTIONS[x.action]),mini(new Date(x.ended).toLocaleString()+' · '+x.state)),
      spacer(),mini(x.done+' done · '+x.failed+' failed · '+x.skipped+' skipped'),icon('arrow',16)],null,'history',{'data-id':x.id}))) :
    div('center grow',icon('activity',38),h('h3','','No matching activity'),mini('Batch results appear here after you finish or stop.'))];
}

function resultView(s) {
  const {rows,head}=s.summary;
  const dm=head.action==='deleteChat';
  const stats=progressOf(rows);
  const listed=rows.filter(x=>!s.status || x.status===s.status);
  const retry=rows.some(x=>x.retryable && x.status==='failed');
  return [subheading(head.state==='stopped'?'Batch stopped':head.dryRun?'Dry run complete':'Batch results',!dm && exportsFor('results')),
    div('review',h('h3','',ACTIONS[head.action]+' · '+formatTime(head.elapsed)),
      mini(stats.done+(head.dryRun?' simulated':' verified')+'   ·   '+stats.failed+' failed   ·   '+stats.skipped+' skipped   ·   '+(head.total-rows.length)+' remaining'),
      stats.uncertain>0 && warning(stats.uncertain+' unverified. Check these items manually. They won’t be retried.')),
    itemList(s,listed,'results',dm),
    bottom(optionList('status',{'':'All results',...STATUS},s.status,{'aria-label':'Filter results'}),spacer(),
      retry && btn('retry','Review retryable items','repeat','outline'),btn('back','Done','check','primary'))];
}

// src/app.js
function mount() {
  const host=h('div',{'data-tiktidy':''});
  const root=host.attachShadow({mode:'closed'});
  const shell=div('shell');
  root.append(h('style','',STYLES),shell);
  document.documentElement.append(host);
  const s={prefs:preferences(),tab:'reposts',section:'reposts',screen:'',open:false,account:null,
    batch:null,scanning:null,busy:false,error:'',historyFilter:'',status:'',offset:0};
  const $=sel=>root.querySelector(sel);
  const input=name=>$('[name="'+name+'"]');
  let tick=null,drag=null,positionBefore=null;
  let identityTimer=null;
  function reset(tab) {
    Object.assign(s,{section:tab,tab,screen:'',items:[],filtered:[],plan:[],scanned:false,coverage:'',
      selected:new Set(),excluded:new Set(),action:SECTIONS[tab][1],dry:true,filters:{},sort:'scan',offset:0,
      checkProfiles:false,checkedProfiles:false,saved:[],review:null,preview:null,summary:null,listRows:[],batch:null,filterError:''});
  }
  const landing=()=>/^\/messages\/?$/.test(location.pathname)?'dms':'reposts';
  reset(landing());
  function syncAccount() {
    const account=readAccount(document);
    if (account===s.account) return;
    const was=s.account;
    s.account=account;
    s.journal=account?new Journal(account):null;
    reset(landing());
    s.error=was?'Account changed or signed out. The previous selection was cleared.':'';
    if (s.journal?.active) s.tab='activity';
  }
  function ensureAccount() {
    if (!s.account || readAccount(document)!==s.account) {
      if (!s.busy) syncAccount();
      throw new SweepError('account','Account changed or unavailable. Open your own profile.');
    }
  }
  function position(pos=s.prefs.position) {
    const panel=$('.panel');
    if (!panel) return;
    const w=panel.offsetWidth, height=panel.offsetHeight;
    panel.style.left=Math.max(4,Math.min(pos?.x??(innerWidth-w)/2,innerWidth-w-4))+'px';
    panel.style.top=Math.max(4,Math.min(pos?.y??(innerHeight-height)/2,innerHeight-height-4))+'px';
  }
  function theme() {
    const v=s.prefs.theme;
    const hint=document.documentElement.getAttribute('data-theme') || document.body?.getAttribute('data-theme');
    const color=getComputedStyle(document.body).backgroundColor.match(/\d+/g)?.map(Number);
    const dark=hint?hint.includes('dark'):color && color[3]!==0 ?
      (color[0]*.3+color[1]*.6+color[2]*.1)<128:matchMedia('(prefers-color-scheme: dark)').matches;
    shell.dataset.theme=(v==='site'?(dark?'dark':'light'):v);
  }
  function pref(key,val) {
    s.prefs[key]=val;
    GM_setValue(PREF_KEY,s.prefs);
    theme();
  }
  function calculate() {
    s.filterError='';
    try { s.filtered=selectRows(s.items,s.section,s.filters,s.sort); }
    catch(error) { s.filterError=userMessage(error);s.filtered=[]; }
    s.plan=planRows(s.filtered,s.selected,s.excluded,s.action,s.account);
  }
  function screen() {
    if (s.scanning) return [div('center grow',div('spinner'),h('h2','','Scanning '+SECTIONS[s.section][0]),
      txt((s.tab==='dms'?countText(s.checkedDMs)+' checked · ':'')+countText(s.found)+' discovered','muted'),mini('Keep TikTok open. Stopping keeps the current results.'),
      btn('stop','Stop scan','stop','outline'))];
    switch (s.screen) {
      case 'saved': return [subheading('Reposts',exportsFor('saved')),
        div('review',mini('Private links for @'+s.account+' in this browser. Videos can become unavailable.')),
        s.saved.length ? itemList(s,s.saved,'saved') : div('center grow','No saved reposts yet.')];
      case 'preview': return previewView(s);
      case 'progress': return progressView(s);
      case 'filters': return filtersView(s);
      case 'review': return reviewView(s);
      case 'summary': return resultView(s);
      case 'confirm': return [subheading('Local data'),div('center grow',h('h3','',s.confirm.label),
        txt(s.confirm.detail,'muted'),div('inline',btn('back','Cancel',null,'outline'),btn('clearNow','Confirm',null,'danger')))];
      case 'exportPage': return [subheading('Export videos'),div('settings scroller grow',
        warning('Metadata only. This does not save or back up the video files.'),
        ...[['items','All discovered'],['filtered','Filtered'],['plan','Selected']].filter(([k])=>s[k].length).map(([k,v])=>div('pair',v+' · '+countText(s[k].length),exportsFor(k))))];
    }
    if (s.tab==='settings') return settingsView(s);
    if (s.tab==='activity') return activityView(s);
    calculate();
    return libraryView(s);
  }

  function progress() {
    const b=s.batch;
    if (!b || s.screen!=='progress') return;
    const completed=b.results.length,n=b.items.length;
    if ($('.miniCount')) $('.miniCount').textContent=b.state==='paused'?'Paused':completed+'/'+n;
    if (!$('#ratio')) return;
    const {done,failed,skipped}=progressOf(b.results);
    $('#ratio').textContent=countText(completed)+' / '+countText(n);
    $('progress').value=completed;
    $('#counts').replaceChildren(...[[b.dryRun?'Simulated':'Verified',done],['Failed',failed],['Skipped',skipped],['Remaining',b.remaining]]
      .map(([label,value])=>div('stack',h('strong','',countText(value)),mini(label))));
    const remaining=completed?formatTime(b.elapsed/completed*b.remaining):b.dryRun?'Calculating':eta(n);
    $('#clock').textContent=formatTime(b.elapsed)+' elapsed   ·   '+remaining+' remaining';
    $('#current').textContent=b.remaining ? ACTIONS[b.action]+' · '+b.items[completed].id : 'Finishing';
  }
  function render(focus=null) {
    s.after=null;
    theme();
    if (!s.open) {
      const miniLabel=s.scanning?countText(s.found):s.batch?.state==='paused'?'Paused':s.busy?'Running':null;
      shell.replaceChildren(div('dock',btn('open',[icon('logo',25),miniLabel && txt(miniLabel,'miniCount')],null,'launch',{'aria-label':'Open TikTidy',title:'Open TikTidy'}),
        s.busy && tool('panic','Emergency stop','stop')));
      if (s.batch?.state!=='paused') progress();
      return;
    }
    const main=screen();
    const nav=!s.screen && !s.busy;
    const panel=h('section',{class:'panel',role:'dialog','aria-label':'TikTidy',tabindex:-1},
      div('bar',icon('logo',26),h('strong','brand','TikTidy'),
        s.account && txt('@'+s.account,'identity'),spacer(),
        nav && tool('settings','Settings','settings'),tool('minimize','Minimize','minimize'),
        !s.busy && tool('close','Close panel','close')),
      nav && navigation(s),
      s.error && div({class:'notice error',role:'alert'},icon('info',17),txt(s.error),spacer(),tool('dismiss','Dismiss message','close')),
      ...main);
    shell.replaceChildren(panel);
    position();
    s.after?.();
    progress();
    if (focus) ($(focus)||panel).focus({preventScroll:true});
  }
  function accountWatch() {
    clearInterval(identityTimer);
    if (!s.open && !s.busy) return;
    identityTimer=setInterval(()=>{
      if (s.busy) {
        if (readAccount(document)!==s.account) halt(true,'Account changed. Check Activity on the original profile.');
      } else if (s.account!==readAccount(document)) {
        syncAccount();render();
      } else if (s.prefs.theme==='site') theme();
    },1700);
  }
  function go(name) {
    s.screen=name;
    s.offset=0;
    s.error='';
  }
  function back() {
    if (s.screen==='preview') {
      s.screen=s.previous;
      s.preview=null;
      s.offset=s.previousScroll;
    } else if (!s.screen && s.tab==='settings') s.tab=s.section;
    else {
      s.screen='';
      s.offset=positionBefore||0;
      s.review=null;s.summary=null;
    }
    s.error='';
  }
  function review(rows,action,dryRun,recovery=null) {
    if (!rows.length) throw new SweepError('layout','No unprocessed items remain. Discard the saved batch to archive its results.');
    s.review={rows,action,dryRun:action==='deleteChat' ? false : dryRun,recovery,account:s.account};
    s.summary=null;
    s.review.section=sectionOf(action);
    go('review');
  }
  function halt(emergency,reason) {
    s.scanning?.abort();
    s.batch?.stop(emergency,reason);
  }
  async function scan() {
    ensureAccount();
    checkPage(document,s.account);
    if (s.journal.active) throw new SweepError('lock','Review the unfinished batch in Activity first.');
    const checkProfiles=s.checkProfiles;
    const site=new Site(s.account,s.prefs.companion && (s.tab!=='dms'||checkProfiles));
    const ctrl=new AbortController();
    const map=new Map();
    s.busy=true;s.found=0;s.checkedDMs=0;s.scanning=ctrl;
    render();
    try {
      const result=await withLease(()=>site.scan(s.tab,ctrl.signal,items=>{
        ctrl.signal.throwIfAborted();
        mergeItems(map,items,s.tab,s.account);
        s.found=map.size;
        render();
      },checkProfiles,n=>{if (n!==s.checkedDMs) {s.checkedDMs=n;render();}}));
      reset(s.tab);
      s.coverage=result.complete && map.size?'':result.reason;
      s.scanned=true;
    } catch(error) {
      if (map.size || ctrl.signal.aborted) {
        reset(s.tab);
        s.scanned=true;
        s.coverage='Scan interrupted. Only discovered items are included.';
      }
      if (!ctrl.signal.aborted) s.error=userMessage(error);
    } finally {
      s.checkedProfiles=s.checkProfiles=checkProfiles;
      site.dispose();
      if (map.size) s.items=[...map.values()];
      s.busy=false;s.scanning=null;
      syncAccount();render('.panel');accountWatch();
    }
  }
  async function start() {
    ensureAccount();
    checkPage(document,s.account);
    const plan=s.review;
    if (s.screen!=='review' || plan.account!==s.account) return;
    if (!plan.dryRun && ['delete','deleteChat'].includes(plan.action) && input('confirm')?.value!=='DELETE') return;
    const dm=plan.action==='deleteChat';
    if (dm && s.journal.active) throw new SweepError('lock','Review the unfinished batch in Activity first.');
    const site=plan.dryRun?null:new Site(s.account,s.prefs.companion && (!dm || plan.rows.some(x=>x.profile)));
    const journal=dm ? dmJournal() : s.journal;
    const items=plan.recovery?.items || plan.rows;
    const batch=new Batch({items,action:plan.action,dryRun:plan.dryRun,journal,recovery:plan.recovery,
      perform:options=>site.perform(options),
      report:b=>{
        if (b.state!==s.lastState) {
          s.lastState=b.state;
          render();
        } else if (!b.dryRun || b.results.length%128===0 || b.results.length<=128) progress();
      }});
    s.busy=true;s.batch=batch;s.lastState='ready';
    go('progress');
    render();
    tick=setInterval(progress,750);
    try {
      await withLease(async()=>{
        ensureAccount();
        if (s.cancelPending) return;
        if (dm && s.journal.active) throw new SweepError('lock','Review the unfinished batch in Activity first.');
        await batch.run();
      });
      if (!batch.head) return;
      s.summary={head:{...batch.head,state:batch.state},rows:batch.results.map((r,i)=>({...items[i],...r}))};
      s.status='';
      go('summary');
      s.error=batch.reason;
      if (!batch.dryRun) {
        const touched=new Set(batch.results.filter(x=>!x.retryable).map(x=>x.id));
        if (s.section===plan.section && s.scanned) {
          s.items=s.items.filter(x=>!touched.has(x.id));
          for (const id of touched) { s.selected.delete(id);s.excluded.delete(id); }
          s.coverage=dm?'Rescan Messages to refresh the list. Check uncertain chats manually.':'Rescan to refresh the list. Processed and uncertain videos are hidden.';
        }
      }
      if (s.prefs.notify && window.Notification?.permission==='granted') {
        try { new Notification('TikTidy',{body:'Batch '+batch.state+(dm?'. Check this tab for results.':'. Open Activity for the results.')}); } catch {}
      }
    } finally {
      site?.dispose();clearInterval(tick);
      if (s.screen==='progress') go('');
      s.busy=false;s.batch=null;s.cancelPending=false;s.dry=true;s.review=null;
      syncAccount();render('.panel');accountWatch();
    }
  }
  function filterDraft() {
    const filters={query:s.filters.query||''};
    for (const el of root.querySelectorAll('.form input,.form select')) {
      if (el.disabled) continue;
      if (!el.reportValidity()) return;
      filters[el.name]=el.type==='checkbox'?el.checked:el.value;
    }
    selectRows(s.items,s.section,filters,s.sort);
    s.filters=filters;
    go('');
  }
  function select(action) {
    if (action==='none') s.selected.clear();
    else for (const x of s.filtered) {
      if (s.excluded.has(x.id) || !eligible(x,s.action)) continue;
      if (action==='invert' && s.selected.has(x.id)) s.selected.delete(x.id);
      else s.selected.add(x.id);
    }
  }
  function askClear(key) {
    const messages={
      clear:['Clear local data for @'+s.account+'?','Removes saved repost links, preferences, history and any unfinished work for this account. Other accounts keep their history.'],
      clearHistory:['Clear your activity history?','Removes stored results for this account. Unfinished work is kept.'],
      discard:['Discard unfinished work?','Archives recorded results and cancels all remaining items. No account changes will be sent.']
    };
    s.confirm={key,account:s.account,label:messages[key][0],detail:messages[key][1]};
    go('confirm');
  }
  async function clearData() {
    await withLease(()=>{
      ensureAccount();
      if (s.confirm.account!==s.account) throw new SweepError('account','The active account changed.');
      const j=s.journal;
      if (s.confirm.key==='clear') {
        j.clear();s.prefs=preferences();reset('reposts');
      } else if (s.confirm.key==='clearHistory') j.clearHistory();
      else {
        const snap=j.recovery();
        if (snap) {
          if (snap.head.pending) j.append(snap.head,snap.results.at(-1));
          j.finish(snap.head,snap.results,'stopped');
        }
      }
      go('');
    });
  }
  async function click(el) {
    const {act,id,key,format,kind}=el.dataset;
    if (s.busy && !['panic','stop','pause','resume','open','minimize','dismiss'].includes(act)) return;
    if (act!=='dismiss') s.error='';
    if (!s.screen) positionBefore=s.offset;
    let focus='.panel';
    if (act==='open') {
      if (!s.busy) syncAccount();
      s.open=true;accountWatch();
    } else if (act==='close' || act==='minimize') {
      s.open=false;
      if (act==='close') {
        if (s.section==='dms') reset('dms');
        s.dry=true;go('');s.tab=s.section;s.review=null;s.preview=null;s.summary=null;
      }
      accountWatch();
    } else if (act==='detect') syncAccount();
    else if (act==='dismiss') s.error='';
    else if (act==='locate') {
      ensureAccount();
      const item=s.listRows.find(x=>x.id===id);
      const row=await dmRestore(document,item,new AbortController().signal);
      row.scrollIntoView({block:'center'});
      row.animate([{outline:'3px solid #ff4167'},{outline:'3px solid transparent'}],3000);
      s.open=false;accountWatch();
    }
    else if (act==='tab') {
      if (SECTIONS[key] && key!==s.section) reset(key);
      s.tab=key;go('');
      focus='[data-key="'+key+'"]';
    } else if (act==='settings') s.tab=s.tab==='settings'?s.section:'settings';
    else if (act==='recenter') pref('position',null);
    else if (act==='back') back();
    else if (act==='saved') {
      ensureAccount();
      s.saved=s.journal.savedReposts();
      go('saved');
    } else if (act==='scan') return scan();
    else if (act==='filters' || act==='exportPage') go(act);
    else if (act==='apply') filterDraft();
    else if (act==='reset') { s.filters={};go(''); }
    else if (['all','none','invert'].includes(act)) { select(act);focus='[data-act="'+act+'"]'; }
    else if (act==='includeAll') s.excluded.clear();
    else if (act==='exclude') {
      if (s.excluded.has(id)) s.excluded.delete(id);
      else {s.excluded.add(id);s.selected.delete(id);}
      focus='[data-act="exclude"][data-id="'+id+'"]';
    } else if (act==='preview') {
      s.preview=s.listRows.find(x=>x.id===id);
      if (!s.preview) return;
      s.previous=s.screen;s.previousScroll=s.offset;go('preview');
    } else if (act==='review') {
      ensureAccount();review(s.plan,s.action,s.dry);
    } else if (act==='start') return start();
    else if (act==='panic'||act==='stop') {
      if (s.batch?.state==='ready') s.cancelPending=true;
      halt(act==='panic');return;
    } else if (act==='pause') {s.batch?.pause();return;}
    else if (act==='resume') {ensureAccount();checkPage(document,s.account);s.batch?.resume();return;}
    else if (act==='export') {
      ensureAccount();
      const rows=kind==='review'?s.review.rows:kind==='results'?s.summary.rows.filter(x=>!s.status || x.status===s.status):s[kind];
      download(rows,format,kind);return;
    } else if (act==='details') {
      ensureAccount();
      const head=s.journal.history.find(x=>x.id===id);
      if (!head) throw new SweepError('storage','This batch is no longer available.');
      s.summary={head,rows:s.journal.results(head)};
      s.status='';go('summary');
    } else if (act==='retry') {
      const {rows,head}=s.summary;
      review(rows.filter(x=>x.status==='failed' && x.retryable).map(x=>({id:x.id,creator:x.creator,url:x.url,repostedAt:x.repostedAt})),head.action,false);
    } else if (act==='recover') {
      ensureAccount();
      const snap=await withLease(()=>s.journal.recovery());
      if (!snap) throw new SweepError('storage','This batch has already finished.');
      review(snap.remaining,snap.head.action,snap.head.dryRun,snap);
    } else if (['clear','clearHistory','discard'].includes(act)) askClear(act);
    else if (act==='clearNow') await clearData();
    render(focus);
    if (!s.open) $('.launch').focus({preventScroll:true});
  }
  function fail(error) {
    s.error=userMessage(error);
    render();
  }
  root.addEventListener('click',event=>{
    event.stopPropagation();
    const el=event.target.closest('button[data-act]');
    if (el && event.isTrusted && !el.disabled) click(el).catch(fail);
  });
  root.addEventListener('input',event=>{
    if (!event.isTrusted || s.busy) return;
    const el=event.target;
    if (el.name==='confirm') $('[data-act=start]').disabled=el.value!=='DELETE';
    if (el.name==='query' && !event.isComposing) {
      const pos=el.selectionStart;
      s.filters.query=el.value;s.offset=0;render('[name=query]');
      input('query').setSelectionRange(pos,pos);
    }
  });
  root.addEventListener('change',async event=>{
    if (!event.isTrusted || s.busy) return;
    const {name,value,checked,dataset}=event.target;
    let focus='[name="'+name+'"]';
    try {
      if (name==='pick') {
        if (checked) s.selected.add(dataset.id);
        else s.selected.delete(dataset.id);
        focus+='[data-id="'+dataset.id+'"]';
      } else if (name==='dmKind' && s.section==='dms') {
        s.filters[value]=checked;
        if (!checked) for (const x of s.items) if (x.kind===value) s.selected.delete(x.id);
        s.offset=0;s.dry=true;
        focus+='[value="'+value+'"]';
      } else if (name==='checkProfiles') {
        s.checkProfiles=checked;s.dry=true;
      }
      else if (name==='theme') pref(name,value);
      else if (name==='companion') pref(name,checked);
      else if (name==='notify') {
        const yes=checked && !!window.Notification && await Notification.requestPermission()==='granted';
        if (checked && !yes) s.error='Notifications are unavailable or blocked.';
        pref('notify',yes);
      } else if (name==='dry') s.dry=checked;
      else if (name==='saveTo' && s.section==='reposts' && Object.hasOwn(REPOST_OPTIONS,value)) {
        s.action=value;s.dry=true;
      } else if (name==='action') {s.action=value;s.selected.clear();s.dry=true;}
      else if (['sort','status','historyFilter'].includes(name)) {s[name]=value;s.offset=0;}
      else return;
      render(focus);
    } catch(error) { fail(error); }
  });
  const emergency=e=>{
    if (s.busy && e.isTrusted && e.altKey && e.shiftKey && e.code==='KeyX') {
      e.preventDefault();e.stopPropagation();if (s.batch?.state==='ready') s.cancelPending=true;halt(true);
    }
  };
  window.addEventListener('keydown',emergency,true);
  root.addEventListener('keydown',e=>{
    e.stopPropagation();
    if (e.key==='Escape' && s.open) {
      e.preventDefault();
      if (!s.busy && (s.screen || s.tab==='settings')) back();
      else s.open=false;
      render('.panel');accountWatch();
      if (!s.open) $('.launch').focus();
    }
  });
  root.addEventListener('pointerdown',e=>{
    if (e.button!==0 || !e.target.closest('.bar') || e.target.closest('button')) return;
    const rect=$('.panel').getBoundingClientRect();
    drag={x:e.clientX-rect.left,y:e.clientY-rect.top};
    shell.setPointerCapture(e.pointerId);
  });
  shell.addEventListener('pointermove',e=>{if (drag) position({x:e.clientX-drag.x,y:e.clientY-drag.y});});
  shell.addEventListener('lostpointercapture',()=>{
    if (drag && $('.panel')) pref('position',{x:$('.panel').offsetLeft,y:$('.panel').offsetTop});
    drag=null;
  });
  window.addEventListener('resize',()=>position());
  window.addEventListener('pagehide',()=>{clearInterval(identityTimer);s.batch?.pause();s.scanning?.abort();});
  window.addEventListener('pageshow',()=>{if (!s.busy && s.open) syncAccount();accountWatch();});
  render();
}

mount();
})();

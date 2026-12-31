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

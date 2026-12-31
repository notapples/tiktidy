import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { load } from './helper.mjs';

const item = { creator: 'alice', id: '7123456789012345678', url: 'https://www.tiktok.com/@alice/video/7123456789012345678' };
const { performAction, SweepError } = load({ delay: async () => {} });
const page = (html, url = item.url) => new JSDOM(html, { url }).window.document;
const detail = html => page('<main data-e2e="video-detail-container"><a href="/@alice" data-e2e="video-author-uniqueid">alice</a>' + html + '</main>');
const cinema = html => page('<div aria-modal="true"><article data-cinema-mode-snap-row="' + item.id + '">' + html + '</article></div>');
function run(doc, action, overrides = {}) {
  const events = [];
  doc.addEventListener('click', e => events.push(e.target.dataset.e2e || e.target.tagName), true);
  const opts = {
    doc, action, item, account: 'alice', signal: new AbortController().signal,
    guard() {}, commit() { events.push('commit'); }, ...overrides
  };
  return { events, result: performAction(opts) };
}
const repost = '<button data-e2e="video-share-repost" aria-label="Remove repost"></button>';

for (const [action, selector, active, inactive] of [
  ['unrepost', 'video-share-repost', 'Remove repost', 'Repost'],
  ['unlike', 'like-icon', 'Unlike video', 'Like video'],
  ['unfavorite', 'favorite-icon', 'Remove from Favorites. 408 added to Favorites', 'Add to Favorites. 407 added to Favorites']
]) {
  test(action + ' checks the active control, confirms once, and verifies a fresh view', async () => {
    const render = label => detail('<button aria-label="' + label + '"><span aria-hidden="true" data-e2e="' + selector + '"></span></button>');
    const doc = render(active);
    const button = doc.querySelector('button');
    button.onclick = () => button.setAttribute('aria-label', inactive);
    let refreshed = 0;
    const { events, result } = run(doc, action, { refresh: () => { refreshed++; return render(inactive); } });
    assert.equal((await result).status, 'success');
    assert.deepEqual(events, ['commit', 'BUTTON']);
    assert.equal(refreshed, 1);
    const already = run(doc, action);
    assert.equal((await already.result).status, 'skipped');
    assert.deepEqual(already.events, []);
  });
}
test('a pressed Like video control ignores an adjacent comment and a neighboring cinema row', async () => {
  const button = '<button aria-label="Like video 5102 likes" aria-pressed="true"><span data-e2e="like-icon"></span></button>';
  const doc = cinema('<div aria-label="cinema-side-panel-comment-panel">' + button + '</div>' + button);
  doc.querySelector('article').insertAdjacentHTML('beforebegin', '<article data-cinema-mode-snap-row="18">' + button + '</article>');
  const buttons = [...doc.querySelectorAll('button')];
  for (const b of buttons) b.onclick = () => b.setAttribute('aria-pressed', 'false');
  const { events, result } = run(doc, 'unlike');
  assert.equal((await result).status, 'success');
  assert.deepEqual(buttons.map(b => b.getAttribute('aria-pressed')), ['true', 'true', 'false']);
  assert.deepEqual(events, ['commit', 'BUTTON']);
});
test('a title alone on an unrelated button cannot remove a repost', async () => {
  const { events, result } = run(detail('<button title="Remove repost"></button>'), 'unrepost');
  await assert.rejects(result, { code: 'layout' });
  assert.deepEqual(events, []);
});
test('compact Like totals only qualify in the matching cinema row with explicit pressed state', async () => {
  const doc = cinema('<button aria-pressed="true" aria-label="11.9K Likes">11.9K</button><button>387</button>');
  doc.querySelector('button').onclick = e => e.target.setAttribute('aria-pressed', 'false');
  const { events, result } = run(doc, 'unlike');
  assert.equal((await result).status, 'success');
  assert.deepEqual(events, ['commit', 'BUTTON']);
  const favorite = run(doc, 'unfavorite');
  await assert.rejects(favorite.result, { code: 'layout' });
  assert.deepEqual(favorite.events, []);
});
test('a Share menu only authorizes its explicitly labelled Remove repost item', async () => {
  function render(label) {
    const doc = detail('<button data-e2e="share-btn" aria-label="Share video 472 shares"></button>');
    doc.querySelector('button').onclick = () => {
      doc.body.insertAdjacentHTML('beforeend', '<div role="menu"><button>Send</button><button data-e2e="share-repost">' + label + '</button></div>');
      doc.body.lastElementChild.lastElementChild.onclick = e => { e.target.textContent = 'Repost'; };
    };
    return doc;
  }
  const { events, result } = run(render('Remove repost'), 'unrepost', { refresh: () => render('Repost') });
  assert.equal((await result).status, 'success');
  assert.deepEqual(events, ['share-btn', 'commit', 'share-repost']);
});
test('even a paired tag does not authorize a contradictory Repost action', async () => {
  const doc = cinema('<span data-e2e="repost-tag">You reposted</span><button data-e2e="repost-action-tag">Repost</button>');
  const { events, result } = run(doc, 'unrepost');
  await assert.rejects(result, { code: 'layout' });
  assert.deepEqual(events, []);
});
for (const heading of ['Remove your repost?', 'Remove this follower?']) {
  test('only accepts a fresh repost-specific prompt with an explicit action: ' + heading, async () => {
    const doc = detail(repost);
    const button = doc.querySelector('button');
    button.onclick = () => {
      doc.body.insertAdjacentHTML('beforeend', '<div role="dialog"><h2>' + heading + '</h2><button>Cancel</button><button>Remove</button></div>');
      const dialog = doc.body.lastElementChild;
      dialog.lastElementChild.onclick = () => {
        dialog.remove();
        button.setAttribute('aria-label', 'Repost');
      };
    };
    const { events, result } = run(doc, 'unrepost');
    if (heading.includes('repost')) {
      assert.equal((await result).status, 'success');
      assert.deepEqual(events, ['commit', 'video-share-repost', 'BUTTON']);
    } else {
      await assert.rejects(result, { code: 'dialog' });
      assert.deepEqual(events, ['commit', 'video-share-repost']);
    }
  });
}
test('a verified cinema tag needs both a local removal receipt and inactive refreshed control', async () => {
  const doc = cinema('<span data-e2e="repost-tag">You reposted</span><div data-e2e="repost-action-tag"></div>');
  doc.querySelector('[data-e2e="repost-action-tag"]').onclick = () => {
    doc.querySelector('article').innerHTML = '<div role="status">Repost removed</div>';
  };
  const { events, result } = run(doc, 'unrepost', { refresh: () => detail('<button data-e2e="video-share-repost">Repost</button>') });
  assert.equal((await result).status, 'success');
  assert.deepEqual(events, ['commit', 'repost-action-tag']);
});
for (const [name, makeDoc, code] of [
  ['missing button', () => detail(''), 'layout'],
  ['hidden button', () => detail('<div style="display:none">' + repost + '</div>'), 'layout'],
  ['duplicate controls', () => detail(repost + repost), 'layout'],
  ['disabled control', () => detail('<button data-e2e="video-share-repost" disabled>Remove repost</button>'), 'layout'],
  ['conflicting repost state', () => detail('<button data-e2e="video-share-repost" aria-pressed="true">Repost</button>'), 'layout'],
  ['wrong video', () => page(repost, 'https://www.tiktok.com/@alice/video/11'), 'layout'],
  ['wrong owner', () => page('<a data-e2e="video-author-uniqueid" href="/@bob">bob</a>' + repost), 'layout'],
  ['a suggested post by the same creator', () => detail('<article><a href="/@alice/video/123">More</a>' + repost + '</article>'), 'layout'],
  ['wrong cinema row', () => page('<div data-cinema-mode-snap-row="1123">' + repost + '</div>'), 'layout'],
  ['stale menu', () => detail('<div role="dialog">Delete video?</div>' + repost), 'dialog'],
  ['rate limit', () => detail('<div role="alert">Too many attempts</div>' + repost), 'rate'],
  ['verification required', () => detail('<div role="alert">Security check</div>' + repost), 'challenge'],
  ['permission error', () => detail('<div role="alert">Not allowed</div>' + repost), 'permission'],
  ['network error', () => detail('<div role="alert">Network error</div>' + repost), 'transient']
]) {
  test(name + ' blocks modifications', async () => {
    const { events, result } = run(makeDoc(), 'unrepost');
    await assert.rejects(result, { code });
    assert.deepEqual(events, []);
  });
}
test('unavailable content is skipped', async () => {
  const { events, result } = run(page('<main><h1>Video unavailable</h1></main>'), 'unrepost');
  assert.equal((await result).status, 'skipped');
  assert.deepEqual(events, []);
});
test('account switch during intent journaling blocks the pending click', async () => {
  let changed = false;
  const { events, result } = run(detail(repost), 'unrepost', {
    commit() { changed = true; },
    guard() { if (changed) throw new SweepError('account', 'Account changed.'); }
  });
  await assert.rejects(result, { code: 'account' });
  assert.deepEqual(events, []);
});
test('rebinding a button to another ID before the click cancels it', async () => {
  const doc = detail(repost);
  const { events, result } = run(doc, 'unrepost', {
    commit() { doc.querySelector('button').dataset.videoId = '89'; }
  });
  await assert.rejects(result, { code: 'layout' });
  assert.deepEqual(events, []);
});
test('losing aria-pressed is not successful unlike verification', async () => {
  const doc = detail('<button data-e2e="like-icon" aria-label="Like video" aria-pressed="true"></button>');
  doc.querySelector('button').onclick = e => e.target.removeAttribute('aria-pressed');
  const { events, result } = run(doc, 'unlike');
  await assert.rejects(result, { code: 'ambiguous' });
  assert.deepEqual(events, ['commit', 'like-icon']);
});
test('an optimistic update that rolls back remains ambiguous', async () => {
  const doc = detail(repost);
  doc.querySelector('button').onclick = e => e.target.setAttribute('aria-label', 'Repost');
  const { events, result } = run(doc, 'unrepost', { refresh: () => detail(repost) });
  await assert.rejects(result, { code: 'ambiguous' });
  assert.deepEqual(events, ['commit', 'video-share-repost']);
});
test('a disappearing toggle alone never counts as success and is not clicked again', async () => {
  const doc = detail(repost);
  doc.querySelector('button').onclick = e => e.target.remove();
  const { events, result } = run(doc, 'unrepost');
  await assert.rejects(result, { code: 'ambiguous' });
  assert.deepEqual(events, ['commit', 'video-share-repost']);
});

function deletion({ afterChoice, receipt = true, role = 'video-modal-delete' } = {}) {
  const doc = cinema('<button data-e2e="cinema-more-menu-trigger">More</button>');
  const append = html => doc.body.insertAdjacentHTML('beforeend', html);
  doc.querySelector('button').onclick = () => {
    append('<button data-e2e="more-menu-popover_delete-content">Delete</button>');
    doc.body.lastElementChild.onclick = e => {
      e.target.remove();
      append('<div role="dialog"><p>Delete this video?</p><button data-e2e="' + role + '">Delete</button><button>Cancel</button></div>');
      doc.querySelector('[role="dialog"] button').onclick = () => {
        doc.querySelector('[role="dialog"]').remove();
        if (receipt) append('<div role="status">Video deleted</div>');
      };
      afterChoice?.();
    };
  };
  return doc;
}
test('owner deletion requires the exact confirm button, receipt and fresh unavailable state', async () => {
  const { events, result } = run(deletion(), 'delete', { refresh: () => page('<div data-e2e="video-unavailable">Video unavailable.</div>') });
  assert.equal((await result).status, 'success');
  assert.deepEqual(events, ['cinema-more-menu-trigger', 'commit', 'more-menu-popover_delete-content', 'video-modal-delete']);
});
test('a missing fresh deletion result blocks success', async () => {
  const { result } = run(deletion(), 'delete', { refresh: () => deletion() });
  await assert.rejects(result, { code: 'ambiguous' });
});
test('a stale deletion receipt is not evidence', async () => {
  const doc = deletion({ receipt: false });
  doc.body.insertAdjacentHTML('beforeend', '<div role="status">Video deleted</div>');
  const { result } = run(doc, 'delete');
  await assert.rejects(result, { code: 'ambiguous' });
});
test('a different dialog after the menu action is never confirmed', async () => {
  const { events, result } = run(deletion({ role: 'comment-modal-delete' }), 'delete');
  await assert.rejects(result, { code: 'dialog' });
  assert.equal(events.length, 3);
});
test('emergency stop after opening the confirm prevents the final click', async () => {
  const controller = new AbortController();
  const { events, result } = run(deletion({ afterChoice: () => controller.abort() }), 'delete', { signal: controller.signal });
  await assert.rejects(result, { name: 'AbortError' });
  assert.equal(events.length, 3);
});
for (const action of ['delete', 'private']) {
  test(action + ' cannot act on another creator’s post', async () => {
    const { events, result } = run(deletion(), action, { account: 'bob' });
    await assert.rejects(result, { code: 'permission' });
    assert.deepEqual(events, []);
  });
}
function privacy(initial, persist = true) {
  const doc = detail('<button data-e2e="video-setting">More</button>');
  let value = initial;
  doc.querySelector('button').onmouseover = () => {
    doc.body.insertAdjacentHTML('beforeend', '<button data-e2e="video-privacy-settings">Privacy settings</button>');
    doc.body.lastElementChild.onclick = e => {
      e.target.remove();
      doc.body.insertAdjacentHTML('beforeend', '<div role="dialog"><button data-e2e="video-setting-choose"><p>' + value + '</p></button><button data-e2e="video-setting-down">Done</button></div>');
      const dialog = doc.body.lastElementChild;
      const picker = dialog.querySelector('button');
      picker.onclick = () => {
        dialog.insertAdjacentHTML('beforeend', '<li data-e2e="video-watch-list">Everyone</li><li data-e2e="video-watch-list">Only you</li>');
        dialog.lastElementChild.onclick = () => { picker.textContent = 'Only you'; };
      };
      dialog.querySelector('[data-e2e="video-setting-down"]').onclick = () => {
        if (persist) value = picker.textContent;
        dialog.remove();
      };
    };
  };
  return doc;
}
test('privacy is re-read after Done', async () => {
  const { events, result } = run(privacy('Everyone'), 'private');
  assert.equal((await result).status, 'success');
  assert.deepEqual(events, ['video-privacy-settings', 'video-setting-choose', 'commit', 'video-watch-list', 'video-setting-down', 'video-privacy-settings']);
});
test('a reverted visibility change is reported as ambiguous', async () => {
  const { result } = run(privacy('Friends', false), 'private');
  await assert.rejects(result, { code: 'ambiguous' });
});
test('a fresh visibility reading overrides optimistic UI state', async () => {
  const { events, result } = run(privacy('Friends'), 'private', { refresh: () => privacy('Friends') });
  await assert.rejects(result, { code: 'ambiguous' });
  assert.deepEqual(events, ['video-privacy-settings', 'video-setting-choose', 'commit', 'video-watch-list', 'video-setting-down']);
});
test('already-private posts skip mutating clicks', async () => {
  const { events, result } = run(privacy('Only you'), 'private');
  assert.equal((await result).status, 'skipped');
  assert.deepEqual(events, ['video-privacy-settings']);
});

function collectionFixture({privacy='Private', favorite=false, member=false, persist=true, duplicate=false}={}) {
  const changes=[];
  let removed=false;
  function render() {
    const doc=detail(repost+'<button data-e2e="favorite-icon"></button><button aria-label="Manage collections"></button>');
    const [remove,save,manage]=doc.querySelectorAll('button');
    if (removed) remove.ariaLabel='Repost';
    remove.onclick=()=>{changes.push('remove');removed=true;remove.ariaLabel='Repost';};
    save.ariaPressed=String(favorite);
    save.onclick=()=>{changes.push('favorite');favorite=!favorite;save.ariaPressed=String(favorite);};
    manage.onclick=()=>{
      const dialog=doc.createElement('div');
      dialog.setAttribute('role','dialog');
      const row='<input type="checkbox" aria-label="Reposts" aria-description="'+privacy+'">';
      dialog.innerHTML='<h2>Manage collections</h2>'+row+(duplicate?row:'')+'<button>Done</button>';
      const box=dialog.querySelector('input');
      box.checked=member;
      box.onclick=()=>{changes.push('collect');member=persist && box.checked;};
      dialog.querySelector('button').onclick=()=>dialog.remove();
      doc.body.append(dialog);
    };
    return doc;
  }
  return {changes,render};
}
test('a verified private collection precedes removal with one journal intent',async()=>{
  for (const existing of [false,true]) {
    const {changes,render}=collectionFixture({favorite:existing,member:existing});
    const {result,events}=run(render(),'unrepost',{saveTo:'collect',refresh:render});
    assert.equal((await result).status,'success');
    assert.deepEqual(changes,existing?['remove']:['favorite','collect','remove']);
    assert.equal(events.filter(x=>x==='commit').length,1);
  }
});
test('missing privacy, public, duplicate and nonpersistent collections block removal',async()=>{
  for (const options of [{privacy:''},{privacy:'Public'},{duplicate:true},{persist:false}]) {
    const {changes,render}=collectionFixture({...options,favorite:true});
    const {result}=run(render(),'unrepost',{saveTo:'collect',refresh:render});
    await assert.rejects(result,/private Reposts collection/);
    assert.deepEqual(changes,options.persist===false?['collect']:[]);
  }
});
test('Favorites mode verifies a fresh page and never toggles an existing favorite off',async()=>{
  const {changes,render}=collectionFixture({favorite:true});
  await run(render(),'unrepost',{saveTo:'favorite',refresh:render}).result;
  assert.deepEqual(changes,['remove']);
  const stale=collectionFixture();
  await assert.rejects(run(stale.render(),'unrepost',{saveTo:'favorite',refresh:collectionFixture().render}).result,/verify Favorites/);
  assert.deepEqual(stale.changes,['favorite']);
});
test('cancellation after saving and a favorite on another post both prevent removal',async()=>{
  const ctrl=new AbortController();
  const {changes,render}=collectionFixture();
  const doc=render();
  doc.querySelector('[data-e2e="favorite-icon"]').addEventListener('click',()=>ctrl.abort());
  await assert.rejects(run(doc,'unrepost',{saveTo:'favorite',refresh:render,signal:ctrl.signal}).result,{name:'AbortError'});
  assert.deepEqual(changes,['favorite']);
  const wrong=render();
  wrong.querySelector('[data-e2e="favorite-icon"]').dataset.videoId='123';
  await assert.rejects(run(wrong,'unrepost',{saveTo:'favorite',refresh:render}).result,/another video/);
  assert.deepEqual(changes,['favorite']);
});

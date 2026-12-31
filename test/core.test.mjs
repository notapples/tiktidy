import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { load } from './helper.mjs';

const user = 'owner';
const origin = 'https://www.tiktok.com';
const video = (id, creator = user, extra = {}) => ({
  id: String(id), creator, url: origin + '/@' + creator + '/video/' + id, ...extra
});
const ids = rows => rows.map(row => row.id);
const committed = { status: 'success', reason: 'Verified' };
const successful = ({ commit }) => { commit(); return committed; };
const immediate = async (ms, signal) => signal?.throwIfAborted();
const api = load({ delay: immediate });
const { selectRows, planRows, mergeItems, exportData, SweepError, Journal, Batch, checkPage, withLease } = api;

// Copy both ways to model the serialization boundary in Tampermonkey.
function memory() {
  const records = new Map();
  return {
    get: key => structuredClone(records.get(key) ?? null),
    put: (key, value) => records.set(key, structuredClone(value)),
    remove: key => records.delete(key),
    keys: () => [...records.keys()]
  };
}

function batch(overrides = {}) {
  return new Batch({
    journal: new Journal(user, memory()), items: [video(1), video(2)], action: 'delete',
    dryRun: false, perform: successful, pace: 0, ...overrides
  });
}

test('deduplication and exclusions survive selection and reviewed plans cannot change', () => {
  const items = new Map();
  mergeItems(items, [video(1), video(1), video(2, user, { visibility: 'private' }), video(3)], 'posts', user);
  assert.equal(items.size, 3);
  const rows = [...items.values()];
  const selected = new Set(ids(rows)), excluded = new Set(['3']);
  const plan = planRows([...rows, rows[0]], selected, excluded, 'private', user);
  selected.clear();
  excluded.clear();
  assert.deepEqual(ids(plan), ['1']);
  assert.throws(() => { plan[0].url = video(4).url; }, TypeError);
  assert.throws(() => plan.push(video(5)), TypeError);
  assert.deepEqual(ids(planRows(rows, new Set(['2', '3']), new Set(['3']), 'delete', user)), ['2']);
  assert.throws(() => mergeItems(items, [video(4, 'other')], 'posts', user), { code: 'account' });
  assert.throws(() => planRows([video(5, 'other')], new Set(['5']), excluded, 'delete', user), { code: 'account' });
  assert.throws(() => api.assertTarget({ ...video(4), url: video(5).url }, 'unlike', user), { code: 'layout' });
  assert.throws(() => api.assertTarget(video('../4'), 'unfavorite', user), { code: 'layout' });
});

test('combined search, Unicode tags, numeric bounds, visibility, pin and collection filters', () => {
  const fields = {
    views: 20, likes: 4, comments: 0, shares: 2, duration: 13, visibility: 'friends',
    caption: 'First light #旅行 #Rain_2', pinned: false, collection: 'Outdoors'
  };
  const filters = {
    query: '@owner', creator: ' @OWNER ', caption: 'LIGHT first', tags: '#旅行, rain_2',
    collection: 'outdoors', pinned: 'no', visibility: 'friends', viewsMin: 20, likesMax: 4,
    commentsMax: '0', sharesMin: 2, durationMax: 13, engagementMin: 6, engagementMax: 6
  };
  const other = [
    { likes: 5 }, { views: 19 }, { comments: 1 }, { shares: null }, { duration: 14 },
    { visibility: null }, { pinned: null }, { caption: fields.caption + 'suffix' }, { collection: '' }
  ];
  const rows = [video(1, user, fields), ...other.map((delta, i) => video(i + 2, user, { ...fields, ...delta }))];
  assert.deepEqual(ids(selectRows(rows, 'favorites', filters)), ['1']);
  assert.deepEqual(ids(selectRows([video(1), video(2, user, { caption: '  ' })], 'likes', { empty: true })), ['2']);
  assert.throws(() => selectRows(rows, 'likes', { viewsMin: 2, viewsMax: 1 }), { code: 'filter' });
  assert.throws(() => selectRows(rows, 'likes', { from: '2025-02-05', to: '2025-02-04' }), { code: 'filter' });
});

test('event dates never fall back to publication, even for sorting and keeping newest', () => {
  const publishedAt = '2023-01-02T00:00:00Z', now = Date.parse('2026-10-04T12:00:00Z');
  for (const [section, key] of [['reposts', 'repostedAt'], ['favorites', 'favoritedAt'], ['likes', 'likedAt']]) {
    const dated = (id, days) => video(id, user, { publishedAt, [key]: new Date(now - days * 86400000).toISOString() });
    const rows = [video(1, user, { publishedAt }), dated(2, 30), dated(3, 31), dated(4, 30)];
    assert.deepEqual(ids(selectRows(rows, section, { age: 30 }, 'scan', now)), ['3']);
    assert.deepEqual(ids(selectRows(rows, section, {}, 'oldest')), ['3', '2', '4', '1']);
    assert.throws(() => selectRows(rows, section, { keep: 1 }), { code: 'filter' });
    assert.deepEqual(ids(selectRows(rows.slice(1), section, { keep: 1 })), ['3']);
    assert.deepEqual(selectRows(rows.slice(1), section, { keep: 10 }), []);
  }
  const dates = [0, 12, 23].map(hour => new Date(2025, 0, 4, hour, 0).toISOString());
  const rows = dates.map((publishedAt, i) => video(i, user, { publishedAt }));
  assert.deepEqual(ids(selectRows(rows, 'posts', { from: '2025-01-04', to: '2025-01-04' })), ids(rows));
});

test('exports preserve strings, quotes, line breaks and nulls while suppressing formula execution and private fields', () => {
  const id = '7856142895134587223';
  const row = video(id, user, {
    caption: '  =SUM(1,2) "雨"\r\nline two', thumbnail: 'secret', unlisted: 'private data',
    pinned: false, likes: 0, reason: '\t@formula', action: 'private', status: 'success', dryRun: false
  });
  const json = JSON.parse(exportData([row], 'json'));
  assert.equal(json[0].id, id);
  assert.equal(json[0].caption, row.caption);
  assert.equal(json[0].likes, 0);
  assert.equal(json[0].pinned, false);
  assert.equal(json[0].repostedAt, null);
  assert.ok(!('thumbnail' in json[0]) && !('unlisted' in json[0]));
  const csv = exportData([row], 'csv');
  assert.ok(csv.startsWith('\uFEFFid,url,creator,caption,'));
  assert.ok(csv.includes('\r\n"\'' + id + '",'));
  assert.ok(csv.includes('"\'  =SUM(1,2) ""雨""\r\nline two"'));
  assert.ok(csv.endsWith('"\'\t@formula"\r\n'));
  assert.doesNotMatch(csv, /secret|private data/);
  assert.deepEqual(JSON.parse(exportData([], 'json')), []);
});

test('50,000 items can be deduplicated, filtered, sorted and frozen for review', t => {
  const start = performance.now(), heap = process.memoryUsage().heapUsed;
  const rows = Array.from({ length: 50_000 }, (_, i) => video(i, user, {
    caption: 'Travel #daily', views: i, likes: 4, shares: 3, comments: 1
  }));
  const found = new Map();
  mergeItems(found, [...rows, ...rows.slice(0, 1000)], 'posts', user);
  const filtered = selectRows([...found.values()], 'posts', { viewsMin: 25_000, engagementMin: 8, tags: 'daily' }, 'views');
  const plan = planRows(filtered, new Set(ids(filtered)), new Set(['27000']), 'private', user);
  const elapsed = performance.now() - start, delta = (process.memoryUsage().heapUsed - heap) / 1048576;
  t.diagnostic('Node model only, 50k rows, ' + elapsed.toFixed(0) + ' ms, heap change ' + delta.toFixed(1) + ' MiB');
  assert.equal(found.size, rows.length);
  assert.equal(plan.length, 24_999);
  assert.equal(plan[0].views, 49_999);
  assert.equal(plan.at(-1).views, 25_000);
});

test('dry run skips the adapter entirely and persists only reviewed IDs and results across storage blocks', async () => {
  const db = memory(), journal = new Journal(user, db);
  let dispatched = 0;
  const items = Array.from({ length: 259 }, (_, id) => video(id, user, { caption: 'private caption', thumbnail: 'secret' }));
  const job = batch({ journal, dryRun: true, items, perform() { dispatched++; } });
  const rows = await job.run();
  assert.equal(dispatched, 0);
  assert.equal(job.state, 'finished');
  assert.deepEqual(ids(rows), ids(items));
  assert.ok(rows.every(row => row.status === 'simulated' && row.dryRun));
  assert.equal(journal.active, null);
  assert.deepEqual(journal.results(journal.history[0]), rows);
  assert.equal(journal.history[0].done, 259);
  assert.doesNotMatch(JSON.stringify(db.keys().map(db.get)), /private caption|secret/);
  assert.ok(!db.keys().some(key => key.includes(':plan:')));
  assert.deepEqual(new Journal('other', db).history, []);
  await assert.rejects(job.run(), { code: 'lock' });
  assert.throws(() => journal.create('delete', false, [video(1), video(1)]), { code: 'layout' });
  assert.throws(() => journal.create('delete', true, []), { code: 'layout' });
});

test('a reviewed batch runs serially, with intent saved before each change and distinct skips', async () => {
  let inFlight = 0;
  const events = [], snapshots = [];
  const job = batch({
    items: [video(1), video(2), video(3)],
    async perform({ item, commit }) {
      if (++inFlight !== 1) throw Error('Concurrent dispatch');
      events.push(item.id);
      await Promise.resolve();
      inFlight--;
      if (item.id === '2') return { status: 'skipped', reason: 'Already removed' };
      commit();
      snapshots.push(job.journal.active);
      return committed;
    }
  });
  const rows = await job.run();
  assert.deepEqual(events, ['1', '2', '3']);
  assert.deepEqual(snapshots.map(head => [head.cursor, head.pending]), [[0, true], [2, true]]);
  assert.deepEqual(rows.map(x => x.status), ['success', 'skipped', 'success']);
  assert.equal(job.journal.history[0].skipped, 1);
  assert.equal(job.remaining, 0);
});

test('pause aborts the old callback and resume starts a fresh attempt for the same video', async () => {
  let unblock, stale, calls = 0;
  const blocked = new Promise(resolve => { unblock = resolve; });
  const job = batch({ async perform(args) {
    if (++calls === 1) {
      stale = args;
      await blocked;
    }
    return successful(args);
  } });
  const running = job.run();
  job.pause();
  assert.equal(job.state, 'paused');
  assert.ok(stale.signal.aborted);
  assert.throws(stale.commit, { name: 'AbortError' });
  job.resume();
  assert.throws(stale.commit, { name: 'AbortError' });
  unblock();
  const rows = await running;
  assert.equal(calls, 3);
  assert.deepEqual(ids(rows), ['1', '2']);
  assert.ok(rows.every(x => x.status === 'success'));
});

test('emergency stop after intent records uncertainty and cancels the rest without replay', async () => {
  let attempts = 0, stale;
  const job = batch({ async perform({ signal, commit }) {
    attempts++;
    stale = commit;
    commit();
    await api.delay(0, signal);
    signal.throwIfAborted();
    return committed;
  } });
  const running = job.run();
  job.stop(true);
  job.resume();
  const rows = await running;
  assert.equal(job.state, 'stopped');
  assert.equal(attempts, 1);
  assert.equal(job.remaining, 1);
  assert.throws(stale, { name: 'AbortError' });
  assert.equal(rows[0].status, 'uncertain');
  assert.equal(rows[0].retryable, false);
  assert.equal(job.journal.history[0].uncertain, 1);
  assert.equal(job.journal.active, null);
});

test('stop while waiting for the next item aborts the real pacing timer', async () => {
  const live = load();
  let calls = 0;
  const job = new live.Batch({
    journal: new live.Journal(user, memory()), items: [video(1), video(2)], action: 'delete', dryRun: false,
    pace: 30_000, perform(args) { calls++; return successful(args); }
  });
  const running = job.run();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(job.results.length, 1);
  job.stop();
  await running;
  assert.equal(calls, 1);
  assert.equal(job.remaining, 1);
  assert.equal(job.state, 'stopped');
});

test('refresh reconstructs a pending change once, with no automatic replay of that item', async () => {
  const db = memory(), journal = new Journal(user, db);
  const items = [video(1), video(2), video(3)], calls = [];
  const head = journal.create('delete', false, items);
  journal.append(head, api.historyRow(items[0], 'delete', false, committed));
  head.pending = true;
  journal.save(head);
  const restored = new Journal(user, db);
  const recovery = restored.recovery();
  assert.deepEqual(ids(recovery.remaining), ['3']);
  assert.deepEqual(recovery.results.map(x => x.status), ['success', 'uncertain']);
  assert.equal(new Journal('other', db).recovery(), null);
  assert.throws(() => restored.create('delete', false, items), { code: 'lock' });
  const job = batch({ journal: restored, recovery, items: recovery.items, perform(args) {
    calls.push(args.item.id);
    return successful(args);
  } });
  assert.deepEqual(calls, []);
  const rows = await job.run();
  assert.deepEqual(calls, ['3']);
  assert.deepEqual(rows.map(x => x.status), ['success', 'uncertain', 'success']);
  assert.deepEqual(restored.results(restored.history[0]), rows);
  assert.equal(restored.active, null);
  await assert.rejects(batch({ journal, items, recovery }).run(), { code: 'lock' });
});

test('a modified or incomplete recovery plan never dispatches and accounts clear independently', async () => {
  const db = memory(), journal = new Journal(user, db);
  const other = new Journal('other', db);
  other.create('private', false, [video(99, 'other')]);
  const head = journal.create('delete', false, [video(1), video(2)]);
  const recovery = journal.recovery();
  let attempts = 0;
  const perform = () => { attempts++; };
  await assert.rejects(batch({ journal, recovery, perform, items: [video(1), video(3)] }).run(), { code: 'lock' });
  await assert.rejects(batch({ journal, recovery, perform, action: 'private' }).run(), { code: 'lock' });
  journal.clearHistory();
  assert.deepEqual(ids(journal.recovery().remaining), ['1', '2']);
  db.remove(journal.prefix + head.id + ':plan:0');
  assert.throws(() => journal.recovery(), { code: 'storage' });
  assert.equal(attempts, 0);
  journal.clear();
  assert.equal(journal.active, null);
  assert.deepEqual(ids(other.recovery().items), ['99']);
});

test('storage refuses a pending marker before a click, or preserves it if the result write fails', async () => {
  for (const loseIntent of [true, false]) {
    const db = memory(), original = db.put;
    db.put = (key, value) => {
      if (loseIntent && key.endsWith(':active') && value.pending) return;
      if (!loseIntent && key.includes(':results:')) throw Error('quota');
      return original(key, value);
    };
    const journal = new Journal(user, db);
    let clicks = 0;
    const job = batch({ journal, perform({ commit }) { commit(); clicks++; return committed; } });
    await assert.rejects(job.run(), { code: 'storage' });
    assert.equal(clicks, loseIntent ? 0 : 1);
    const snap = journal.recovery();
    assert.equal(snap.head.pending, !loseIntent);
    assert.deepEqual(ids(snap.remaining), loseIntent ? ['1', '2'] : ['2']);
    if (!loseIntent) assert.equal(snap.results[0].status, 'uncertain');
  }
});

test('rate, challenge, permission and dialog blocks require an explicit resume before trying again', async () => {
  for (const code of ['rate', 'challenge', 'permission', 'dialog']) {
    let attempts = 0;
    const job = batch({ perform(args) {
      if (!attempts++) throw new SweepError(code, 'Blocked by ' + code);
      return successful(args);
    } });
    const running = job.run();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(job.state, 'paused', code);
    assert.equal(job.remaining, 2);
    assert.equal(attempts, 1);
    assert.ok(job.reason.includes(code));
    job.resume();
    const rows = await running;
    assert.equal(attempts, 3);
    assert.ok(rows.every(row => row.status === 'success'));
  }
});

test('an account change stops immediately and an unexpected error does not leak its contents to history', async () => {
  for (const error of [new SweepError('account', 'Account changed'), Error('Sensitive data')]) {
    let attempts = 0;
    const job = batch({ perform() { attempts++; throw error; } });
    const rows = await job.run();
    assert.equal(attempts, 1);
    assert.equal(job.state, 'stopped');
    assert.doesNotMatch(JSON.stringify([job.reason, rows, job.journal.history]), /Sensitive data/);
  }
});

test('transient read errors are bounded and three consecutive failures halt the batch', async () => {
  const visits = [];
  const job = batch({
    items: [video(1), video(2), video(3), video(4), video(5)],
    perform(args) {
      const { id } = args.item;
      visits.push(id);
      if (visits.length === 2) return successful(args);
      throw new SweepError(id === '3' ? 'layout' : 'transient', 'No control');
    }
  });
  const rows = await job.run();
  assert.deepEqual(visits, ['1', '1', '2', '2', '3', '4', '4']);
  assert.equal(job.state, 'stopped');
  assert.equal(job.remaining, 1);
  assert.equal(job.journal.history[0].failed, 3);
  assert.ok(rows.slice(1).every(x => x.retryable && x.status === 'failed'));
});

test('post-click network failure, duplicate commit and unverified success all require manual review', async () => {
  for (const mode of ['network', 'duplicate', 'missing']) {
    const visits = [];
    const job = batch({ perform(args) {
      visits.push(args.item.id);
      if (args.item.id === '2') return successful(args);
      if (mode === 'missing') return committed;
      args.commit();
      if (mode === 'duplicate') args.commit();
      throw new SweepError('transient', 'Connection lost');
    } });
    const running = job.run();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(job.state, 'paused');
    assert.deepEqual(visits, ['1']);
    assert.equal(job.results[0].status, 'uncertain');
    assert.equal(job.results[0].retryable, false);
    job.resume();
    await running;
    assert.deepEqual(visits, ['1', '2']);
  }
});

test('concurrent tabs cannot both enter an exclusive operation and missing Web Locks fails closed', async () => {
  let held = false, release, count = 0;
  const gate = new Promise(resolve => { release = resolve; });
  const locks = { async request(name, options, run) {
    assert.equal(name, 'TikTidy:exclusive');
    assert.equal(options.ifAvailable, true);
    if (held) return run(null);
    held = true;
    try { return await run({ name }); }
    finally { held = false; }
  } };
  const first = withLease(async () => { count++; await gate; }, locks);
  await assert.rejects(withLease(() => ++count, locks), { code: 'lock' });
  await assert.rejects(withLease(() => ++count, null), { code: 'lock' });
  assert.equal(count, 1);
  release();
  await first;
  assert.equal(await withLease(() => ++count, locks), 2);
});

const nav = '<nav><a data-e2e="nav-profile" href="/@owner">Profile</a></nav>';
function page(t, url = origin + '/@owner') {
  const dom = new JSDOM(nav, { url });
  t.after(() => dom.window.close());
  return dom.window.document;
}

test('real page guards detect signed-out, changed identity, blocked, offline and unexpected DOM states', t => {
  const doc = page(t);
  assert.doesNotThrow(() => checkPage(doc, user));
  for (const [extra, code] of [
    ['<div id="captcha-verify-container"></div>', 'challenge'],
    ['<div role="alert">Verify you are human</div>', 'challenge'],
    ['<div role="status">Too many attempts</div>', 'rate'],
    ['<div data-e2e="toast">Permission denied</div>', 'permission'],
    ['<main><h2>Network error</h2></main>', 'transient'],
    ['<button id="header-login-button">Log in</button>', 'account'],
    ['<dialog open>Are you sure?</dialog>', 'dialog']
  ]) {
    doc.body.innerHTML = nav + extra;
    assert.throws(() => checkPage(doc, user), { code });
  }
  doc.body.innerHTML = nav + '<div hidden role="alert">Too many attempts</div>';
  assert.doesNotThrow(() => checkPage(doc, user));
  doc.querySelector('a').href = '/@other';
  assert.throws(() => checkPage(doc, user), { code: 'account' });
  assert.throws(() => checkPage(page(t, origin + '/login'), user), { code: 'account' });
  assert.throws(() => checkPage(page(t, 'https://example.org/'), user), { code: 'layout' });
});

test('working pages reject navigation, connection loss and cancellation before touching controls', t => {
  const doc = page(t), worker = page(t), network = { onLine: true };
  const { Site } = load({ document: doc, location: doc.location, navigator: network });
  const site = new Site(user);
  const controller = new AbortController();
  site.doc = worker;
  site.frame = { contentDocument: worker };
  assert.doesNotThrow(() => site.guard(controller.signal));
  network.onLine = false;
  assert.throws(() => site.guard(controller.signal), { code: 'transient' });
  network.onLine = true;
  site.frame.contentDocument = doc;
  assert.throws(() => site.guard(controller.signal), { code: 'layout' });
  doc.defaultView.history.replaceState(null, '', '/for-you');
  assert.throws(() => site.main(controller.signal), { code: 'layout' });
  controller.abort();
  assert.throws(() => site.main(controller.signal), { name: 'AbortError' });
});

test('a simulated companion window must stay on the reviewed URL and account', async t => {
  const doc = page(t), target = video(123);
  const popup = { document: page(t), closed: false, close() { this.closed = true; } };
  let next;
  popup.location = { replace() { popup.document = next; } };
  const { Site } = load({
    document: doc, location: doc.location, navigator: { onLine: true }, delay: immediate,
    window: { open: () => popup }
  });
  const site = new Site(user, true);
  const signal = new AbortController().signal;
  next = page(t, video(456).url);
  await assert.rejects(site.open(target.url, signal), { code: 'layout' });
  next = page(t, target.url);
  next.querySelector('a').href = '/@other';
  await assert.rejects(site.open(target.url, signal), { code: 'account' });
  next = page(t, target.url);
  assert.equal(await site.open(target.url, signal), next);
  site.dispose();
  assert.equal(popup.closed, true);
  assert.equal(site.doc, null);
});

test('silently dropped plan or result writes block further mutations', async () => {
  for (const key of [':plan:', ':results:']) {
    const db=memory(), save=db.put;
    db.put=(k,v)=>{ if (!k.includes(key)) save(k,v); };
    let mutations=0;
    const journal=new Journal(user,db);
    const job=batch({journal,perform:({commit})=>{commit();mutations++;return committed;}});
    await assert.rejects(job.run(),{code:'storage'});
    assert.equal(mutations,key===':plan:'?0:1);
    assert.equal(job.state,'stopped');
    if (mutations) {
      assert.equal(journal.active.pending,true);
      assert.deepEqual(ids(journal.recovery().remaining),['2']);
    }
  }
});

test('strict before and after filters exclude whole local boundary days',()=>{
  const item=d=>video(d,user,{likedAt:new Date(2026,1,d,12).toISOString()});
  const rows=[item(1),item(2),item(3),video(4)];
  assert.deepEqual(ids(selectRows(rows,'likes',{after:'2026-02-01',before:'2026-02-03'})),['2']);
  assert.throws(()=>selectRows(rows,'likes',{after:'2026-02-03',before:'2026-02-01'}),{code:'filter'});
});
test('a repeated saved ID is never approved for recovery',()=>{
  const db=memory(), j=new Journal(user,db), head=j.create('delete',false,[video(1),video(2)]);
  db.put(j.prefix+head.id+':plan:0',[['1',user],['1',user]]);
  assert.throws(()=>j.recovery(),{code:'storage'});
});

test('only a missing toggle before a possible change can switch to the profile viewer',async t=>{
  const {Site}=load({document:page(t),location:{href:origin},delay:immediate});
  const target=video(7788);
  const mount=body=>{const doc=page(t,target.url);doc.body.insertAdjacentHTML('beforeend','<main data-e2e="video-detail-container" data-video-id="7788">'+body+'</main>');return doc;};
  const active=()=>mount('<button data-e2e="like-icon" aria-pressed="true"></button>');
  const site=new Site(user);
  site.guard=()=>{};
  let loads=0,fallbacks=0,commits=0;
  site.open=async()=>++loads===1?mount('') : mount('<button data-e2e="like-icon" aria-pressed="false"></button>');
  site.cinema=async(item,signal,section)=>{
    assert.equal(section,'likes');
    fallbacks++;
    const doc=active();
    const like=doc.querySelector('button');
    like.onclick=()=>like.setAttribute('aria-pressed','false');
    return doc;
  };
  const args={item:target,action:'unlike',signal:new AbortController().signal,commit(){commits++;}};
  assert.equal((await site.perform(args)).status,'success');
  assert.equal(fallbacks,1);assert.equal(commits,1);
  site.open=async()=>active();
  await assert.rejects(site.perform(args),{code:'ambiguous'});
  assert.equal(fallbacks,1);assert.equal(commits,2);
  site.open=async()=>mount('<dialog open>Unexpected</dialog>');
  await assert.rejects(site.perform(args),{code:'dialog'});
  assert.equal(fallbacks,1);assert.equal(commits,2);
});

test('saved reposts survive recovery and history cleanup, scoped to one account',async()=>{
  const db=memory(),journal=new Journal(user,db);
  const repostedAt='2025-03-19T12:00:00.000Z';
  const items=[video(1,'alice',{repostedAt,caption:'private',thumbnail:'signed'}),video(2)];
  await batch({journal,items,action:'archive',dryRun:true}).run();
  assert.deepEqual(journal.savedReposts(),[]);
  journal.create('collect',false,items);
  const recovery=journal.recovery();
  assert.equal(recovery.head.action,'collect');
  assert.equal(recovery.items[0].repostedAt,repostedAt);
  await batch({journal,items:recovery.items,recovery,action:recovery.head.action,perform:options=>{
    assert.ok(journal.savedReposts().some(x=>x.id===options.item.id));
    return successful(options);
  }}).run();
  assert.equal(journal.results(journal.history[0])[0].repostedAt,repostedAt);
  journal.saveRepost(video(1,'alice'));
  journal.clearHistory();
  const rows=journal.savedReposts();
  assert.equal(rows.length,2);
  assert.ok(rows.every(x=>Date.parse(x.savedAt) && !x.caption && !x.thumbnail));
  assert.equal(rows.find(x=>x.id==='1').repostedAt,repostedAt);
  assert.equal(rows.find(x=>x.id==='2').repostedAt,null);
  assert.deepEqual(new Journal('other',db).savedReposts(),[]);
  journal.clear();
  assert.deepEqual(journal.savedReposts(),[]);
});
test('an unverified link write stops a protected removal before any account action',async()=>{
  const db=memory(),journal=new Journal(user,db);
  const put=db.put;
  db.put=(key,value)=>{if (!key.includes(':repost-')) put(key,value);};
  let called=false;
  await assert.rejects(batch({journal,action:'archive',perform:()=>{called=true;}}).run(),{code:'storage'});
  assert.equal(called,false);
});

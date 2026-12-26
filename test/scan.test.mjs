import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { load } from './helper.mjs';

const profileURL = 'https://www.tiktok.com/@Tester';
const nav = '<a data-e2e="nav-profile" href="/@Tester?lang=en">Profile</a>';
const video = (id, creator = 'tester', body = '') =>
  `<a href="/@${creator}/video/${id}?lang=en#tracking">${body}</a>`;
const end = '<p role="status">No more videos</p>';
const grid = (type, body) => `<div data-e2e="${type}-item-list">${body}</div>`;
function makeDoc(t, html, url = profileURL) {
  const dom = new JSDOM(html, { url });
  t.after(() => dom.window.close());
  return dom.window.document;
}

function fixture(t, html, section = 'posts', step = () => {}) {
  const doc = makeDoc(t, nav + html);
  const items = [];
  const controller = new AbortController();
  const api = load({ delay: async () => { step(doc); } });
  const options = { doc, section, guard() {}, signal: controller.signal, account: 'tester',
    onItems: rows => items.push(...rows) };
  return { doc, items, options, controller, api, run: () => api.scanProfile(options) };
}

test('profile links and Edit profile require a unique, visible, signed-in identity', t => {
  const { readAccount } = load();
  const edit = '<h1 data-e2e="user-title">@Tester</h1><button data-e2e="edit-profile-entrance">Edit profile</button>';
  assert.equal(readAccount(makeDoc(t, nav + nav)), 'tester');
  assert.equal(readAccount(makeDoc(t, edit)), 'tester');
  assert.equal(readAccount(makeDoc(t, '<a href="/@tester"><button>Profile</button></a>')), 'tester');
  assert.equal(readAccount(makeDoc(t, '<nav><a aria-label="Profile" href="/@tester"></a></nav>')), 'tester');
  assert.equal(readAccount(makeDoc(t, edit, 'https://www.tiktok.com/@other')), null);
  assert.equal(readAccount(makeDoc(t, '<h1 data-e2e="user-title">tester</h1>')), null);
  assert.equal(readAccount(makeDoc(t, '<a href="/@tester">Profile</a>')), null);
  assert.equal(readAccount(makeDoc(t, '<main><a href="/@tester"><button>Profile</button></a></main>')), null);
  assert.equal(readAccount(makeDoc(t, nav + nav.replace('Tester', 'other'))), null);
  assert.equal(readAccount(makeDoc(t, nav + '<button id="header-login-button">Log in</button>')), null);
  assert.equal(readAccount(makeDoc(t, '<div style="display:none">' + nav + '</div>')), null);
  assert.equal(readAccount(makeDoc(t, nav.replace('/@', 'https://example.org/@'))), null);
  assert.equal(readAccount(makeDoc(t, nav, 'https://other.example/@Tester')), null);
});

test('post discovery strips URL decorations, rejects foreign origins, authors, recommendations and duplicates', async t => {
  const id = '7390000000000123456';
  const { run, items } = fixture(t, video('700') + grid('user-post', [
    '<article><img src="https://p16.tiktokcdn.com/path" alt="City walk #street created by Sam with Sam’s sound">',
    video(id, 'TeSter'), '<span data-e2e="video-card-badge">Pinned</span>',
    '<time itemprop="datePublished" datetime="2025-06-21T18:10:00+03:00"></time>',
    '<span data-e2e="video-views">10,001</span><span data-e2e="like-count">0</span>',
    '<span data-e2e="share-count">11</span><span data-e2e="comment-count">8</span>',
    '<span data-e2e="video-duration">01:08</span><span data-e2e="video-visibility">Only you</span></article>',
    video(id), video('1234', 'another'), video('invalid'), '<a href="/@tester/photo/555">Photos</a>',
    '<a href="//bad.example/@tester/video/1">External</a>', '<a href="/@tester/video/20/anything">Invalid path</a>',
    '<div data-e2e="recommendations">' + video('900') + '</div>', '<div hidden>' + video('901') + '</div>',
    end
  ].join('')));
  assert.equal((await run()).complete, true);
  assert.deepEqual(items, [{
    id, creator: 'tester', url: 'https://www.tiktok.com/@tester/video/' + id,
    thumbnail: 'https://p16.tiktokcdn.com/path', caption: 'City walk #street',
    pinned: true, visibility: 'private', collection: null,
    publishedAt: '2025-06-21T15:10:00.000Z', repostedAt: null, favoritedAt: null, likedAt: null,
    views: 10001, likes: 0, shares: 11, comments: 8, duration: 68
  }]);
});

test('reposts use only the requested tab and never inherit the publication date', async t => {
  const { doc, items, run } = fixture(t, grid('user-post', video('1')) +
    '<button role="tab" aria-selected="false" data-e2e="repost-tab">Compartidos</button>', 'reposts');
  let clicks = 0;
  doc.querySelector('button').onclick = e => {
    clicks++;
    e.currentTarget.setAttribute('aria-selected', 'true');
    doc.body.insertAdjacentHTML('beforeend', grid('user-repost', '<div data-e2e="user-repost-item">' +
      video('999', 'Artist', '<img alt="" src="https://example.org/watch">') +
      '<time itemprop="datePublished" datetime="2022-01-01T00:00:00Z"></time>' +
      '<time data-e2e="like-time" datetime="2024-01-01T00:00:00Z"></time>' +
      '<span data-e2e="video-views">65.7K</span></div>' + end));
  };
  await run();
  assert.equal(clicks, 1);
  assert.deepEqual(items.map(row => row.id), ['999']);
  assert.equal(items[0].publishedAt, '2022-01-01T00:00:00.000Z');
  assert.equal(items[0].viewsLabel, '65.7K');
  for (const field of ['repostedAt', 'likedAt', 'favoritedAt', 'views', 'caption', 'pinned', 'thumbnail']) {
    assert.equal(items[0][field], null);
  }
});

test('the owner onboarding prompt means empty, while a photo-only view stays unconfirmed', async t => {
  const owner = fixture(t, '<main><button role="tab" aria-selected="true">Videos</button>' +
    '<p>Upload your first video</p><p>Your videos will appear here</p></main>');
  assert.equal((await owner.run()).complete, true);
  assert.equal(owner.items.length, 0);
  const photos = fixture(t, grid('favorites', '<a href="/@tester/photo/111"></a>' + end), 'favorites');
  const report = await photos.run();
  assert.equal(report.complete, false);
  assert.match(report.reason, /photo/);
  assert.equal(photos.items.length, 0);
});

test('Favorites switches to Posts and reads just one selected subview', async t => {
  const { doc, items, run } = fixture(t, '<main><button role="tab" aria-selected="true">Favorites</button>' +
    '<button id="posts" aria-pressed="false">Posts 2</button>' +
    '<button id="collections" aria-pressed="true">Collections 1</button>' +
    '<div role="grid">' + video('11') + '</div></main>', 'favorites');
  const posts = doc.getElementById('posts');
  posts.onclick = () => {
    posts.setAttribute('aria-pressed', 'true');
    doc.getElementById('collections').setAttribute('aria-pressed', 'false');
    doc.querySelector('[role="grid"]').innerHTML = '<div><img alt="Cover title created by Tester with sound">' +
      video('21') + '</div>' + video('22') + end;
  };
  await run();
  assert.deepEqual(items.map(row => row.id), ['21', '22']);
  assert.equal(items[0].caption, 'Cover title');
  assert.equal(items[1].caption, null);
});

test('typed cards without a list marker cannot import bare links, captions or ambiguous cards', async t => {
  const { items, run } = fixture(t, '<main><button role="tab" aria-selected="true">Reposts</button><div>' +
    '<div data-e2e="user-repost-item">' + video('1') + '<span data-e2e="video-desc">' + video('2') + '</span></div>' +
    '<div data-e2e="user-repost-item">' + video('3') + video('4') + '</div>' +
    video('5') + end + '</div></main>', 'reposts');
  await run();
  assert.deepEqual(items.map(row => row.id), ['1']);
});

test('large static grids yield to cancellation and report incremental batches', async t => {
  const content = Array.from({ length: 230 }, (_, i) => video(String(1000 + i))).join('');
  const full = fixture(t, grid('user-post', content + end));
  const batches = [];
  full.options.onItems = entries => batches.push(entries);
  await full.run();
  assert.ok(batches.length > 1);
  assert.equal(batches.flat().length, 230);
  const partial = fixture(t, grid('user-post', content + end), 'posts', () => partial.controller.abort());
  await assert.rejects(partial.run(), { name: 'AbortError' });
  assert.ok(partial.items.length > 0 && partial.items.length < 230);
});

test('favorites preserve a per-video collection label and a valid event timestamp', async t => {
  const { items, run } = fixture(t, grid('favorites', '<article>' + video('2', 'artist') +
    '<p data-e2e="collection-name">Travel</p><div data-e2e="video-desc"></div>' +
    '<time data-e2e="favorite-time" datetime="2025-01-01T09:10:00Z"></time>' +
    '<meta itemprop="duration" content="PT2M1S"></article>' + end), 'favorites');
  await run();
  assert.equal(items[0].collection, 'Travel');
  assert.equal(items[0].favoritedAt, '2025-01-01T09:10:00.000Z');
  assert.equal(items[0].duration, 121);
  assert.equal(items[0].caption, '');
});

test('a selected Liked tab must own its ARIA panel and date fields must be valid', async t => {
  const { items, run } = fixture(t, '<button role="tab" aria-selected="true" aria-controls="mine">Liked</button>' +
    '<div role="tabpanel" id="wrong"><div role="grid">' + video('13') + '</div></div>' +
    '<div role="tabpanel" id="mine"><div role="grid"><div role="gridcell">' + video('14', 'artist') +
    '<time data-e2e="like-time" datetime="2025-02-31T00:00:00Z"></time>' +
    '</div>' + end + '</div></div>', 'likes');
  await run();
  assert.deepEqual(items.map(item => item.id), ['14']);
  assert.equal(items[0].likedAt, null);
});

test('scrolls an inner container and discovers recycled links without double-counting', async t => {
  let tick = 0;
  const { doc, run, items } = fixture(t, grid('user-liked', video('101')), 'likes', d => {
    const list = d.querySelector('div');
    if (++tick === 1) list.querySelector('a').href = '/@tester/video/102';
    if (tick === 2) list.insertAdjacentHTML('beforeend', video('103') + video('101') + end);
  });
  const list = doc.querySelector('div');
  list.style.overflowY = 'auto';
  Object.defineProperties(list, { scrollHeight: { value: 1500 }, clientHeight: { value: 500 } });
  assert.equal((await run()).complete, true);
  assert.deepEqual(items.map(row => row.id), ['101', '102', '103']);
  assert.equal(list.scrollTop, 1000);
});

test('returning to a profile tile matches its creator, ID and canonical URL', async t => {
  const { api, options } = fixture(t, grid('user-post', video('1') + video('2') + end));
  const item = { id: '2', creator: 'tester', url: 'https://www.tiktok.com/@tester/video/2' };
  const link = await api.locateProfileVideo({ ...options, item });
  assert.equal(link.pathname, '/@tester/video/2');
  item.url += '3';
  assert.equal(await api.locateProfileVideo({ ...options, item }), null);
});

test('distinguishes an explicit empty account, uncertain coverage and an unsupported layout', async t => {
  const empty = fixture(t, '<button role="tab" aria-selected="true">Videos</button><div role="status">No posts yet</div>');
  assert.equal((await empty.run()).complete, true);
  const stalled = fixture(t, grid('user-post', video('101')));
  assert.equal((await stalled.run()).complete, false);
  assert.equal(stalled.items.length, 1);
  const missing = fixture(t, grid('user-post', video('102')), 'reposts');
  await assert.rejects(missing.run(), { code: 'layout' });
  assert.equal(missing.items.length, 0);
  const multiple = fixture(t, grid('user-liked', video('45')) + grid('user-liked', video('46')), 'likes');
  await assert.rejects(multiple.run(), { code: 'layout' });
});

test('abort, account switch and grid replacement prevent later discovery', async t => {
  const before = fixture(t, '<button role="tab">Reposts</button>', 'reposts');
  let clicks = 0;
  before.doc.querySelector('button').onclick = () => clicks++;
  before.controller.abort();
  await assert.rejects(before.run(), { name: 'AbortError' });
  assert.equal(clicks, 0);
  const during = fixture(t, grid('user-post', video('101')), 'posts', d => {
    d.querySelector('div').insertAdjacentHTML('beforeend', video('102'));
    during.controller.abort();
  });
  await assert.rejects(during.run(), { name: 'AbortError' });
  assert.equal(during.items.length, 1);
  const account = fixture(t, grid('user-post', video('101')), 'posts', d => d.querySelector('a').href = '/@other');
  await assert.rejects(account.run(), { code: 'account' });
  const replaced = fixture(t, grid('user-post', video('1')), 'posts', d => d.querySelector('div').remove());
  await assert.rejects(replaced.run(), { code: 'layout' });
});

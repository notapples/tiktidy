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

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

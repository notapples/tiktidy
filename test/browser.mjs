/**
 * Offline desktop integration. All requests are fulfilled from in-memory fixtures
 * before navigation. No existing browser context, real users or TikTok traffic.
 */
import {chromium} from 'playwright-core';
import {readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const exe=[process.env.TIKTIDY_BROWSER,
  join(process.env.LOCALAPPDATA||'', 'BraveSoftware/Brave-Browser/Application/brave.exe'),
  'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/chromium','/usr/bin/google-chrome','/Applications/Brave Browser.app/Contents/MacOS/Brave Browser'
].find(p=>p && existsSync(p));
if (!exe) throw Error('Set TIKTIDY_BROWSER to a local Chromium-based browser executable.');
const source=readFileSync(new URL('../TikTidy.user.js',import.meta.url),'utf8');
const shots=process.argv.includes('--screenshots');
const browser=await chromium.launch({executablePath:exe,headless:true});
const ctx=await browser.newContext({viewport:{width:1040,height:820},reducedMotion:'reduce',serviceWorkers:'block',locale:'en-US'});
const profile='https://www.tiktok.com/@river.day';
const nav='<nav><a data-e2e="nav-profile" href="/@river.day">Profile</a></nav>';
const titles=[
  ['marin.film','Morning fog on the Pacific coast #35mm','28.1K'],
  ['studio.moss','Throwing a little speckled mug, start to finish','12.6K'],
  ['mikainmotion','Last train through Osaka #nightwalk','314K'],
  ['arlo.trails','A slow weekend in the mountains','96.4K'],
  ['jun.cooks','Five ingredients for a perfect tomato tart','8,702'],
  ['formandink','Inside the print shop #risograph','51.9K'],
  ['lea.swims','Blue hour in the Mediterranean','18.4K'],
  ['kat.shoots','The sound of a summer storm','123K']
];
const colors=[['#e6bfa3','#8399a8','#203843'],['#e4ccb2','#bc784f','#7a443b'],['#484486','#bc4d72','#191d3c'],['#b4cec9','#68807b','#2d574b'],['#e0b673','#d2643d','#9f3730'],['#e4b9b2','#d15f72','#422050'],['#9adae5','#399cab','#1d425e'],['#bdc8cd','#697281','#374156']];
function cover(i) {
  const [a,b,c]=colors[i%8];
  const designs=[
    '',
    '<ellipse fill="#e2a669" cx="45" cy="100" rx="45" ry="12"/><rect fill="#854f39" width="70" height="43" x="22" y="45" rx="19"/><rect fill="#c78655" width="56" height="69" x="10" y="31" rx="18"/><ellipse fill="#f2c58a" cx="38" cy="34" rx="28" ry="10"/><ellipse fill="#654434" cx="38" cy="35" rx="22" ry="6"/>',
    '<path fill="#221b45" d="M0 0H25V63H60V22H90V120H0Z"/><path stroke="#ea7493" stroke-width="9" d="M14 12V56M75 30V63M10 110L40 74M78 110L56 74"/><rect fill="#f1bbb0" x="28" y="42" width="35" height="47" rx="7"/><rect fill="#1b1d37" x="33" y="52" width="25" height="18"/>',
    '',
    '<circle fill="#f4d5a0" cx="47" cy="61" r="49"/><circle fill="#cf4f22" cx="47" cy="61" r="39"/><path d="M20 28L73 90M74 30L24 93" stroke="#efaa67" stroke-width="6"/><path d="M18 33Q30 30 35 51Q19 53 18 33M45 79Q52 60 70 64Q60 81 45 79" fill="#40633d"/>',
    '<path d="M9 14H81V103H9Z" fill="#ede6d3"/><circle fill="#d93872" cx="45" cy="45" r="30"/><path d="M12 85L68 23L72 92Z" fill="#354791" opacity=".8"/>',
    '<path d="M0 41Q30 20 62 40L90 35V120H0Z" fill="#127694"/><path d="M0 71Q28 47 45 77T90 67V120H0Z" fill="#004f68"/><path fill="#eeefd2" d="M44 12L23 50H44ZM48 25L64 50H48ZM16 54H70L61 62H25Z"/>',
    '<path fill="#4c5468" d="M0 36Q11 0 34 18Q60 -12 73 10L90 4V63H0Z"/><path d="M57 33L26 74H43L29 109L69 59H52Z" fill="#f6dc98"/>'
  ];
  if (designs[i%8]) return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 120"><rect width="90" height="120" fill="'+a+'"/>'+designs[i%8]+'</svg>';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 120"><rect width="90" height="120" fill="'+a+'"/><circle cx="'+(20+i%4*15)+'" cy="32" r="18" fill="#fff4cc"/><path d="M0 74L28 31L60 71L80 45L100 81V120H0Z" fill="'+b+'"/><path d="M0 90Q30 '+(i%2?32:108)+' 90 68V120H0Z" fill="'+c+'"/></svg>';
}
function card(i,post) {
  const [creator,title,views]=titles[i%8], id=String(7720000000000000000n+BigInt(i));
  return '<article><a href="/@'+(post?'river.day':creator)+'/video/'+id+'"><img src="/cover/'+i+'"></a><p data-e2e="video-desc">'+title+'</p><span data-e2e="video-views">'+views+'</span><time data-e2e="repost-time" datetime="2026-06-'+(24-i%20)+'T12:00:00Z"></time></article>';
}
const grid=(name,n,post=false)=>'<div data-e2e="'+name+'-item-list">'+Array.from({length:n},(_,i)=>card(i,post)).join('')+'<p role="status">No more videos</p></div>';
const fixture='<style>body{background:#101013;margin:0}nav,article,[role=status]{height:1px;overflow:hidden}img{width:1px;height:1px}</style>'+nav+grid('user-repost',128)+grid('user-post',2,true)+grid('user-liked',2)+grid('favorites',2);
function ownerViewer() {
  document.addEventListener('click',e=>{
    const tile=e.target.closest('a[href*="/@river.day/video/"]');
    if (!tile) return;
    e.preventDefault();
    history.pushState({},'',tile.href);
    const id=tile.pathname.split('/').at(-1);
    const row=document.createElement('section');
    row.setAttribute('data-cinema-mode-snap-row',id);
    document.body.append(row);
    function button(parent,key,text,run) {
      const b=document.createElement('button');
      b.setAttribute('data-e2e',key);
      b.textContent=text;b.onclick=run;
      parent.append(b);
      return b;
    }
    function save(key) {
      localStorage.setItem(key+id,1+Number(localStorage.getItem(key+id)));
    }
    button(row,'cinema-more-menu-trigger','More',()=>{
      const menu=document.createElement('div');
      row.append(menu);
      button(menu,'video-privacy-settings','Privacy settings',()=>{
        menu.remove();
        const dialog=document.createElement('div');
        dialog.setAttribute('role','dialog');
        row.append(dialog);
        const picker=button(dialog,'video-setting-choose',localStorage.getItem('private:'+id)?'Only you':'Everyone',()=>{
          button(dialog,'video-watch-list','Only you',()=>{picker.textContent='Only you';});
        });
        button(dialog,'video-setting-down','Save',()=>{save('private:');dialog.remove();});
      });
      button(menu,'video-delete','Delete',()=>{
        menu.remove();
        const dialog=document.createElement('div');
        dialog.setAttribute('role','dialog');
        dialog.textContent='Delete this video?';
        row.append(dialog);
        button(dialog,'video-modal-delete','Delete',()=>{
          dialog.remove();
          save('delete:');
          const notice=document.createElement('p');
          notice.setAttribute('role','status');
          notice.textContent='Post deleted';
          row.append(notice);
        });
      });
    });
  });
}

function extraStates() {
  const id=location.pathname.split('/').at(-1);
  if (location.pathname.startsWith('/@river.day/') && localStorage.getItem('delete:'+id)) {
    const unavailable=document.createElement('h2');
    unavailable.dataset.e2e='video-unavailable';
    unavailable.textContent='Video unavailable';
    document.querySelector('[data-video-id]').replaceWith(unavailable);
    return;
  }
  if (id==='7720000000000000003') {
    const root=document.querySelector('[data-video-id]');
    const save=document.createElement('button');
    save.dataset.e2e='favorite-icon';
    save.ariaPressed=String(!!localStorage.getItem('saved:'+id));
    save.onclick=()=>{localStorage.setItem('saved:'+id,'1');save.ariaPressed='true';};
    const manage=document.createElement('button');
    manage.ariaLabel='Manage collections';
    manage.onclick=()=>{
      const dialog=document.createElement('dialog');
      dialog.innerHTML='<h2>Manage collections</h2><input type="checkbox" aria-label="Reposts" aria-description="Private"><button>Done</button>';
      const box=dialog.querySelector('input');
      box.checked=!!localStorage.getItem('member:'+id);
      dialog.querySelector('button').onclick=()=>{
        if (box.checked) localStorage.setItem('member:'+id,'1');
        dialog.remove();
      };
      root.append(dialog);
      dialog.showModal();
    };
    root.append(save,manage);
    return;
  }
  for (const icon of ['like-icon','favorite-icon']) {
    const key=icon+':'+id;
    const b=document.createElement('button');
    b.textContent=icon;
    b.dataset.e2e=icon;
    b.setAttribute('aria-pressed',String(!localStorage.getItem(key)));
    b.onclick=()=>{
      localStorage.setItem(key,1+Number(localStorage.getItem(key)));
      b.setAttribute('aria-pressed','false');
    };
    document.querySelector('[data-video-id]').append(b);
  }
}
function mockInbox() {
  const list=document.createElement('div');
  list.dataset.e2e='chat-list';
  document.body.append(list);
  for (const [i,name] of ['User','Account not found','@user8723401','User','River','Studio','User'].entries()) {
    const row=document.createElement('div');
    row.dataset.e2e='chat-list-item';
    row.dataset.conversationId=String(900+i);
    if (i===6) row.dataset.chatType='group';
    row.innerHTML='<strong data-e2e="chat-name">'+name+'</strong><span>Account not found</span><button>More</button>';
    if (i===5) row.insertAdjacentHTML('afterbegin','<a href="/@studio">Profile</a>');
    list.append(row);
    row.querySelector('button').onclick=()=>{
      const menu=document.createElement('div');
      menu.setAttribute('role','menu');
      menu.innerHTML='<button>Delete chat</button>';
      row.append(menu);
      menu.firstChild.onclick=()=>{
        menu.remove();
        const dialog=document.createElement('div');
        dialog.setAttribute('role','dialog');
        dialog.innerHTML='<h2>Delete chat?</h2><button>Cancel</button><button>Delete</button>';
        document.body.append(dialog);
        dialog.lastChild.onclick=()=>{
          dialog.remove();
          row.remove();
        };
      };
    };
  }
}
const errors=[];
let visits=0;
await ctx.route('**/*',async route=>{
  const url=new URL(route.request().url());
  if (url.origin!=='https://www.tiktok.com') return route.abort();
  if (url.pathname.startsWith('/cover/')) return route.fulfill({contentType:'image/svg+xml',body:cover(Number(url.pathname.split('/').at(-1)))});
  let html=fixture+'<script>('+ownerViewer.toString()+')()</script>';
  if (url.pathname.includes('/video/')) {
    visits++;
    const id=url.pathname.split('/').at(-1);
    html=nav+'<div data-e2e="video-detail-container" data-video-id="'+id+'"><button data-e2e="video-share-repost" aria-label="Remove repost">Toggle</button></div>'+
    '<script>const key="sent:'+id+'", b=document.querySelector("button");if(localStorage.getItem(key))b.ariaLabel="Repost";b.onclick=()=>{localStorage.setItem(key,1+Number(localStorage.getItem(key)));b.ariaLabel="Repost"}</script>';
  }
  if (url.pathname.includes('/video/')) html+='<script>('+extraStates.toString()+')()</script>';
  if (url.pathname==='/messages') html=nav+'<script>('+mockInbox.toString()+')()</script>';
  if (url.pathname==='/@studio') html=nav+'<main><h2>Account not found</h2></main>';
  if (url.pathname.includes('/player/')) html='<p>Local preview fixture</p>';
  return route.fulfill({contentType:'text/html',body:'<!doctype html><html><body>'+html+'</body></html>'});
});
await ctx.addInitScript(()=>{
  // Expose the normally closed shadow root only inside this instrumented fixture.
  const attach=Element.prototype.attachShadow;
  Element.prototype.attachShadow=function(){return attach.call(this,{mode:'open'});};
  window.GM_getValue=(key,d)=>JSON.parse(localStorage.getItem(key))??d;
  window.GM_setValue=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
  window.GM_deleteValue=k=>localStorage.removeItem(k);
  window.GM_listValues=()=>Object.keys(localStorage);
});
const page=await ctx.newPage();
page.setDefaultTimeout(7000);
page.on('pageerror',err=>{errors.push(err.message);console.error(err.message);});
const ui=page.locator('[data-tiktidy]');
const act=(name)=>ui.locator('[data-act="'+name+'"]').first().click();
const field=name=>ui.locator('[name="'+name+'"]');
const screen=async name=>{
  if (!shots) return;
  await ui.locator('.panel').screenshot({path:join('docs',name+'.png'),animations:'disabled'});
};
const fit=async()=>assert.ok(await ui.locator('.panel').evaluate(el=>[el,...el.querySelectorAll('.row,.bottom,.bar,.heading')].every(x=>x.scrollWidth<=x.clientWidth+1)));
const open=async()=>{await page.addScriptTag({content:source});await act('open');};
const tab=key=>ui.locator('[data-key="'+key+'"]').click();
const nextScan=async()=>{await act('scan');await field('pick').first().waitFor();};
const sent=async()=>page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('sent:')).map(k=>localStorage[k]));
try {
  console.log('Fixture browser',browser.version());
  await page.goto(profile);
  await open();await fit();
  await nextScan();
  assert.ok(await field('pick').count()<25);
  for (const index of [0,2,3]) await field('pick').nth(index).check();
  await ui.locator('[data-act=exclude]').nth(1).click();
  await fit();await screen('library');
  await act('preview');await ui.locator('iframe[title="TikTok preview"]').waitFor();await act('back');
  assert.equal(await field('saveTo').inputValue(),'unrepost');
  await field('saveTo').press('ArrowDown');
  assert.equal(await field('saveTo').inputValue(),'archive');
  await field('query').fill('Osaka');
  await act('all');
  await act('review');
  assert.match(await ui.locator('.panel').innerText(),/16 videos/);
  await act('start');await ui.getByText('Dry run complete').waitFor();
  assert.equal(visits,0);
  await act('back');await act('saved');
  await ui.getByText('No saved reposts yet.').waitFor();
  await act('back');await act('reset');
  await act('filters');await field('viewsMin').fill('8000');await act('apply');
  await act('all');await act('review');assert.match(await ui.locator('.panel').innerText(),/16 videos/);
  await act('back');await act('reset');await act('none');
  await field('pick').first().check();
  await ui.locator('.track').click();
  await act('review');await act('start');
  await ui.getByText('Batch results').waitFor({timeout:12000});
  assert.match(await ui.locator('.panel').innerText(),/1 verified/);
  assert.deepEqual(await sent(),['1']);
  assert.equal(visits,2);
  await act('back');
  await act('all');await act('review');await act('start');await act('pause');
  await act('minimize');await act('open');await act('resume');
  await page.keyboard.press('Alt+Shift+x');
  await ui.getByText('Batch stopped').waitFor();
  assert.deepEqual(await sent(),['1']);
  await act('back');
  await tab('posts');await nextScan();
  await field('action').press('ArrowDown');await act('all');
  await ui.locator('.track').click();await act('review');
  assert.ok(await ui.locator('[data-act=start]').isDisabled());
  await field('confirm').fill('delete');assert.ok(await ui.locator('[data-act=start]').isDisabled());
  await field('confirm').fill('DELETE');assert.ok(await ui.locator('[data-act=start]').isEnabled());
  await field('confirm').fill('');await screen('review');await act('back');
  await act('settings');await field('theme').press('ArrowDown');await act('back');
  await page.setViewportSize({width:390,height:844});await fit();await screen('compact');
  await page.setViewportSize({width:1040,height:820});
  await tab('likes');await nextScan();await act('all');await act('review');await act('start');
  await ui.getByText('Dry run complete').waitFor();await act('back');
  await tab('favorites');await nextScan();
  await tab('activity');await act('details');
  await act('back');await act('clearHistory');await act('clearNow');
  await ui.getByText('No matching activity').waitFor();
  await act('saved');
  assert.equal(await ui.locator('.row').count(),1);
  assert.match(await ui.locator('.row').innerText(),/Reposted .*2026 · Saved/);
  await act('preview');await ui.getByText('Saved locally').waitFor();
  await act('back');await act('back');

  const assertVerified=async(operation,index=0)=>{
    await tab(operation==='private'||operation==='delete'?'posts':operation);
    await nextScan();
    if (operation==='delete' && await field('action').inputValue()!=='delete') await field('action').press('ArrowDown');
    await field('pick').nth(index).check();
    if (await field('dry').isChecked()) await ui.locator('.track').click();
    await act('review');
    if (operation==='delete') await field('confirm').fill('DELETE');
    await act('start');
    await ui.getByText('Batch results').waitFor({timeout:13000});
    assert.match(await ui.locator('.panel').innerText(),/1 verified/);
    console.log('Verified mock '+operation);
    await act('back');
  };
  await assertVerified('private');
  await assertVerified('delete',1);
  await assertVerified('likes');
  await assertVerified('favorites');
  for (const key of ['private','delete','like-icon','favorite-icon']) {
    const saved=await page.evaluate(k=>Object.keys(localStorage).filter(x=>x.startsWith(k+':')).map(x=>localStorage[x]),key);
    assert.deepEqual(saved,['1']);
  }
  await tab('reposts');await nextScan();
  await field('saveTo').press('End');
  assert.equal(await field('saveTo').inputValue(),'collect');
  await field('pick').nth(3).check();
  await ui.locator('.track').click();await act('review');
  await ui.getByText(/Create a private Reposts/).waitFor();
  await act('start');await ui.getByText('Batch results').waitFor({timeout:15000});
  assert.match(await ui.locator('.panel').innerText(),/1 verified/);
  assert.deepEqual(await page.evaluate(()=>['saved','member','sent'].map(key=>localStorage.getItem(key+':7720000000000000003'))),['1','1','1']);
  console.log('Verified mock private Reposts collection and removal.');
  await act('back');await nextScan();await act('all');await act('review');await act('start');
  await act('pause');await page.reload();await open();
  await ui.getByText(/Unfinished batch/).waitFor();
  await act('recover');await ui.getByText(/Interrupted batch/).waitFor();
  assert.match(await ui.locator('.panel').innerText(),/Interrupted batch/);
  await act('start');
  await ui.getByText('Dry run complete').waitFor();
  await act('back');
  await act('details');
  const downloadPromise=page.waitForEvent('download');
  await ui.locator('[data-format=json]').click();
  const download=await downloadPromise;
  const records=JSON.parse(readFileSync(await download.path(),'utf8'));
  assert.equal(records.length,128);
  assert.equal(new Set(records.map(x=>x.id)).size,128);
  assert.ok(records.every(x=>x.status==='simulated'));
  assert.ok(records[0].repostedAt.startsWith('2026-06-24'));
  await act('back');
  await act('settings');await act('clear');await act('clearNow');
  await ui.getByText('Scan reposts').waitFor();
  assert.ok(await page.evaluate(()=>!Object.keys(localStorage).some(x=>x.startsWith('ts:'))));
  console.log('Verified paused reload, explicit recovery, export and clearing local data.');
  await page.goto('https://www.tiktok.com/messages');
  await page.evaluate(()=>{
    const list=document.querySelector('[data-e2e="chat-list"]');
    list.dataset.e2e='dm-new-conversation-list';
    list.innerHTML=Array.from({length:30},(_,i)=>{
      const id='0:1:100:'+String(200+i);
      const name=i>=20?'':i===1?'User':'River';
      return '<div data-index="'+i+'" data-conversation-id="'+id+'">'+
        '<div id="more-action-icon-'+id+'" data-e2e="dm-new-conversation-item" data-conv-id="'+id+'">'+
        '<div><div data-e2e="dm-new-conversation-avatar"></div><div>'+
        '<p data-e2e="dm-new-conversation-nickname"><span>'+name+'</span></p>'+
        '<p>Account not found</p></div></div><div><div role="button" tabindex="-1"></div></div></div></div>';
    }).join('');
    list.onclick=()=>{throw Error('Scan opened a conversation');};
  });
  await open();await nextScan();
  assert.equal(await field('pick').count(),1);
  assert.equal(await field('pick').getAttribute('data-id'),'id:0:1:100:201');
  assert.match(await ui.locator('.panel').innerText(),/Checked 20 of 30 loaded chats\. 10 skipped/);
  await fit();
  console.log('Verified new DM inbox, unreadable placeholders and preview isolation.');
  await page.evaluate(()=>{
    const list=document.querySelector('[data-e2e="dm-new-conversation-list"]');
    list.style.cssText='height:100px;overflow-y:auto';
    const row=list.firstChild.cloneNode(true);
    row.style.height='250px';
    row.querySelector('span').textContent='User';
    list.replaceChildren(row);
    list.onscroll=()=>{
      const id=list.scrollTop>=100?'0:1:100:500':'0:1:100:200';
      row.dataset.conversationId=id;
      row.firstChild.dataset.convId=id;
      row.firstChild.id='more-action-icon-'+id;
    };
  });
  await act('scan');
  await ui.getByText(/Checked 2 unique chats/).waitFor({timeout:12000});
  assert.equal(await field('pick').count(),2);
  assert.equal(await page.locator('[data-e2e="dm-new-conversation-list"]').evaluate(el=>el.scrollTop),0);
  console.log('Verified auto-scroll, recycled chat IDs and scroll restoration.');
  await page.goto('https://www.tiktok.com/messages');
  await open();
  await ui.locator('.switch').click();
  await nextScan();
  assert.equal(await field('pick').count(),5);
  const kind=key=>ui.locator('[name=dmKind][value="'+key+'"]');
  await act('all');
  await ui.locator('label:has([name=checkProfiles])').click();
  assert.ok(await ui.locator('[data-act=review]').isDisabled());
  await ui.locator('label:has([name=checkProfiles])').click();
  await kind('deleted').uncheck();
  await kind('deleted').check();
  assert.equal(await ui.locator('[name=pick]:checked').count(),3);
  await fit();
  if (process.argv.includes('--dm-shot') || shots)
    await ui.locator('.panel').screenshot({path:join('docs','dms.png'),animations:'disabled'});
  await page.setViewportSize({width:390,height:800});await fit();
  await page.setViewportSize({width:1040,height:820});
  await act('review');
  assert.match(await ui.locator('.panel').innerText(),/3 chats/);
  assert.ok(await ui.locator('[data-act=start]').isDisabled());
  assert.equal(await field('confirm').count(),1);
  const chats=page.locator('[data-conversation-id]');
  assert.equal(await chats.count(),7);
  await act('back');await act('none');
  await field('pick').last().check();
  await ui.locator('[data-act=locate]').last().click();
  await act('open');
  assert.equal(await field('dry').count(),0);await act('review');
  assert.ok(await ui.locator('[data-act=start]').isDisabled());
  await field('confirm').fill('DELETE');await act('start');
  await ui.getByText('Batch results').waitFor({timeout:12000});
  assert.match(await ui.locator('.panel').innerText(),/1 verified/);
  assert.deepEqual(await chats.evaluateAll(els=>els.map(el=>el.dataset.conversationId)),['900','901','902','903','904','906']);
  assert.ok(await page.evaluate(()=>!Object.keys(localStorage).some(x=>x.startsWith('ts:'))));
  console.log('Verified DM profile scan, filters, responsive layout, live review, confirmation, scoped chat removal and privacy.');
  assert.deepEqual(errors,[]);
  console.log('Passed isolated browser tests, including the packaged script, scoped selection, preview, filters, dry run, mock mutation and refresh, stop, confirmation, responsive layout and history.');
} catch(error) {
  console.error((await ui.locator('.panel').innerText().catch(()=>'' )).slice(0,900));
  throw error;
} finally {await browser.close();}

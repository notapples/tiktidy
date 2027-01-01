import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { load } from './helper.mjs';

const api=load({delay:async(ms,signal)=>signal.throwIfAborted()});
const {scanDMs,deleteDM,dmProfile,dmMatch,selectRows,planRows,Batch,dmJournal}=api;
const account='owner';
const nav='<nav><a data-e2e="nav-profile" href="/@owner">Profile</a></nav>';
const row=(id,name='User',extra='',attrs='')=>'<div data-e2e="chat-list-item" data-conversation-id="'+id+'" '+attrs+'>'+
  '<strong data-e2e="chat-name">'+name+'</strong>'+extra+'<button>Delete chat</button></div>';
function page(t,html,path='/messages') {
  const dom=new JSDOM(nav+html,{url:'https://www.tiktok.com'+path});
  t.after(()=>dom.window.close());
  return dom.window.document;
}
async function scan(doc,inspect) {
  const items=[];
  await scanDMs({doc,account,signal:new AbortController().signal,inspect,onItems:rows=>items.push(...rows)});
  return items;
}
function run(doc,item,options={}) {
  return deleteDM({doc,item,account,signal:new AbortController().signal,commit:()=>{},...options});
}

test('DM patterns are exact, case insensitive and distinguish the three candidates',()=>{
  for (const [name,kind] of [[' user ','deleted'],['@User','deleted'],['ACCOUNT NOT FOUND','blocked'],
    ['user123456','banned'],['@User 123456789','banned'],['This account has been banned','banned']])
    assert.equal(dmMatch({name:name.trim()}).kind,kind);
  for (const name of ['User name','user42','@user123456x','Account not found today','myuser123456',''])
    assert.equal(dmMatch({name}),null);
  assert.equal(dmMatch({name:'User',handle:'user1234567'}).kind,'banned');
  assert.equal(dmMatch({name:'Mia',handle:'user1234567'}),null);
  assert.equal(dmMatch({name:'User',accountStatus:'Account not found'}).kind,'blocked');
  assert.equal(dmMatch({name:'User',accountStatus:'Active'}),null);
});

test('DM scan ignores message previews, groups, hidden rows, duplicate IDs and unbound names',async t=>{
  const doc=page(t,row('1','Real','<span>Account not found</span>')+row('2','User','','data-chat-type="group"')+
    row('3','User','','hidden')+row('4')+row('4')+row('')+row('5','User','<a href="/@owner">Self</a>')+
    row('6','User','<span data-e2e="account-status">Account not found</span>')+
    row('7','Mira','<span data-e2e="account-status">This account was fine</span>')+
    '<aside>Account not found</aside>');
  const items=await scan(doc);
  assert.deepEqual(items.map(x=>[x.id,x.kind]),[['id:6','blocked']]);
});

const inbox=content=>'<div data-e2e="dm-new-conversation-list">'+content+'</div>';
function conversation(id,name,preview='',outer=id) {
  return '<div data-index="0" data-conversation-id="'+outer+'">'+
    '<div id="more-action-icon-'+id+'" data-conv-id="'+id+'" data-e2e="dm-new-conversation-item">'+
    '<div><div data-e2e="dm-new-conversation-avatar"></div><div>'+
    '<p data-e2e="dm-new-conversation-nickname"><span>'+name+'</span></p><p>'+preview+'</p>'+
    '</div></div><div><div role="button" tabindex="-1"></div></div></div></div>';
}

test('new inbox reads nicknames only and skips blank, conflicting, duplicate and group rows',async t=>{
  const preview='<a href="/@elsewhere">User</a><span data-e2e="account-status">Account not found</span>';
  const doc=page(t,conversation('0:1:1:99','User')+inbox(
    conversation('0:1:1:2','User',preview)+conversation('0:1:1:3','Taylor',preview)+
    conversation('0:1:1:4','Account not found')+conversation('0:1:1:5','@user123456')+
    conversation('0:1:1:6','',preview)+conversation('0:1:1:7','User','','0:1:1:8')+
    conversation('0:1:1:9','User').repeat(2)+conversation('0:2:1:10','User')+
    conversation('0:1:1:11','User').replace('data-conv-id','data-is-group="true" data-conv-id')));
  const items=[];
  const result=await scanDMs({doc,account,signal:new AbortController().signal,
    inspect:()=>assert.fail('followed a preview link'),onItems:rows=>items.push(...rows)});
  assert.match(result.reason,/Checked 4 of 10 loaded chats\. 6 skipped/);
  assert.deepEqual(items.map(x=>[x.id,x.kind]),[['id:0:1:1:2','deleted'],['id:0:1:1:4','blocked'],['id:0:1:1:5','banned']]);
  items[0].row.parentElement.dataset.conversationId='0:1:1:12';
  await assert.rejects(run(doc,items[0],{commit:()=>assert.fail()}),/unavailable or changed/);
});

test('scrolling inbox keeps unique matches, retries blank names and restores offscreen rows',async t=>{
  const doc=page(t,inbox(''));
  const list=doc.querySelector('[data-e2e="dm-new-conversation-list"]');
  list.style.overflowY='auto';
  let pos=0;
  Object.defineProperties(list,{
    clientHeight:{value:100},scrollHeight:{value:250},
    scrollTop:{get:()=>pos,set:v=>{
      pos=Math.min(v,150);
      const i=pos/75;
      list.innerHTML=conversation('0:1:1:'+(2+i),'User')+conversation('0:1:1:'+(3+i),i?'User':'');
    }}
  });
  list.scrollTop=75;
  const items=await scan(doc);
  assert.deepEqual(items.map(x=>x.id),['id:0:1:1:2','id:0:1:1:3','id:0:1:1:4','id:0:1:1:5']);
  assert.equal(pos,75);
  await assert.rejects(run(doc,items[3],{commit:()=>assert.fail()}),/No supported chat menu/);
  assert.equal(pos,150);
  const ctrl=new AbortController(),found=[];
  await assert.rejects(scanDMs({doc,account,signal:ctrl.signal,onItems:x=>found.push(...x),onProgress:()=>ctrl.abort()}),{name:'AbortError'});
  assert.equal(found.length,1);
  assert.equal(pos,150);
});

test('new inbox distinguishes an unreadable list, multiple lists and a successful zero-match scan',async t=>{
  const html=inbox(conversation('0:1:1:2','Taylor'));
  await assert.rejects(scan(page(t,inbox(''))),/Messages is open/);
  await assert.rejects(scan(page(t,inbox(conversation('0:1:1:2','')))),/No readable/);
  await assert.rejects(scan(page(t,html+html)),/Multiple chat lists/);
  assert.deepEqual(await scan(page(t,html)),[]);
});

test('DM filters combine as a union and frozen plans never include hidden selections',async t=>{
  const items=await scan(page(t,row('1')+row('2')+row('3','@user123456')+row('4','Account not found')));
  const selected=new Set(items.map(x=>x.id));
  const filtered=selectRows(items,'dms',{banned:false});
  const plan=planRows(filtered,selected,new Set(['id:2']),'deleteChat',account);
  assert.deepEqual(plan.map(x=>x.id),['id:1','id:4']);
  assert.ok(Object.isFrozen(plan[0]));
  assert.equal(selectRows(items,'dms',{deleted:false,blocked:false,banned:false}).length,0);
  assert.throws(()=>planRows(items,selected,new Set(),'deleteChat','different'),{code:'account'});
});

test('profile check requires a loaded matching profile and does not infer deletion from a blank page',async t=>{
  for (const [markup,state] of [['','unknown'],['<h1 data-e2e="user-title">User</h1>','deleted'],
    ['<h1 data-e2e="user-title">User</h1><span data-e2e="followers-count">0</span>','active'],
    ['<h1 data-e2e="user-title">@user1234567</h1>','banned'],
    ['<h1 data-e2e="user-title">User</h1><h2>Account not found</h2>','blocked'],
    ['<h1 data-e2e="user-title">User</h1><div aria-busy="true"></div>','unknown']]) {
    const doc=page(t,'<main>'+markup+'</main>','/@example');
    await new Promise(resolve=>doc.defaultView.addEventListener('load',resolve));
    assert.equal(dmProfile(doc,'example'),state);
    assert.equal(dmProfile(doc,'elsewhere'),'unknown');
  }
});

test('active, inconclusive and changed profiles are protected before action',async t=>{
  const doc=page(t,row('1','@user234567','<a href="/@user234567">Profile</a>'));
  assert.deepEqual(await scan(doc,async()=>'active'),[]);
  assert.deepEqual(await scan(doc,async()=>'unknown'),[]);
  const [item]=await scan(doc,async()=>'blocked');
  assert.equal(item.kind,'blocked');
  const result=await run(doc,item,{inspect:async()=>'active',commit:()=>assert.fail()});
  assert.equal(result.status,'skipped');
});

test('account changes, duplicate or recycled chat rows cannot trigger a click',async t=>{
  for (const change of [
    doc=>doc.querySelector('nav a').href='/@someone',
    doc=>doc.querySelector('strong').textContent='Emma',
    doc=>doc.body.insertAdjacentHTML('beforeend',row('1')),
    doc=>doc.querySelector('[data-conversation-id]').dataset.conversationId='2',
    doc=>doc.querySelector('[data-conversation-id]').dataset.chatType='group',
    doc=>doc.defaultView.history.pushState({},'','/@owner')
  ]) {
    const doc=page(t,row('1'));
    const [item]=await scan(doc);
    change(doc);
    let attempts=0;
    await assert.rejects(run(doc,item,{commit:()=>attempts++}));
    assert.equal(attempts,0);
  }
});

test('only the reviewed chat is removed, even with identical visible names',async t=>{
  const doc=page(t,row('a')+row('b')+'<button>Delete chat</button>');
  const [,item]=await scan(doc);
  const log=[];
  item.row.querySelector('button').onclick=()=>{
    log.push('open');
    const dialog=doc.createElement('div');
    dialog.setAttribute('role','dialog');
    dialog.innerHTML='<h2>Delete this conversation?</h2><button>Cancel</button><button>Delete</button>';
    dialog.lastChild.onclick=()=>{log.push('confirm');dialog.remove();item.row.remove();};
    doc.body.append(dialog);
  };
  const result=await run(doc,item,{commit:()=>log.push('intent')});
  assert.equal(result.status,'success');
  assert.deepEqual(log,['intent','open','confirm']);
  assert.equal(doc.querySelector('[data-conversation-id]').dataset.conversationId,'a');
});

test('unrelated actions, wrong confirmations and interrupted work never confirm',async t=>{
  for (const title of ['Delete message?','Delete chat? For everyone','Delete chat?','cancelled']) {
    const doc=page(t,row('1'));
    const [item]=await scan(doc);
    const ctrl=new AbortController();
    let clicks=0;
    item.row.querySelector('button').onclick=()=>{
      doc.body.insertAdjacentHTML('beforeend','<div role="dialog"><h2>'+title+'</h2><button>Delete</button><button>Cancel</button></div>');
      const dialog=doc.querySelector('[role=dialog]');
      if (title==='Delete chat?') dialog.dataset.conversationId='other';
      if (title==='cancelled') ctrl.abort();
      dialog.querySelector('button').onclick=()=>clicks++;
    };
    await assert.rejects(run(doc,item,{signal:ctrl.signal}));
    assert.equal(clicks,0);
  }
});

test('a disappearing chat alone cannot verify success and the queue never retries it',async t=>{
  const doc=page(t,row('1')+row('2'));
  const [item]=await scan(doc);
  let calls=0;
  item.row.querySelector('button').onclick=()=>{calls++;item.row.remove();};
  const batch=new Batch({items:[item],action:'deleteChat',journal:dmJournal(),dryRun:false,
    perform:options=>run(doc,item,options)});
  const [result]=await batch.run();
  assert.equal(result.status,'uncertain');
  assert.equal(result.retryable,false);
  assert.equal(calls,1);
});

test('DM dry runs skip account controls and never write conversation details to the video journal',async t=>{
  const items=await scan(page(t,row('safe','User','<span>Private message text</span>')));
  const batch=new Batch({items,action:'deleteChat',journal:dmJournal(),dryRun:true,perform:()=>assert.fail()});
  const [result]=await batch.run();
  assert.equal(result.status,'simulated');
  assert.doesNotMatch(JSON.stringify(result),/Private message text|User/);
  assert.throws(()=>new api.Journal(account).create('deleteChat',true,items),{code:'storage'});
});

test('preview links, nested names and destructive message buttons cannot act as chat controls',async t=>{
  const preview='<div data-e2e="chat-preview"><a href="/@user123456">Profile</a><span data-e2e="user-name">User</span><button>Delete chat</button></div>';
  const doc=page(t,row('1','River',preview)+row('2','User',preview));
  const items=await scan(doc);
  assert.equal(items.length,1);
  assert.equal(items[0].handle,'');
  const realButton=items[0].row.lastChild;
  realButton.textContent='Delete message';
  let attempts=0;
  await assert.rejects(run(doc,items[0],{commit:()=>attempts++}),{code:'layout'});
  assert.equal(attempts,0);
});

test('a conversation link binds the item and a profile-only row cannot be silently replaced',async t=>{
  const doc=page(t,row('','User','<a href="/messages?conversation_id=123%3A456">Open</a>')+
    row('','User','<a href="/@profile">Profile</a>'));
  const items=await scan(doc);
  assert.deepEqual(items.map(x=>x.id),['id:123:456','profile:profile']);
  items[1].row.replaceWith(items[1].row.cloneNode(true));
  await assert.rejects(run(doc,items[1],{commit:()=>assert.fail()}),{code:'layout'});
});

test('the final chat needs a fresh success signal and an empty list',async t=>{
  const doc=page(t,row('last'));
  const [item]=await scan(doc);
  item.row.querySelector('button').onclick=()=>{
    item.row.remove();
    doc.body.insertAdjacentHTML('beforeend','<p role="status">Chat deleted</p>');
  };
  assert.equal((await run(doc,item)).status,'success');
});

test('a portal menu must belong to the reviewed chat',async t=>{
  const doc=page(t,row('abc')+'<div id="target" role="menu" data-conversation-id="other" hidden><button>Delete chat</button></div>');
  const [item]=await scan(doc);
  const button=item.row.querySelector('button');
  button.textContent='More options';
  button.setAttribute('aria-controls','target');
  button.onclick=()=>{
    doc.getElementById('target').hidden=false;
    button.setAttribute('aria-expanded','true');
  };
  await assert.rejects(run(doc,item,{commit:()=>assert.fail()}),{code:'layout'});
});

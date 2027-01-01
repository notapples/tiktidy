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

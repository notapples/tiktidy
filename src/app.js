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

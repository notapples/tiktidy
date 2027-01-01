const STATUS = {failed:'Failed',uncertain:'Check manually',success:'Verified',skipped:'Skipped',simulated:'Simulated'};
const VIS = {public:'Everyone',friends:'Friends',followers:'Followers',private:'Only you'};
const warning = reason=>reason && div('notice',icon('info',16),txt(reason));
const spacer = ()=>div('spacer');
const mini = (s)=>txt(s,'muted small');
const exportsFor = target=>div('inline', ...['csv','json'].map(f=>btn('export',f.toUpperCase(),'export','outline',{ 'data-kind':target,'data-format':f })));
const panelTitle = (title, ...actions)=>div('heading',h('h2','',title),spacer(),...actions);
const subheading = (title,...actions)=>div('heading',tool('back','Go back','back'),h('h2','',title),spacer(),...actions);
const bottom = (...children)=>div('bottom',...children);
const helpLink = ()=>linkOut('https://www.tiktok.com/legal/page/us/terms-of-service/en','TikTok terms');
const infoLine = (title,value)=>div('pair',txt(title,'muted'),txt(value??'Unavailable'));
const nameOf = x=>x.caption || (x.caption==='' ? 'No caption' : 'Video '+x.id);
const eta = n=>formatTime(n*11000);
const dateName = section=>SECTIONS[section][3]+' date';
const labelOf = (n,what='video')=>countText(n)+' '+what+(n===1?'':'s');

function navigation(s) {
  const labels={...Object.fromEntries(Object.entries(SECTIONS).map(([key,v])=>[key,v[0]])),activity:'Activity'};
  return h('nav',{'aria-label':'Library'},...Object.entries(labels).map(([k,v])=>
    btn('tab',v,k,'tab'+(s.tab===k?' active':''),{'data-key':k,'aria-current':s.tab===k?'page':null})));
}

function emptyView(s) {
  const name=SECTIONS[s.tab][0];
  const descriptions={
    reposts:'Find videos you’ve reposted and choose which reposts to remove.',
    posts:'Review your published videos before changing visibility or deleting posts.',
    likes:'Find videos you’ve liked and choose which ones to unlike.',
    favorites:'Choose saved videos to remove from Favorites across your account.'
  };
  return [div('center grow',div('emptyMark',icon(s.tab,34)),
    h('h2','',s.scanned?'No videos found':name),
    h('p','muted',s.scanned?s.coverage:descriptions[s.tab]),
    s.account ? btn('scan',s.scanned?'Scan again':'Scan '+(s.tab==='posts'?'my posts':s.tab),'scan','primary big')
      :div('stack',txt('Sign in to TikTok and open your own profile.'),btn('detect','Check account','repeat','outline'))),
    div('footnote',icon('shield',19),div('',h('strong','','Only scan with permission. '),
      'TikTok’s US terms require written approval for automated extraction, including scans and exports. ',helpLink()))];
}

function tile(x) {
  return btn('preview',[
    x.thumbnail && h('img',{src:x.thumbnail,loading:'lazy',decoding:'async',referrerpolicy:'no-referrer',alt:''}),
    icon('play',15)],null,'cover',{'data-id':x.id,'aria-label':'Preview video '+x.id,title:'Preview video'});
}

function videoRow(s,x,mode,index) {
  const choose=mode==='select', excluded=choose && s.excluded.has(x.id);
  const locked=choose && (!eligible(x,s.action) || excluded);
  const selected=choose && !locked && s.selected.has(x.id);
  const section=mode==='saved' ? 'reposts' : s.review?.section || s.section;
  const date=dateOnly(x[SECTIONS[section][2]]);
  const state= x.visibility && VIS[x.visibility];
  const info=['@'+x.creator, x.pinned?'Pinned':'',state,date && date!=='Unavailable'?date:''].filter(Boolean);
  const views=x.viewsLabel || (Number.isFinite(x.views)?countText(x.views):null);
  const meta=mode==='saved' ? '@'+x.creator+' · '+(date==='Unavailable'?'Repost date unknown':'Reposted '+date)+' · Saved '+dateOnly(x.savedAt) :
    x.status ? x.reason : info.join('   ·   ');
  const tooltip=x.status?meta:info.slice(0,date && date!=='Unavailable'?-1:info.length).join(' · ')+' · '+dateName(section)+' — '+date;
  return h('div',{class:'row'+(selected?' chosen':'')+(locked?' locked':''),'data-index':index,role:'listitem','aria-posinset':index+1,'aria-setsize':s.listSize},
    choose && field('pick','',{type:'checkbox','data-id':x.id,checked:selected,disabled:locked,'aria-label':'Select video '+x.id}),
    tile(x),div('copy',h('strong',{title:nameOf(x)},nameOf(x)),h('span',{title:mode==='saved'?meta:tooltip},meta)),
    x.status ? txt(STATUS[x.status],'badge '+x.status)
      :locked ? mini(excluded?'Excluded':'Already private')
      :views && div('views',icon('views',15),views),
    h('a',{href:x.url,class:'tool',title:'Open original video','aria-label':'Open original video '+x.id,target:'_blank',rel:'noopener noreferrer'},icon('open',16)),
    choose && tool('exclude',excluded?'Include video':'Exclude video',excluded?'repeat':'exclude',{'data-id':x.id,'aria-pressed':String(excluded)}));
}

// Render only the viewport plus overscan. Keyboard users can step through virtual rows.
function itemList(s,rows,mode,dm=false) {
  if (dm && !rows.length) return div('center grow',h('h3','','No matching chats'),mini('Try a different filter.'));
  if (!rows.length) return div('center grow',h('h3','','No matching videos'),mini('Try a different search or filter.'));
  s.listSize=rows.length;
  s.listRows=rows;
  const step=70;
  const slot=div('slot');
  const canvas=div('canvas',slot);
  canvas.style.height=(rows.length*step)+'px';
  const list=h('div',{class:'list grow',role:'list',tabindex:0,'aria-label':labelOf(rows.length,dm?'chat':'video')},canvas);
  let first=-1,last=-1;
  function paint() {
    const a=Math.max(0,Math.floor(list.scrollTop/step)-4);
    const b=Math.min(rows.length,Math.ceil((list.scrollTop+list.clientHeight)/step)+5);
    if (a===first && b===last) return;
    first=a; last=b;
    slot.style.top=a*step+'px';
    slot.replaceChildren(...rows.slice(a,b).map((x,i)=>(dm?dmRow:videoRow)(s,x,mode,a+i)));
  }
  list.addEventListener('scroll',()=>{s.offset=list.scrollTop;paint();},{passive:true});
  list.addEventListener('keydown',e=>{
    const row=e.target.closest('[data-index]');
    if (!row || !['ArrowDown','ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    const next=Number(row.dataset.index)+(e.key==='ArrowDown'?1:-1);
    if (!rows[next]) return;
    list.scrollTop=Math.max(0,next*step-2*step);
    paint();
    const dest=slot.querySelector('[data-index="'+next+'"]');
    (dest.querySelector('input:enabled') || dest.querySelector('button') || dest).focus();
  });
  s.after=()=>{ list.scrollTop=s.offset || 0;paint(); };
  return list;
}

function dmRow(s,x,mode,index) {
  const choose=mode==='select';
  const selected=choose && s.selected.has(x.id);
  const title=x.name+(x.handle && cleanText(x.name).replace(/^@/,'')!==x.handle?' · @'+x.handle:'');
  const ref=x.id.startsWith('id:')?'Chat '+x.id.slice(3):'@'+x.handle;
  const detail=x.reason || x.evidence+' · '+ref;
  return h('div',{class:'row'+(selected?' chosen':''),'data-index':index,tabindex:-1,role:'listitem','aria-posinset':index+1,'aria-setsize':s.listSize},
    choose && field('pick','',{type:'checkbox','data-id':x.id,checked:selected,'aria-label':'Select chat '+title+' '+x.id}),
    div('copy',h('strong',{title},title),h('span',{title:detail},detail)),
    txt(STATUS[x.status] || DM_KINDS[x.kind],'badge '+(x.status || '')),
    mode!=='results' && tool('locate','Show in inbox','scan',{'data-id':x.id}));
}

function dmView(s) {
  const here=/^\/messages\/?$/.test(location.pathname);
  const checking=switcher('checkProfiles',s.checkProfiles,'Check linked profiles on scan');
  if (!s.items.length || !here) return [
    div('center grow',div('emptyMark',icon('dms',34)),h('h2','',here && s.scanned?'No matching chats':'Clean up DMs'),
      h('p','muted',here && s.scanned?s.coverage:'Find chats labeled User, Account not found or @user followed by numbers. Review each match before deleting.'),
      !here ? linkOut(ORIGIN+'/messages','Open TikTok Messages') :
      !s.account ? div('stack','Sign in and make sure your Profile link is visible.',btn('detect','Check account','repeat','outline')) :
      div('stack dmStart',checking,mini('Optional visits to linked profiles can appear in profile view history.'),
        btn('scan',s.scanned?'Scan again':'Scan loaded chats','scan','primary big'))),
    div('footnote',icon('shield',19),div('','Scan only with permission. TikTidy does not open conversations or save chat data. ',helpLink()))];
  const n=s.plan.length;
  const pending=s.checkedProfiles!==s.checkProfiles;
  const hints={deleted:'User',blocked:'Account not found',banned:'@user + 5 or more digits'};
  return [
    panelTitle('DM cleanup',checking,btn('scan','Rescan','repeat','outline')),
    div('dmTypes',...Object.entries(DM_KINDS).map(([kind,label])=>
      h('label','dmType',field('dmKind',kind,{type:'checkbox',checked:s.filters[kind]!==false}),
        div('stack',h('strong','',label),mini(hints[kind])),spacer(),txt(countText(s.items.filter(x=>x.kind===kind).length),'count')))),
    div('dmInfo',mini(pending?'Rescan to apply your profile check setting. Linked profile visits may be visible to others.':s.coverage),
      mini('Possible matches only. Active accounts can use these names. Use the scan icon to locate a chat.')),
    div('bulk',btn('all','Select filtered ('+countText(s.filtered.length)+')',null,'text'),
      btn('none','Deselect all',null,'text'),spacer(),mini('Results stay in this tab')),
    itemList(s,s.filtered,'select',true),
    bottom(h('strong','',countText(n)+' selected'),spacer(),txt('Delete chats','actionLabel'),
      switcher('dry',s.dry,'Dry run'),btn('review',['Review',icon('arrow',16)],null,'primary',{disabled:!n || pending}))];
}

function libraryView(s) {
  if (s.tab==='dms') return dmView(s);
  if (!s.items.length) return emptyView(s);
  const n=s.plan.length, m=s.filtered.length;
  const fcount=Object.keys(s.filters).filter(k=>k!=='query' && !!s.filters[k]).length;
  const scoped=!!(fcount || s.filters.query);
  const dateKnown=s.items.some(x=>x[SECTIONS[s.tab][2]]);
  const sort={scan:'Scan order',creator:'Creator A–Z',views:'Most views',likes:'Most likes'};
  if (dateKnown) Object.assign(sort,{recent:'Newest first',oldest:'Oldest first'});
  return [
    div('heading',h('h2','',SECTIONS[s.tab][0]),txt(countText(s.items.length),'count'),spacer(),
      btn('exportPage','Export','export','quiet'),btn('scan','Rescan','repeat','outline')),
    s.coverage && warning(s.coverage),
    div('searchline',h('label','search',icon('search',17),field('query',s.filters.query,{placeholder:'Search captions, creators or IDs',type:'search','aria-label':'Search videos'})),
      optionList('sort',sort,s.sort,{'aria-label':'Sort videos'}),btn('filters','Filters'+(fcount?' · '+fcount:''),'filters',fcount?'tinted':'outline')),
    div('bulk',btn('all',scoped?'Select filtered ('+countText(m)+')':'Select all',null,'text'),
      btn('invert','Invert',null,'text'),btn('none','Deselect all',null,'text'),scoped && btn('reset','Clear filters',null,'text'),
      spacer(),s.excluded.size>0 && btn('includeAll',s.excluded.size+' excluded · Reset',null,'text'),
      !s.excluded.size && mini(countText(m)+' shown')),
    s.filterError ? div('center grow',warning(s.filterError)) : itemList(s,s.filtered,'select'),
    s.tab==='reposts' && div('saveRow',
      h('label','inline','Save before removal',optionList('saveTo',REPOST_OPTIONS,s.action)),
      btn('saved','Saved reposts','favorites','quiet')),
    bottom(div('stack selection',h('strong','',countText(n)+' selected'),mini(n?'About '+eta(n)+' live':'Choose videos')),
      spacer(),s.tab==='posts'?optionList('action',{private:'Make private',delete:'Delete posts'},s.action,{'aria-label':'Post action'}):txt(ACTIONS[SECTIONS[s.tab][1]],'actionLabel'),
      switcher('dry',s.dry,'Dry run'),btn('review',['Review',icon('arrow',16)],null,'primary',{disabled:!n}))
  ];
}

function filtersView(s) {
  const f=s.filters;
  const labeled=(label,el)=>h('label','stack',label,el);
  const input=(name,label,type='text',extra={})=>labeled(label,field(name,f[name],{type,...extra}));
  const menu=(name,label,choices)=>labeled(label,optionList(name,choices,f[name]||''));
  const key=SECTIONS[s.tab][2], available=s.items.filter(x=>x[key]).length;
  const col=[...new Set(s.items.map(x=>x.collection).filter(Boolean))].sort();
  const groups=div('form scroller grow',
    h('h3','',dateName(s.tab)),mini((available?countText(available)+' of '+countText(s.items.length)+' available. ':'Unavailable on these videos. ')+
      (key==='publishedAt'?'Use local calendar dates.':'Publication dates are never substituted.')),
    div('fields',
      input('from','From, inclusive','date',{disabled:!available}),
      input('to','Through, inclusive','date',{disabled:!available}),
      input('after','Newer than','date',{disabled:!available}),
      input('before','Older than','date',{disabled:!available}),
      menu('age','Older than',{'':'Any age',30:'30 days',60:'60 days',90:'90 days',180:'180 days',365:'365 days'}),
      input('keep','Keep newest','number',{min:0,placeholder:'Number of videos',disabled:available!==s.items.length})),
    h('h3','','Content'),
    div('fields',input('creator','Creator','text',{placeholder:'@username'}),input('caption','Caption contains','text',{placeholder:'All words'}),
      input('tags','Hashtags','text',{placeholder:'#travel #city'}),
      menu('pinned','Pinned',{'':'Any',yes:'Pinned',no:'Not pinned'}),
      menu('visibility','Visibility',{'':'Any',...VIS}),
      col.length>0 && menu('collection','Collection',Object.fromEntries([['','Any'],...col.map(v=>[v,v])]))),
    h('label','inline',field('empty','',{type:'checkbox',checked:!!f.empty}),'Only videos with an explicitly empty caption'),
    h('h3','','Performance'),
    mini('Engagement adds likes, comments and shares. Unknown or rounded values cannot pass a numeric filter.'),
    ...Object.entries(COUNTERS).map(([k,label])=>div('bounds',txt(label),
      ...['Min','Max'].map(bound=>field(k+bound,f[k+bound],{type:'number',min:0,placeholder:bound,'aria-label':label+' '+bound})))),
    mini('All conditions must match. Keep newest protects ties and requires dates for every discovered video.'));
  groups.querySelector('[name=age]').disabled=!available;
  return [subheading('Filters'),groups,bottom(btn('reset','Reset filters',null,'quiet'),spacer(),btn('apply','Apply filters','check','primary'))];
}

function reviewView(s) {
  const {rows,action,dryRun,recovery}=s.review;
  const dm=action==='deleteChat';
  const deletion=(dm || action==='delete') && !dryRun;
  const n=labelOf(rows.length,dm?'chat':action==='delete'?'post':'video');
  return [subheading(dryRun?'Review dry run':'Review changes',!dm && exportsFor('review')),
    div('review',h('h3','',(deletion?'Delete '+n:ACTIONS[action]+' · '+n)+' · @'+s.account),
      dm ? mini('Check each chat carefully. A name or missing profile cannot prove a deletion, block or ban.') : mini('About '+eta(rows.length)+' live. Exports contain metadata only, never video files.'),
      action==='archive' && mini('Keep links in TikTidy’s private Reposts list on this browser before removal.'),
      action==='favorite' && mini('Keep local links and verify TikTok Favorites before removal. No TikTok folder is selected.'),
      action==='collect' && mini('Create a private Reposts collection on TikTok first. TikTidy keeps local links and adds Favorites. If private membership can’t be verified, the favorite may remain and the repost stays.'),
      recovery && warning('Interrupted batch. Only the remaining items are listed. Any uncertain item is excluded.'),
      warning(dryRun?'Simulation only. This lists the exact targets. No account changes or live eligibility checks.':
        dm?'This removes the selected chats from your inbox. TikTidy cannot restore them. Results stay in this tab only.':
        deletion?'You are deleting '+n+'. Recovery may be limited or unavailable. Save any videos you want to keep first.':
        {private:'Sets the audience to Only you. People who could previously view these posts will lose access.',
         unrepost:'Removes your reposts. Original videos stay with their creators.',
         unlike:'Removes your likes from these videos.',
         unfavorite:'Removes the selected videos from Favorites, which can affect collections.'}[sectionOf(action)==='reposts'?'unrepost':action])),
    itemList(s,rows,'review',dm),
    bottom(deletion?h('label','inline','Type DELETE',field('confirm','',{autocomplete:'off',maxlength:6,'aria-label':'Type DELETE'})):mini('Keep this tab open and active.'),
      spacer(),btn('start',dryRun?'Run simulation':deletion?'Delete '+n:'Confirm '+n,null,deletion?'danger':'primary',{disabled:deletion}))];
}

function previewView(s) {
  const x=s.preview;
  const section=x.savedAt ? 'reposts' : s.review?.section || (x.action ? sectionOf(x.action) : s.section);
  return [subheading('Preview',linkOut(x.url,'Open original')),div('scroller grow preview',
    h('iframe',{src:ORIGIN+'/player/v1/'+x.id+'?autoplay=0&rel=0',title:'TikTok preview',referrerpolicy:'no-referrer',allowfullscreen:true}),
    div('stack',h('h3','','@'+x.creator),h('p','',nameOf(x)),
      infoLine('Video ID',x.id),infoLine('Published',dateOnly(x.publishedAt)),
      section!=='posts' && infoLine(dateName(section),dateOnly(x[SECTIONS[section][2]])),
      infoLine('Visibility',VIS[x.visibility]),infoLine('Pinned',x.pinned==null?null:x.pinned?'Yes':'No'),
      x.savedAt && infoLine('Saved locally',dateOnly(x.savedAt)),
      x.collection && infoLine('Collection',x.collection),
      x.status && infoLine(STATUS[x.status],x.reason),
      ...Object.entries(COUNTERS).map(([k,v])=>infoLine(v,k==='views' && x.viewsLabel || metric(x,k))),
      warning('If playback is unavailable here, open the original on TikTok.')))];
}

function progressView(s) {
  const b=s.batch, paused=b.state==='paused';
  return [panelTitle(b.dryRun?'Dry run':ACTIONS[b.action],mini('Keep this tab open and active')),
    div('grow center progress',div({class:'progressHead',role:'status','aria-live':'polite'},txt(paused?'Paused':b.dryRun?'Simulating':'Working'),spacer(),h('strong',{id:'ratio'})),
      h('progress',{max:b.items.length,value:b.results.length,'aria-label':'Batch progress'}),
      div({class:'metrics',id:'counts'}),div({id:'clock',class:'muted'}),
      div({id:'current',class:'muted'}),warning(b.reason)),
    bottom(btn('panic','Emergency stop','stop','danger',{title:'Alt + Shift + X'}),spacer(),btn('stop','Stop',null,'outline'),
      btn(paused?'resume':'pause',paused?'Resume':'Pause',paused?'play':'pause','primary'))];
}

function settingsView(s) {
  const p=s.prefs;
  return [subheading('Settings',mini('v'+VERSION)),div('scroller grow settings',
    h('h3','','Appearance'),
    h('label','pair','Panel theme',optionList('theme',{dark:'Dark',light:'Light',site:'Match TikTok'},p.theme)),
    div('pair','Panel position',btn('recenter','Center panel',null,'outline')),
    h('h3','','Operations'),
    switcher('notify',p.notify,'Notify me when a batch ends'),
    switcher('companion',p.companion,'Use a separate TikTok window'),
    mini('Try a separate window if embedded pages cannot load. Keep it open and leave its controls alone. Live actions always require review.'),
    h('h3','','Privacy'),
    h('p','muted','DM results stay in this tab. Your script manager stores preferences, unfinished video work and the last ten video batches per account.'),
    div('inline',btn('clear','Clear local data',null,'outline',{disabled:!s.account}),helpLink()),
    mini('Use only where authorized. Alt + Shift + X stops work immediately.'))];
}

function activityView(s) {
  if (!s.account) return [div('center grow','Open your signed-in profile to see Activity.')];
  const history=s.journal.history;
  const shown=history.filter(x=>!s.historyFilter || (s.historyFilter==='dry' ? x.dryRun : !x.dryRun && x.action===s.historyFilter));
  const pending=s.journal.active;
  return [panelTitle('Activity',optionList('historyFilter',{'':'All batches',dry:'Dry runs',...Object.fromEntries(Object.entries(ACTIONS).filter(([k])=>k!=='deleteChat'))},s.historyFilter,{'aria-label':'Filter activity'}),
    btn('saved','Saved reposts','favorites','quiet'),
    btn('clearHistory','Clear history',null,'quiet',{disabled:!history.length})),
    pending && div('notice',txt('Unfinished batch · '+ACTIONS[pending.action]),spacer(),btn('recover','Review',null,'outline'),btn('discard','Discard',null,'quiet')),
    shown.length ? div('scroller grow',...shown.map(x=>btn('details',[
      div('stack',h('strong','',(x.dryRun?'Dry run · ':'')+ACTIONS[x.action]),mini(new Date(x.ended).toLocaleString()+' · '+x.state)),
      spacer(),mini(x.done+' done · '+x.failed+' failed · '+x.skipped+' skipped'),icon('arrow',16)],null,'history',{'data-id':x.id}))) :
    div('center grow',icon('activity',38),h('h3','','No matching activity'),mini('Batch results appear here after you finish or stop.'))];
}

function resultView(s) {
  const {rows,head}=s.summary;
  const dm=head.action==='deleteChat';
  const stats=progressOf(rows);
  const listed=rows.filter(x=>!s.status || x.status===s.status);
  const retry=rows.some(x=>x.retryable && x.status==='failed');
  return [subheading(head.state==='stopped'?'Batch stopped':head.dryRun?'Dry run complete':'Batch results',!dm && exportsFor('results')),
    div('review',h('h3','',ACTIONS[head.action]+' · '+formatTime(head.elapsed)),
      mini(stats.done+(head.dryRun?' simulated':' verified')+'   ·   '+stats.failed+' failed   ·   '+stats.skipped+' skipped   ·   '+(head.total-rows.length)+' remaining'),
      stats.uncertain>0 && warning(stats.uncertain+' unverified. Check these items manually. They won’t be retried.')),
    itemList(s,listed,'results',dm),
    bottom(optionList('status',{'':'All results',...STATUS},s.status,{'aria-label':'Filter results'}),spacer(),
      retry && btn('retry','Review retryable items','repeat','outline'),btn('back','Done','check','primary'))];
}

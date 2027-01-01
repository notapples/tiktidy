// Keep captions and signed image URLs in memory only. Store reviewed IDs in chunks,
// with a separate small cursor and write-ahead marker for each possible change.
const BLOCK = 128;
const storage = {
  get: key => GM_getValue(key,null),
  put: (key,val) => GM_setValue(key,val),
  remove: key => GM_deleteValue(key),
  keys: () => GM_listValues()
};
function historyRow(item, action, dryRun, result) {
  if (action==='deleteChat') return {id:item.id,action,dryRun,...result,retryable:false,timestamp:isoNow()};
  return {id:item.id,creator:item.creator,url:canonical(item),repostedAt:item.repostedAt ?? null,action,dryRun,...result,timestamp:isoNow()};
}
function progressOf(rows) {
  const counts={done:0,failed:0,skipped:0,uncertain:0};
  for (const row of rows) {
    if (row.status==='failed' || row.status==='uncertain') counts.failed++;
    else if (row.status==='skipped') counts.skipped++;
    else counts.done++;
    if (row.status==='uncertain') counts.uncertain++;
  }
  return counts;
}
class Journal {
  constructor(account, db=storage) {
    if (!/^[a-z0-9_.]{1,24}$/.test(account || '')) throw new SweepError('account','Sign in and open your own TikTok profile.');
    this.prefix='ts:a:'+account+':';
    this.account=account;
    this.db=db;
  }
  read(k) { return this.db.get(this.prefix+k); }
  put(k,v) {
    try {
      this.db.put(this.prefix+k,v);
      if (JSON.stringify(this.read(k)) !== JSON.stringify(v)) throw new Error('Write mismatch');
    }
    catch { throw new SweepError('storage','Could not save progress. Check Tampermonkey storage before continuing.'); }
  }
  // One key per video, independent of the rolling ten-batch history.
  saveRepost(item) {
    assertTarget(item,'unrepost',this.account);
    const key='repost-'+item.id;
    const prior=this.read(key);
    this.put(key,{id:item.id,creator:item.creator,repostedAt:item.repostedAt ?? prior?.repostedAt ?? null,
      savedAt:isoNow()});
  }
  savedReposts() {
    const rows=[];
    for (const key of this.db.keys()) {
      if (!key.startsWith(this.prefix+'repost-')) continue;
      const x=this.db.get(key);
      if (!x || key!==this.prefix+'repost-'+x.id) throw new SweepError('storage','Invalid saved repost.');
      const row={...x,url:canonical(x),collection:'Reposts'};
      assertTarget(row,'unrepost',this.account);
      rows.push(row);
    }
    return rows.sort((a,b)=>timeOf(b.savedAt)-timeOf(a.savedAt));
  }
  get active() { return this.read('active'); }
  create(action, dryRun, items) {
    if (action==='deleteChat') throw new SweepError('storage','Chat plans must stay in memory.');
    if (this.active) throw new SweepError('lock','Review the interrupted batch in Activity before starting another.');
    const id=crypto.randomUUID();
    const seen=new Set();
    for (const x of items) {
      assertTarget(x,action,this.account);
      if (seen.has(x.id)) throw new SweepError('layout','Duplicate video in the reviewed batch.');
      seen.add(x.id);
    }
    if (!items.length) throw new SweepError('layout','Select at least one eligible video.');
    for (let i=0;i<items.length;i+=BLOCK)
      this.put(id+':plan:'+i/BLOCK,items.slice(i,i+BLOCK).map(x=>[x.id,x.creator,x.repostedAt ?? null]));
    const head={id,action,dryRun,total:items.length,cursor:0,pending:false,elapsed:0,started:isoNow()};
    this.save(head);
    return head;
  }
  save(head) {
    this.put('active',head);
    const copy=this.active;
    if (!copy || copy.id!==head.id || copy.cursor!==head.cursor || copy.pending!==head.pending)
      throw new SweepError('storage','Progress could not be verified. Open Activity to check this batch.');
  }
  append(head,row) { this.appendBlock(head,[row]); }
  appendBlock(head,rows) {
    const key=head.id+':results:'+Math.floor(head.cursor/BLOCK);
    const page=(this.read(key)||[]).slice(0,head.cursor%BLOCK);
    if (page.length!==head.cursor%BLOCK) throw new SweepError('storage','Previous results are missing. Check the batch manually.');
    if (!rows.length || page.length+rows.length>BLOCK || (rows.length>1 && !head.dryRun)) throw new SweepError('storage','Invalid results block.');
    page.push(...rows);
    this.put(key,page);
    head.cursor+=rows.length;
    head.pending=false;
    this.save(head);
  }
  readPages(head,kind,length) {
    const rows=[];
    for (let i=0;i<length;i+=BLOCK) {
      const block=this.read(head.id+':'+kind+':'+i/BLOCK);
      if (!Array.isArray(block) || block.length<Math.min(BLOCK,length-i))
        throw new SweepError('storage','Stored batch data is incomplete. Check your account before starting again.');
      rows.push(...block.slice(0,length-i));
    }
    return rows;
  }
  results(head) { return this.readPages(head,'results',head.cursor); }
  recovery() {
    const head=this.active;
    if (!head) return null;
    if (!Number.isSafeInteger(head.total) || head.total<1 || !Number.isSafeInteger(head.cursor) ||
        head.cursor<0 || head.cursor>head.total || typeof head.pending!=='boolean' || typeof head.dryRun!=='boolean' ||
        (head.pending && (head.dryRun || head.cursor===head.total)))
      throw new SweepError('storage','The stored progress is inconsistent. Check your account manually.');
    const seen=new Set();
    const items=this.readPages(head,'plan',head.total).map(([id,creator,repostedAt=null])=>{
      if (seen.has(id)) throw new SweepError('storage','Duplicate target in recovery data. Check your account manually.');
      seen.add(id);
      const x={id,creator,repostedAt,url:canonical({id,creator})};
      assertTarget(x,head.action,this.account);
      return x;
    });
    const results=this.results(head);
    if (results.some((row,i)=>row.url!==items[i].url || row.id!==items[i].id || row.action!==head.action || row.dryRun!==head.dryRun))
      throw new SweepError('storage','The stored results do not match this batch. Check your account manually.');
    if (head.pending && items[head.cursor]) results.push(historyRow(items[head.cursor],head.action,false,
      {status:'uncertain',reason:'Interrupted after recording a possible change. Check manually.'}));
    return {head,items,results,remaining:items.slice(results.length)};
  }
  get history() { return this.read('history') || []; }
  finish(head,results,state) {
    const record={...head,ended:isoNow(),state,...progressOf(results)};
    const next=[record,...this.history.filter(x=>x.id!==head.id)];
    this.put('history',next.slice(0,10));
    this.db.remove(this.prefix+'active');
    this.collect();
  }
  collect() {
    const keep=new Set(this.history.map(h=>h.id));
    const active=this.active?.id;
    for (const key of this.db.keys()) {
      if (!key.startsWith(this.prefix)) continue;
      const [id,kind]=key.slice(this.prefix.length).split(':');
      if (kind && id!==active && (kind==='plan' || !keep.has(id))) this.db.remove(key);
    }
  }
  clearHistory() {
    this.db.remove(this.prefix+'history');
    this.collect();
  }
  clear() {
    for (const key of this.db.keys()) if (key.startsWith(this.prefix) || key===PREF_KEY) this.db.remove(key);
  }
}

class Batch {
  constructor({journal,items,action,dryRun,perform,report=()=>{},pace=3000,recovery=null}) {
    this.journal=journal;
    this.items=items;
    this.action=action;
    this.dryRun=dryRun;
    this.perform=perform;
    this.report=report;
    this.pace=pace;
    this.recovery=recovery;
    this.state='ready';
    this.reason='';
    this.results=[];
    this.saved=0;
    this.failures=0;
  }
  get elapsed() { return this.saved+(this.started==null?0:Date.now()-this.started); }
  get remaining() { return this.items.length-this.results.length; }
  interrupt(state,reason) {
    if (!['running','paused'].includes(this.state)) return;
    this.saved=this.elapsed;
    this.started=null;
    this.state=state;
    this.reason=reason;
    this.ctrl?.abort();
    this.wake?.();
    this.report(this);
  }
  pause(reason='Paused. Check TikTok before resuming.') {
    if (this.state==='running') this.interrupt('paused',reason);
  }
  stop(emergency=false,reason='') {
    this.interrupt('stopped',reason || (emergency ? 'Emergency stop. Check any unverified item manually.' : 'Stopped. Remaining items were cancelled.'));
  }
  resume() {
    if (this.state!=='paused') return;
    this.state='running';
    this.started=Date.now();
    this.reason='';
    this.wake?.();
    this.report(this);
  }
  check(signal) {
    signal.throwIfAborted();
    if (this.state!=='running') throw new SweepError('cancelled','Batch interrupted.');
  }
  record(item,result) {
    const row=historyRow(item,this.action,this.dryRun,result);
    this.head.elapsed=this.elapsed;
    this.journal.append(this.head,row);
    this.results.push(row);
    if (result.status==='failed' || result.status==='uncertain') this.failures++;
    else this.failures=0;
    this.report(this);
  }
  async step(item) {
    this.ctrl=new AbortController();
    const signal=this.ctrl.signal;
    const commit=()=>{
      this.check(signal);
      if (this.head.pending || this.dryRun) throw new SweepError('ambiguous','Duplicate or simulated change blocked.');
      this.head.pending=true;
      this.head.elapsed=this.elapsed;
      this.journal.save(this.head);
      this.check(signal);
    };
    let outcome;
    try {
      if (this.dryRun) {
        // Simulations have no remote effects. Persist a bounded group together.
        await delay(this.results.length<128?60:10,signal);
        this.check(signal);
        const start=this.results.length;
        const size=Math.min(start<128?16:BLOCK,BLOCK-start%BLOCK);
        const block=this.items.slice(start,start+size).map(x=>historyRow(x,this.action,true,
          {status:'simulated',reason:'Planned only. No account controls used.'}));
        this.head.elapsed=this.elapsed;
        this.journal.appendBlock(this.head,block);
        this.results.push(...block);
        this.report(this);
        return;
      } else {
        if (this.results.length) await delay(this.pace,signal);
        this.check(signal);
        if (sectionOf(this.action)==='reposts' && this.action!=='unrepost') this.journal.saveRepost(item);
        for (let attempt=0;attempt<2;attempt++) {
          this.check(signal);
          try {
            outcome=await this.perform({item,signal,action:this.action,commit});
            break;
          } catch(error) {
            if (error.code!=='transient' || attempt || this.head.pending || signal.aborted) throw error;
            await delay(1800,signal);
          }
        }
        this.check(signal);
        if (!outcome || (outcome.status==='success')!==this.head.pending || !['success','skipped'].includes(outcome.status))
          throw new SweepError('ambiguous','The operation returned an inconsistent result.');
      }
    } catch (error) {
      if (error.code==='storage') throw error;
      const interrupted=signal.aborted;
      const uncertain=this.head.pending || error.code==='ambiguous';
      const reason=interrupted ? 'Interrupted after a possible change. Check manually.' : userMessage(error);
      const blocking=['rate','challenge','dialog','account','permission'].includes(error.code);
      if (uncertain || (!interrupted && !blocking)) {
        this.record(item,{status:uncertain?'uncertain':'failed',reason,retryable:!uncertain && ['transient','layout'].includes(error.code)});
      }
      if (!interrupted) {
        if (error.code==='account' || !(error instanceof SweepError) || this.failures>=3)
          this.stop(false,this.failures>=3 ? 'Stopped after three consecutive failures. Check Activity.' : reason);
        else if (blocking || uncertain) this.pause(reason);
      }
      return;
    }
    this.record(item,outcome);
  }
  async run() {
    try { return await this.execute(); }
    catch (error) {
      this.stop(true,userMessage(error));
      if (this.state==='ready') this.state='stopped';
      throw error;
    }
  }
  async execute() {
    if (this.state!=='ready') throw new SweepError('lock','Batch already started.');
    if (this.recovery) {
      const snap=this.journal.recovery();
      const prev=this.recovery.head;
      if (!snap || snap.head.id!==prev.id || snap.head.cursor!==prev.cursor || snap.head.pending!==prev.pending ||
          snap.head.action!==this.action || snap.head.dryRun!==this.dryRun ||
          snap.items.length!==this.items.length || snap.items.some((x,i)=>x.url!==this.items[i].url))
        throw new SweepError('lock','The saved batch changed. Reopen Activity.');
      this.head=snap.head;
      this.results=snap.results;
      this.saved=this.head.elapsed;
      if (this.head.pending) this.journal.append(this.head,this.results.at(-1));
    } else this.head=this.journal.create(this.action,this.dryRun,this.items);
    this.started=Date.now();
    this.state='running';
    this.report(this);
    while (this.state!=='stopped' && this.remaining) {
      if (this.state==='paused') {
        await new Promise(resolve=>{ this.wake=resolve; });
        this.wake=null;
        continue;
      }
      await this.step(this.items[this.results.length]);
    }
    this.saved=this.elapsed;
    this.started=null;
    if (this.state!=='stopped') this.state='finished';
    this.head.elapsed=this.saved;
    this.journal.finish(this.head,this.results,this.state);
    this.report(this);
    return this.results;
  }
}

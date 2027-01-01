const PREF_KEY = 'ts:settings';
const preferences = () => ({theme:'dark', notify:false, companion:false, position:null, ...GM_getValue(PREF_KEY,{})});

async function withLease(fn, locks = navigator.locks) {
  if (!locks?.request) throw new SweepError('lock','This browser cannot lock TikTok tabs. Use a browser with Web Locks.');
  return locks.request('TikTidy:exclusive', {ifAvailable:true}, lock => {
    if (!lock) throw new SweepError('lock','Another TikTok tab is busy. Finish or stop that operation first.');
    return fn();
  });
}

function checkPage(doc, account, allowViewer = false) {
  if (!doc?.defaultView || doc.location?.origin !== ORIGIN) throw new SweepError('layout','The TikTok page closed or changed origin.');
  const present = selector => [...doc.querySelectorAll(selector)].some(scanVisible);
  if (present('#captcha-verify-container,[id*="captcha_container"],[data-e2e*="captcha"],iframe[src*="captcha"],iframe[title*="verification" i]'))
    throw new SweepError('challenge','Verification requested. Resolve it on TikTok before continuing.');
  if (/^\/(?:login|signup)(?:\/|$)/.test(doc.location.pathname) || present('#login-modal-title,#header-login-button,[data-e2e="top-login-button"]'))
    throw new SweepError('account','Sign in to TikTok again and reopen your profile.');
  for (const el of doc.querySelectorAll('[role="alert"],[role="status"],[data-e2e="toast"],[data-e2e="toast-message"],main h1,main h2,[role="dialog"] h2')) {
    if (!scanVisible(el)) continue;
    const msg = el.textContent.trim();
    if (/too (?:many|fast)|slow down|rate limit|try again later/i.test(msg)) throw new SweepError('rate','TikTok asked you to wait. Stop and try again later.');
    if (/captcha|verify (?:your|you are)|security check/i.test(msg)) throw new SweepError('challenge','Complete verification on TikTok before continuing.');
    if (/access denied|not permitted|permission denied/i.test(msg)) throw new SweepError('permission','TikTok denied access. Check your account permissions.');
    if (/network error|something went wrong|connection lost/i.test(msg)) throw new SweepError('transient','TikTok reported a connection problem.');
  }
  if (!allowViewer && present('dialog[open],[role="dialog"],[role="alertdialog"],[aria-modal="true"]'))
    throw new SweepError('dialog','Dismiss the unexpected TikTok dialog and check your profile.');
  if (account && readAccount(doc) !== account) throw new SweepError('account','The signed-in account changed or could not be verified.');
}

class Site {
  constructor(account, companion = false) {
    this.account = account;
    this.start = location.href;
    if (companion) {
      this.popup = window.open('about:blank','_blank','popup,width=1100,height=780');
      if (!this.popup) throw new SweepError('layout','The companion window could not open. Check the browser’s popup controls.');
    }
  }

  closePage() {
    this.muteObserver?.disconnect();
    this.frame?.remove();
    this.frame = null;
    this.doc = null;
  }
  dispose() {
    this.closePage();
    if (this.popup && !this.popup.closed) this.popup.close();
  }
  main(signal, movingProfile = false) {
    signal.throwIfAborted();
    if (!movingProfile && location.href !== this.start) throw new SweepError('layout','The main TikTok page changed. Reopen your profile.');
    checkPage(document, this.account);
    if (navigator.onLine === false) throw new SweepError('transient','Connection lost. Check your network.');
  }

  guard(signal, viewer = false) {
    this.main(signal);
    if (!this.doc || this.childDocument() !== this.doc) throw new SweepError('layout','The working page changed unexpectedly.');
    checkPage(this.doc, this.account, viewer);
  }

  childDocument() {
    try {
      return this.popup ? !this.popup.closed && this.popup.document : this.frame?.contentDocument;
    } catch { return null; }
  }

  async open(url, signal) {
    this.main(signal);
    this.closePage();
    const previous = this.childDocument();
    if (this.popup) {
      if (!previous) throw new SweepError('layout','The companion window closed or left TikTok.');
      this.popup.location.replace(url);
    } else {
      const frame = this.frame = document.createElement('iframe');
      frame.title='TikTidy working page';
      frame.tabIndex=-1;
      frame.setAttribute('aria-hidden','true');
      frame.setAttribute('allow',"autoplay 'none'; camera 'none'; microphone 'none'");
      frame.style.cssText='position:fixed!important;left:-1600px!important;top:0!important;width:1280px!important;height:850px!important;pointer-events:none!important;border:0!important';
      frame.src=url;
      document.body.append(frame);
    }
    const target = new URL(url);
    let observed = false;
    for (let i=0; i<90; i++) {
      await delay(200, signal);
      this.main(signal);
      const doc = this.childDocument();
      if (!doc && i>=8) throw new SweepError('layout','Cannot read the TikTok page. Check login or try a companion window in Settings.');
      if (!doc || doc===previous || doc.URL==='about:blank' || !doc.body) continue;
      checkPage(doc,null,true);
      if (doc.location.pathname.replace(/\/$/,'').toLowerCase()!==target.pathname.toLowerCase())
        throw new SweepError('layout','TikTok redirected the working page. Check the video and your login.');
      if (doc !== this.doc) {
        this.doc = doc;
        this.silence(doc);
      }
      if (doc.readyState==='loading') continue;
      observed = true;
      const current = readAccount(doc);
      if (current && current!==this.account) throw new SweepError('account','The working page belongs to another account.');
      if (current) {
        await delay(350, signal);
        this.guard(signal,true);
        return doc;
      }
    }
    throw observed ? new SweepError('account','The working page did not identify the signed-in account. Open your own profile.')
      : new SweepError('transient','Loading TikTok timed out. Check your connection or try a companion window.');
  }

  silence(doc) {
    this.muteObserver?.disconnect();
    const silence = node => {
      if (node.nodeType !== 1) return;
      for (const v of node.matches('video,audio') ? [node] : node.querySelectorAll('video,audio')) {
        v.muted=true;
        v.pause();
      }
    };
    silence(doc.body);
    doc.addEventListener('play',event=>silence(event.target),true);
    this.muteObserver = new doc.defaultView.MutationObserver(records=>{
      for (const change of records) for (const node of change.addedNodes) silence(node);
    });
    this.muteObserver.observe(doc.body,{subtree:true,childList:true});
  }

  async scan(section, signal, onItems, checkProfiles=false,onProgress) {
    if (section==='dms') return scanDMs({doc:document, account:this.account, signal,onItems,onProgress,
      inspect:checkProfiles ? (handle,sig)=>dmInspect(this,handle,sig) : null});
    const profile = ORIGIN+'/@'+this.account;
    const local = !this.popup && scanProfileName(document.location)===this.account;
    const doc = local ? document : await this.open(profile,signal);
    return scanProfile({doc,account:this.account,section,signal,onItems,
      guard:()=>local ? this.main(signal,true) : this.guard(signal)});
  }

  async cinema(item, signal, section='posts') {
    const doc = await this.open(ORIGIN+'/@'+this.account,signal);
    const guard=()=>this.guard(signal);
    const anchor = await locateProfileVideo({doc, account:this.account, signal, guard, item, section});
    guard();
    if (!anchor) throw new SweepError('layout','The reviewed tile could not be found on your profile.');
    if (!anchor.isConnected || anchor.origin+anchor.pathname.replace(/\/$/,'').toLowerCase()!==item.url ||
        (anchor.target && anchor.target!=='_self') || !scanVisible(anchor))
      throw new SweepError('layout','The post link changed before it could be opened.');
    anchor.click();
    for (let i=0;i<40;i++) {
      await delay(150,signal);
      this.guard(signal,true);
      if (doc.location.origin+doc.location.pathname.replace(/\/$/,'').toLowerCase()===item.url) return doc;
    }
    throw new SweepError('layout','TikTok did not open the selected post in the viewer.');
  }

  async perform({item,action,signal,commit}) {
    const account = this.account;
    assertTarget(item,action,account);
    if (action==='deleteChat') return deleteDM({doc:document,item,account,signal,commit,
      inspect:(handle,sig)=>dmInspect(this,handle,sig)});
    const guard = () => this.guard(signal,true);
    const detail = () => this.open(item.url, signal);
    const source = sectionOf(action)==='posts' ? null : sectionOf(action);
    const saveTo = source==='reposts' ? action : null;
    if (saveTo) action='unrepost';
    const cinema = () => this.cinema(item,signal,source || 'posts');
    let sent = false;
    const attempt = async load => {
      const doc=await load();
      guard();
      return performAction({doc,item,action,saveTo,account,signal,guard,
        commit:()=>{ commit();sent=true; },refresh:action==='private'?cinema:detail});
    };
    try {
      return await attempt(source?detail:cinema);
    } catch (error) {
      // Some controls exist only when entering the viewer from a profile tile.
      // Never change views on a guard failure or after a possible mutation.
      if (!source || sent || error.code!=='layout' || !error.missingToggle) throw error;
      guard();
      return await attempt(cinema);
    } finally { this.closePage(); }
  }
}

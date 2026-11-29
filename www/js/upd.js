// In-app updater. latest.json is fetched by the Android side over HTTPS. The APK is checked (SHA-256, package, signing key, newer versionCode) before Android's installer opens. You still tap Install.
import { esc as E, makeBridge, toast } from './util.js';
import { ic } from './util.js';
import { openUpdateSheet } from './updall.js';
const B = makeBridge();
export const DEFAULT_UPDATE_URL = 'https://github.com/BN-Nasser/DataLab/releases/latest/download/latest.json';
export function updateCard(s) {
  if (B.store) return '';
  return `<div class="card sec"><div class="lbl">App update</div>
   <div class="mu xs" style="line-height:1.6">The address is filled in. Tap Check for update. The app also checks by itself when it opens with internet. You always tap Install yourself.</div>
   <input class="inp" id="u-url" placeholder="https://.../latest.json" value="${E(s.updateUrl || DEFAULT_UPDATE_URL)}" autocapitalize="off" autocomplete="off">
   <div class="row" style="flex-wrap:wrap"><span class="btn sm" data-act="updcheck">Check for update</span><span class="btn sm ghost" id="u-inst">Install (reopen Android installer)</span></div><div id="u-out" class="sm" style="line-height:1.6"></div>
   <div class="lbl" style="margin-top:12px">Update folder</div>
   <div class="mu xs" style="line-height:1.6">Pick a folder once. Every downloaded update is saved there as DataLab-(number).apk, so you can install it yourself from the Files app if the in-app installer does not open. A file already downloaded is reused, never downloaded twice.</div>
   <div id="u-fold" class="sm" style="margin:6px 0"></div>
   <div class="row" style="flex-wrap:wrap;gap:8px"><span class="btn sm" id="u-pick">Choose folder</span><span class="btn sm ghost" id="u-openf">Open folder</span><span class="btn sm ghost danger" id="u-del">Delete old APK versions</span></div></div>`;
}
export function bindUpdate(ctx) {
  if (B.store) return;
  const url = document.querySelector('#u-url'), out = document.querySelector('#u-out'); if (!url || !out) return;
  const say = h => { out.innerHTML = h; };
  B.on('updchk', v => { let d; try { d = JSON.parse(v); } catch (e) { return; } if (!d.ok) return say(`<span class="err">${E(d.err || 'Could not reach the address.')}</span>`);
    let j; try { j = JSON.parse(d.body); } catch (e) { return say('<span class="err">latest.json is not valid JSON.</span>'); }
    const cur = (B.info() || {}).versionCode || 0;
    if (!j.versionCode || !/^https:\/\//.test(j.apkUrl || '') || !/^[0-9a-fA-F]{64}$/.test(j.sha256 || '')) return say('<span class="err">latest.json needs versionCode, an https apkUrl and a 64-character sha256.</span>');
    if (+j.versionCode <= cur) return say(`<span class="okc">You are up to date</span> (version ${E((B.info() || {}).versionName || '')}).`);
    say(`<b>Update available: ${E(j.versionName || j.versionCode)}</b><div class="mu xs" style="white-space:pre-wrap">${E(j.notes || '')}</div><div class="row" style="flex-wrap:wrap;margin-top:6px"><span class="btn sm" id="u-go">Back up, then download</span></div><div class="mu xs">Android will ask you to confirm the install. Your data stays.</div>`);
    document.querySelector('#u-go').onclick = async () => { try { await ctx.backupNow(); } catch (e) { } say('Downloading…'); B.updInstall(j.apkUrl, j.sha256, +j.versionCode); };
  });
  B.on('updinst', v => { let d; try { d = JSON.parse(v); } catch (e) { return; }
    if (d.needperm) return say('Android needs your permission to install from this app. A settings page opened: allow it, come back, and tap again.');
    if (d.err) return say(`<span class="err">${E(d.err)}</span>`);
    if (d.done) { paintFold(); return say(`<span class="okc">Downloaded and verified${d.reused ? ' (used the file already downloaded)' : ''}. ${d.launched ? 'The installer should be open: tap Install. If not, tap Open installer.' : 'The installer opens when you are back in DataLab, or tap Open installer.'}${d.saved ? ' Saved to your update folder as ' + E(d.saved) + '.' : ''}</span>`); }
    say(`Downloading… ${Math.round(d.bytes / 1e6)} of ${d.total > 0 ? Math.round(d.total / 1e6) : '?'} MB`); });
  const fold = document.querySelector('#u-fold');
  const paintFold = () => { const i = B.updInfo() || {}; if (fold) fold.innerHTML = i.folder ? `Folder: <b>${E(i.folder)}</b>${i.have ? ` &middot; downloaded file ready (${E(i.name)})` : ''}` : 'No folder chosen yet. Updates are kept inside the app only.'; const pk = document.querySelector('#u-pick'); if (pk) pk.textContent = i.folder ? 'Change folder' : 'Choose folder'; };
  paintFold();
  B.on('updfolder', v => { let d = {}; try { d = JSON.parse(v); } catch (e) { } paintFold(); if (d.name) toast('Update folder: ' + d.name); });
  document.querySelector('#u-pick').onclick = () => { if (!B.native) return say('Folders work inside the Android app.'); B.updPickFolder(); };
  document.querySelector('#u-openf').onclick = () => { if (!B.updOpenFolder()) say('Could not open the folder.'); };
  document.querySelector('#u-inst').onclick = () => { if (!B.updOpenInstaller()) say('No verified update file yet. Check for update, then tap Update.'); };
  document.querySelector('#u-del').onclick = () => {
    if (!confirm('Delete all older DataLab APK files from the update folder? The newest one is kept.')) return;
    const r = B.updDeleteOld() || {}; say(r.err ? `<span class="err">${E(r.err)}</span>` : `<span class="okc">Deleted ${r.deleted || 0} old file(s).${r.keptVc ? ' Kept build ' + r.keptVc + '.' : ''}</span>`); paintFold();
  };
  document.querySelector('[data-act=updcheck]').onclick = () => {
    const u = url.value.trim(); if (!/^https:\/\//.test(u)) return toast('Address must start with https://');
    ctx.state.settings.updateUrl = u; ctx.save(); try { window.dispatchEvent(new Event('dl-check-terminal')); } catch (e) { } if (!B.updCheck) return say('Updating works inside the Android app.'); say('Checking…'); B.updCheck(u);
  };
}

// Silent check at app start: sets state.updAvail (shown as a card on Home). Only reads latest.json; installs nothing.
export function autoCheck(ctx) {
  if (B.store) return;
  bindBanner(ctx);
  if (!B.native || !B.updCheck) return;
  const MIN_GAP = 5 * 60e3, EVERY = 30 * 60e3; let last = 0, told = 0;
  const urlNow = () => ctx.state.settings.updateUrl || DEFAULT_UPDATE_URL;
  B.on('updchk', v => { if (!ctx.__autoUpd) return; ctx.__autoUpd = false; let d; try { d = JSON.parse(v); } catch (e) { return; } if (!d || !d.ok) return; // offline or unreachable: silent
    let j; try { j = JSON.parse(d.body); } catch (e) { return; } const cur = (B.info() || {}).versionCode || 0;
    if (j.versionCode && +j.versionCode > cur && /^https:\/\//.test(j.apkUrl || '')) {
      const isNew = !ctx.updAvail || ctx.updAvail.code !== +j.versionCode;
      ctx.updAvail = { name: j.versionName || String(j.versionCode), code: +j.versionCode, url: j.apkUrl, sha: j.sha256 || '', notes: j.notes || '' };
      if (ctx.ui.tab === 'home') ctx.shell();
      else { try { document.querySelectorAll('.updbtn').forEach(el => { const t = document.createElement('div'); t.innerHTML = updateIcon(ctx); const n = t.firstChild; if (n) el.replaceWith(n); }); } catch (e) { } }
      if (isNew && told !== +j.versionCode) { told = +j.versionCode; try { toast('Update available: ' + (j.versionName || j.versionCode) + '. Tap the update icon.'); } catch (e) { } }
    } });
  const run = (force) => { try {
    if (document.visibilityState === 'hidden' && !force) return;
    if (ctx.__autoUpd || ctx.__manUpd || ctx.updPhase === 'dl' || ctx.updPhase === 'backup') return;
    if (navigator.onLine === false) return;
    const t = Date.now(); if (!force && t - last < MIN_GAP) return; last = t;
    ctx.__autoUpd = true; setTimeout(() => { if (ctx.__autoUpd) ctx.__autoUpd = false; }, 30000); B.updCheck(urlNow()); } catch (e) { ctx.__autoUpd = false; } };
  setTimeout(() => run(true), 4000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(() => run(false), 1500); });
  window.addEventListener('online', () => setTimeout(() => run(false), 2000));
  setInterval(() => run(false), EVERY);
}

const SVG_UPD = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 12A8.5 8.5 0 1 1 17.9 5.9"/><path d="M20.5 3.5v4h-4"/><path d="M12 8.2v6.6"/><path d="M9.2 12.3 12 15.1l2.8-2.8"/></svg>';
export function updateIcon(ctx) {
  if (B.store) return '';
  const st = ctx.updAvail ? 'new' : ctx.updState === 'checking' ? 'chk' : '';
  const l = ctx.updAvail ? `New version ${ctx.updAvail.name}: tap to update` : 'Check for app update';
  return `<div class="iconbtn updbtn ${st}" data-act="updico" title="${E(l)}" aria-label="${E(l)}">${SVG_UPD}${st === 'new' ? '<b class="updnew">NEW</b>' : ''}</div>`;
}
const pct = p => p && p.total > 0 ? Math.min(100, Math.round(100 * p.bytes / p.total)) : 0;
const mbs = n => (n / 1e6).toFixed(1);
export function updateBanner(ctx) {
  if (B.store) return '';
  const s = ctx.updState, u = ctx.updAvail, ph = ctx.updPhase;
  const wrap = (cls, inner) => `<div class="card ubn ${cls}" id="ub">${inner}</div>`;
  const badge = (c, svg) => `<span class="ubi" style="--c:${c}">${svg}</span>`;
  const tick = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const warn = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 7v6M12 17h.01"/><circle cx="12" cy="12" r="9"/></svg>';
  if (u) {
    const cur = (B.info() || {}).versionName || '';
    const head = `<div class="row" style="align-items:center;gap:12px">${badge('var(--nb)', SVG_UPD)}<div class="grow" style="min-width:0"><div class="ubt">Update ready <span class="ubv">${cur ? E(cur) + ' → ' : ''}${E(u.name)}</span></div>${u.notes ? `<div class="mu xs ubn2">${E(u.notes.slice(0, 120))}</div>` : ''}</div>`;
    if (ph === 'backup' || ph === 'dl') return wrap('go', `${head}</div><div class="ubar"><i id="ub-bar" style="width:${ph === 'dl' ? pct(ctx.updProg) : 4}%"></i></div><div class="sm mu" id="ub-msg">${ph === 'backup' ? 'Backing up your data…' : `Downloading ${mbs(ctx.updProg.bytes)} of ${ctx.updProg.total > 0 ? mbs(ctx.updProg.total) : '?'} MB · ${pct(ctx.updProg)}%`}</div>`);
    if (ph === 'done') { const r = ctx.updRes || {}; return wrap('ok', `${head}</div><div class="sm" id="ub-msg" style="color:var(--ok,#34d399);line-height:1.6">${r.launched ? 'Downloaded and verified. The installer should be open: tap Install. If you do not see it, tap Open installer.' : 'Downloaded and verified. The installer opens when you are back in DataLab. You can also tap Open installer.'}${r.reused ? ' (Used the file already downloaded.)' : ''}${r.saved ? `<br>Saved to your update folder as ${E(r.saved)}.` : ''}</div><div class="row" style="flex-wrap:wrap;gap:8px;margin-top:8px"><span class="btn sm" data-act="updopen">Install (reopen Android installer)</span>${r.hasFolder ? '<span class="btn sm ghost" data-act="updopenfolder">Open folder</span>' : '<span class="btn sm ghost" data-act="updfolder">Save APK to folder</span>'}</div>`); }
    const inf = B.updInfo(); const have = inf && inf.have && inf.vc === u.code;
    return wrap('', `${head}<span class="btn" data-act="updnow">Update now</span></div>${have ? '<div class="sm okc" style="margin-top:8px">Already downloaded and verified. Update now reuses it (no new download).</div><div class="row" style="margin-top:6px"><span class="btn sm" data-act="updopen">Install (reopen Android installer)</span></div>' : ''}${ph === 'err' ? `<div class="sm err" id="ub-msg" style="margin-top:8px">${E(ctx.updMsg || '')}</div>` : '<div id="ub-msg"></div>'}<div class="mu xs" style="margin-top:6px">Backs up your data first. Your progress stays.</div>`);
  }
  if (s === 'checking') return wrap('chk', `<div class="row" style="align-items:center;gap:12px">${badge('var(--nb)', SVG_UPD)}<div class="grow"><div class="ubt">Checking for updates</div><div class="ubar sh"><i></i></div></div></div>`);
  if (s === 'uptodate') return wrap('up', `<div class="row" style="align-items:center;gap:12px">${badge('var(--ok,#34d399)', tick)}<div class="grow"><div class="ubt">You are up to date</div><div class="mu xs">DataLab ${E((B.info() || {}).versionName || '')}</div></div><span class="btn sm ghost" data-act="updico">Check again</span></div>`);
  if (s && s.err) return wrap('er', `<div class="row" style="align-items:center;gap:12px">${badge('#fbbf24', warn)}<div class="grow"><div class="ubt">Could not check</div><div class="mu xs">${E(s.err)}</div></div><span class="btn sm ghost" data-act="updico">Try again</span></div>`);
  return '';
}
function paintBanner(ctx) { if (ctx.ui.tab === 'home') ctx.shell(); }
export function checkNow(ctx) {
  if (ctx.ui.tab !== 'home') { ctx.ui.tab = 'home'; }
  if (!B.updCheck) { ctx.updState = { err: 'Updating works inside the Android app.' }; return paintBanner(ctx); }
  ctx.updState = 'checking'; ctx.__manUpd = true; paintBanner(ctx); try { window.dispatchEvent(new Event('dl-check-terminal')); } catch (e) { }
  B.updCheck(ctx.state.settings.updateUrl || DEFAULT_UPDATE_URL);
}
let _ub = false;
export function bindBanner(ctx) {
  if (_ub) return; _ub = true;
  const m = h => { const e = document.querySelector('#ub-msg'); if (e) e.innerHTML = h; };
  B.on('updchk', v => { if (!ctx.__manUpd) return; ctx.__manUpd = false; let d, j;
    try { d = JSON.parse(v); } catch (e) { return; }
    if (!d.ok) { ctx.updState = { err: d.err || 'No internet, or the address is unreachable.' }; return paintBanner(ctx); }
    try { j = JSON.parse(d.body); } catch (e) { ctx.updState = { err: 'latest.json is not valid.' }; return paintBanner(ctx); }
    const cur = (B.info() || {}).versionCode || 0;
    if (!j.versionCode || !/^https:\/\//.test(j.apkUrl || '') || !/^[0-9a-fA-F]{64}$/.test(j.sha256 || '')) { ctx.updState = { err: 'latest.json is incomplete.' }; return paintBanner(ctx); }
    if (+j.versionCode <= cur) { ctx.updAvail = null; ctx.updState = 'uptodate'; return paintBanner(ctx); }
    ctx.updAvail = { name: j.versionName || String(j.versionCode), code: +j.versionCode, url: j.apkUrl, sha: j.sha256, notes: j.notes || '' }; ctx.updState = null; paintBanner(ctx); });
  document.addEventListener('click', async e => {
    if (e.target.closest('[data-act=updopen]')) { e.stopPropagation(); if (!B.updOpenInstaller()) toast('No verified update file yet. Tap Update now.'); return; }
    if (e.target.closest('[data-act=updfolder]')) { e.stopPropagation(); B.updPickFolder(); return; }
    if (e.target.closest('[data-act=updopenfolder]')) { e.stopPropagation(); if (!B.updOpenFolder()) toast('Could not open the folder.'); return; }
    if (e.target.closest('[data-act=updico]')) { e.stopPropagation(); return openUpdateSheet(ctx); }
    if (!e.target.closest('[data-act=updnow]')) return; const u = ctx.updAvail; if (!u) return;
    if (!B.updInstall) { ctx.updPhase = 'err'; ctx.updMsg = 'Updating works inside the Android app.'; return paintBanner(ctx); }
    ctx.updPhase = 'backup'; ctx.updProg = { bytes: 0, total: 0 }; paintBanner(ctx); try { await ctx.backupNow(); } catch (x) { }
    ctx.updPhase = 'dl'; paintBanner(ctx); B.updInstall(u.url, u.sha, u.code);
  }, true);
  B.on('updinst', v => { let d; try { d = JSON.parse(v); } catch (x) { return; }
    if (d.needperm) { ctx.updPhase = 'err'; ctx.updMsg = 'Android needs your permission to install from this app. A settings page opened: allow it, come back, and tap Update now again.'; return paintBanner(ctx); }
    if (d.err) { ctx.updPhase = 'err'; ctx.updMsg = d.err; return paintBanner(ctx); }
    if (d.done) { ctx.updPhase = 'done'; ctx.updRes = d; return paintBanner(ctx); }
    ctx.updProg = { bytes: d.bytes || 0, total: d.total || 0 };
    const bar = document.querySelector('#ub-bar'), m = document.querySelector('#ub-msg');
    if (bar && m) { bar.style.width = pct(ctx.updProg) + '%'; m.textContent = `Downloading ${mbs(ctx.updProg.bytes)} of ${ctx.updProg.total > 0 ? mbs(ctx.updProg.total) : '?'} MB · ${pct(ctx.updProg)}%`; } else paintBanner(ctx); });
}

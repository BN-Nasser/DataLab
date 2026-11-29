// One update screen for three things: the DataLab app, My Plan (signed plan pack) and the DataLab Terminal app.
// Same rows in a sheet (update icon) and at the top of Settings. Reuses the app updater, the Terminal installer and the plan pack installer.
import { esc as E, makeBridge, toast } from './util.js';
import { readPackFile } from './packs.js';
import { installPack, showDiff, PLAN_URL } from './plan.js';
import { APP_VERSION } from './core.js';
const B = makeBridge();
const MAN = 'https://github.com/BN-Nasser/DataLab/releases/latest/download/latest.json';
const U = { app: { st: 'idle' }, plan: { st: 'idle' }, term: { st: 'idle' }, queue: [], busy: false };
let C = null, bound = false;
// Store build: no app or Terminal install rows (no installer permission), only the signed plan pack.
const KS = () => B.store ? ['plan'] : ['app', 'plan', 'term'];
const ICON = {
  app: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M10.5 18.5h3"/></svg>',
  plan: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19V5M4 19h16"/><path d="M8 15l3-4 3 2 5-6"/></svg>',
  term: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="18" height="15" rx="3"/><path d="M7.5 10l3 2.2-3 2.2M13 15h4"/></svg>'
};
const NAME = { app: 'DataLab app', plan: 'My Plan', term: 'Terminal' };
const mb = n => (n / 1e6).toFixed(1);
const planInstalled = () => { const p = (C && C.state.packs) || {}; let v = 0; for (const k of Object.keys(p)) v = Math.max(v, (p[k] || {}).version || 0); return v; };
function info(k) {
  if (k === 'app') { const i = B.info() || {}; return { cur: i.versionName || String(i.versionCode || '?'), av: U.app.av }; }
  if (k === 'term') { const v = B.termVersion(); return { cur: v ? 'build ' + v : 'not installed', av: U.term.av }; }
  const v = planInstalled(); return { cur: v ? 'version ' + v : 'not installed', av: U.plan.av };
}
const hasUpdate = k => U[k].st === 'avail' || U[k].st === 'dl' || U[k].st === 'done' || U[k].st === 'err' && U[k].upd;
function rowHtml(k) {
  const r = U[k], i = info(k), st = r.st;
  let chip = '', btn = '', sub = `Installed: <b>${E(i.cur)}</b>` + (i.av ? ` &middot; Available: <b>${E(i.av)}</b>` : '');
  if (st === 'checking') chip = '<span class="chip">Checking</span>';
  else if (st === 'uptodate') chip = '<span class="chip" style="--c:var(--ok,#34d399)">Up to date</span>';
  else if (st === 'avail') { chip = '<span class="chip" style="--c:var(--nb)">Update available</span>'; btn = `<span class="btn sm" data-ua="go" data-k="${k}">${k === 'term' && i.cur === 'not installed' ? 'Download and install' : 'Update'}</span>`; }
  else if (st === 'dl') { const p = r.prog || {}; const pc = p.total > 0 ? Math.round(100 * p.bytes / p.total) : 0; chip = `<span class="chip" style="--c:var(--nb)">${p.total > 0 ? pc + '%' : 'Working'}</span>`; sub += `<div class="ubar" style="margin-top:6px"><i style="width:${pc || 6}%"></i></div>` + (p.total > 0 ? `<div class="mu xs">${mb(p.bytes)} of ${mb(p.total)} MB</div>` : ''); }
  else if (st === 'done') chip = `<span class="chip" style="--c:var(--ok,#34d399)">${E(r.doneMsg || 'Ready')}</span>`;
  else if (st === 'err') { chip = '<span class="chip" style="--c:#fbbf24">Problem</span>'; sub += `<div class="sm err" style="margin-top:4px">${E(r.msg || '')}</div>`; if (r.upd) btn = `<span class="btn sm" data-ua="go" data-k="${k}">Try again</span>`; }
  let inst = '';
  if (k === 'app') { const ui = B.updInfo() || {}; if (ui.have) inst = `<span class="btn sm" data-ua="inst" data-k="app">Install (reopen Android installer)</span>`; }
  if (k === 'term' && B.termHavePending()) inst = `<span class="btn sm" data-ua="inst" data-k="term">Install (reopen Android installer)</span>`;
  const extra = r.note ? `<div class="mu xs" style="margin-top:4px;white-space:pre-wrap">${E(r.note)}</div>` : '';
  return `<div class="uar" data-k="${k}" style="display:flex;gap:12px;align-items:flex-start;padding:12px 0;border-top:1px solid var(--line)"><span class="ubi" style="--c:var(--nb);flex:none">${ICON[k]}</span><div class="grow" style="min-width:0"><div class="row" style="align-items:center;gap:8px"><b class="grow">${NAME[k]}</b>${chip}</div><div class="sm mu" style="line-height:1.6">${sub}</div>${extra}<div class="row" style="flex-wrap:wrap;gap:8px;margin-top:8px">${btn}${inst}</div></div></div>`;
}
function summary() {
  const ks = KS(), av = ks.filter(k => U[k].st === 'avail');
  if (ks.some(k => U[k].st === 'checking')) return 'Checking for updates...';
  if (!ks.every(k => U[k].st !== 'idle')) return 'Tap Check for updates.';
  if (av.length === 0) return ks.some(k => U[k].st === 'err' && !U[k].upd) ? 'Some checks failed. Everything that could be checked is up to date.' : 'Everything is up to date.';
  if (av.length === 1) return `Only ${NAME[av[0]]} has an update. Update just that one.`;
  return `${av.length} updates available: ${av.map(k => NAME[k]).join(', ')}.`;
}
export function updateRowsHtml() { return `<div class="card sec uacard"></div>`; }
function paintAll() {
  document.querySelectorAll('.uacard').forEach(root => {
    const av = KS().filter(k => U[k].st === 'avail');
    root.innerHTML = `<div class="row" style="align-items:center;gap:8px"><b class="grow" style="font-size:17px">Updates</b><span class="btn sm ghost" data-ua="check">Check for updates</span></div><div class="sm mu" style="margin:6px 0 4px">${E(summary())}</div>` +
      (av.length > 1 ? `<div class="row" style="margin:6px 0"><span class="btn" data-ua="all">Update all (${av.length})</span></div>` : '') +
      KS().map(rowHtml).join('') + `<div class="mu xs" style="margin-top:8px;line-height:1.6">${B.store ? 'The plan update is checked against the DataLab signing key before it is installed.' : 'Updates are checked with SHA-256 and the same signing key. The app keeps the downloaded file and the Install button stays until you install it. The Terminal and the app each ask Android to install: tap Install on each.'}</div>`;
  });
}
export function mountUpdateRows(el, ctx) { C = ctx; bind(); paintAll(); if (!U.__auto) { U.__auto = true; setTimeout(() => checkAll(), 500); } }
export function openUpdateSheet(ctx) {
  C = ctx; bind(); document.querySelector('#ua-sheet')?.remove();
  const d = document.createElement('div'); d.id = 'ua-sheet'; d.style.cssText = 'position:fixed;inset:0;z-index:60;background:rgba(3,6,12,.72);display:flex;align-items:flex-end;justify-content:center';
  d.innerHTML = `<div style="width:100%;max-width:560px;max-height:88vh;overflow:auto;background:var(--bg,#0b1220);border-radius:24px 24px 0 0;padding:14px 16px 24px"><div class="row" style="justify-content:center;margin-bottom:8px"><i style="width:40px;height:5px;border-radius:3px;background:#34415c;display:block"></i></div><div class="card sec uacard" style="margin:0"></div><div class="row" style="justify-content:center;margin-top:12px"><span class="btn sm ghost" data-ua="close">Close</span></div></div>`;
  d.addEventListener('click', e => { if (e.target === d) d.remove(); });
  document.body.appendChild(d); paintAll(); checkAll();
}
function setRow(k, o) { Object.assign(U[k], o); paintAll(); }
export function checkAll() {
  if (!C) return;
  if (!B.native || !B.fetchText) { for (const k of KS()) setRow(k, { st: 'err', msg: 'Checking works inside the Android app, with internet.' }); return; }
  for (const k of KS()) if (U[k].st !== 'dl') setRow(k, { st: 'checking', msg: '', note: '' });
  if (!B.store) B.fetchText('uamain', MAN); B.fetchText('uaplan', PLAN_URL);
  setTimeout(() => { for (const k of KS()) if (U[k].st === 'checking') setRow(k, { st: 'err', msg: 'No answer. Check your internet.' }); }, 30000);
}
function onMain(d) {
  if (!d.ok) { for (const k of ['app', 'term']) setRow(k, { st: 'err', msg: d.err || 'Could not reach GitHub.' }); return; }
  let j; try { j = JSON.parse(d.body); } catch (e) { for (const k of ['app', 'term']) setRow(k, { st: 'err', msg: 'The update manifest is not valid.' }); return; }
  const cur = (B.info() || {}).versionCode || 0;
  if (!j.versionCode || !/^https:\/\//.test(j.apkUrl || '') || !/^[0-9a-fA-F]{64}$/.test(j.sha256 || '')) setRow('app', { st: 'err', msg: 'The manifest is incomplete.' });
  else if (+j.versionCode > cur) setRow('app', { st: 'avail', av: j.versionName || String(j.versionCode), j, note: j.notes || '' });
  else setRow('app', { st: 'uptodate', av: j.versionName, note: '' });
  const t = j.terminal;
  if (!t || !/^https:\/\//.test(t.apkUrl || '') || !/^[0-9a-fA-F]{64}$/.test(t.sha256 || '')) return setRow('term', { st: 'err', msg: 'No terminal entry in the manifest.' });
  const tv = B.termVersion();
  setRow('term', { st: +t.versionCode > tv ? 'avail' : 'uptodate', av: t.versionName || ('build ' + t.versionCode), t });
}
async function onPlan(d) {
  if (!d.ok) return setRow('plan', { st: 'err', msg: d.err || 'Could not reach GitHub.' });
  try {
    const r = await readPackFile(d.body, { allowUnsigned: false, appVersion: APP_VERSION });
    const have = ((C.state.packs || {})[r.pack.id] || {}).version || 0;
    setRow('plan', { st: r.pack.version > have ? 'avail' : 'uptodate', av: 'version ' + r.pack.version, text: d.body });
  } catch (e) { setRow('plan', { st: 'err', msg: String(e.message || e) }); }
}
async function go(k) {
  if (k === 'app') {
    const j = U.app.j; if (!j) return;
    setRow('app', { st: 'dl', prog: { bytes: 0, total: 0 }, upd: true }); try { await C.backupNow(); } catch (e) { }
    B.updInstall(j.apkUrl, j.sha256, +j.versionCode);
  } else if (k === 'term') {
    const t = U.term.t; if (!t) return; setRow('term', { st: 'dl', prog: { bytes: 0, total: 0 }, upd: true }); B.termInstall(t.apkUrl, t.sha256);
  } else {
    const text = U.plan.text; if (!text) return; setRow('plan', { st: 'dl', prog: {} });
    try { const out = await installPack(C, text, { silent: false, source: 'download' }); setRow('plan', { st: 'done', doneMsg: out.same ? 'Up to date' : 'Updated', av: 'version ' + out.version }); if (!out.same && out.report) showDiff(C, out.report, out.version); }
    catch (e) { setRow('plan', { st: 'err', msg: String(e.message || e), upd: true }); }
    pump();
  }
}
function pump() { if (!U.queue.length) return; const k = U.queue.shift(); go(k); }
function bind() {
  if (bound) return; bound = true;
  B.on('fetchtxt', v => { let d; try { d = JSON.parse(v); } catch (e) { return; } if (d.id === 'uamain') onMain(d); else if (d.id === 'uaplan') onPlan(d); });
  B.on('updinst', v => { let d; try { d = JSON.parse(v); } catch (e) { return; }
    if (d.needperm) return setRow('app', { st: 'err', msg: 'Android needs your permission to install from DataLab. A settings page opened: allow it, come back, and tap Try again.', upd: true });
    if (d.err) return setRow('app', { st: 'err', msg: d.err, upd: true });
    if (d.done) return setRow('app', { st: 'done', doneMsg: 'Ready to install', note: d.launched ? 'Downloaded and verified. The Android installer should be open: tap Install. If you missed it, use the Install button here.' : 'Downloaded and verified. The installer opens when you return to DataLab. Use the Install button here if needed.' });
    setRow('app', { st: 'dl', prog: { bytes: d.bytes || 0, total: d.total || 0 } }); });
  B.on('terminst', v => { let d; try { d = JSON.parse(v); } catch (e) { return; }
    if (d.needperm) return setRow('term', { st: 'err', msg: 'Android needs your permission to install from DataLab. A settings page opened: allow it, come back, and tap Try again.', upd: true });
    if (d.err) { U.queue = []; return setRow('term', { st: 'err', msg: d.err, upd: true }); }
    if (d.done) { setRow('term', { st: 'done', doneMsg: 'Ready to install', note: d.launched ? 'Downloaded and verified. The Android installer should be open: tap Install. Then open the Terminal: it downloads Python and the data packs once.' : 'Downloaded and verified. The installer opens when you return to DataLab.' }); return pump(); }
    setRow('term', { st: 'dl', prog: { bytes: d.bytes || 0, total: d.total || 0 } }); });
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-ua]'); if (!a) return; e.stopPropagation();
    const act = a.dataset.ua, k = a.dataset.k;
    if (act === 'check') return checkAll();
    if (act === 'close') return document.querySelector('#ua-sheet')?.remove();
    if (act === 'go') return go(k);
    if (act === 'all') { U.queue = KS().filter(x => U[x].st === 'avail'); const order = ['plan', 'term', 'app']; U.queue.sort((x, y) => order.indexOf(x) - order.indexOf(y)); return pump(); }
    if (act === 'inst') { const ok = k === 'app' ? B.updOpenInstaller() : B.termOpenInstaller(); if (!ok) toast('No verified file on the phone. Tap Update first.'); }
  }, true);
}

// Main-thread controller for the Python worker (Pyodide). One worker, runs queued one at a time.
const R = { diag: '', w: null, st: 'off', id: 0, cur: null, chain: Promise.resolve(), info: null, subs: new Set(), fatal: null };
export const pyDiag = () => R.diag;
export const pyState = () => ({ st: R.st, info: R.info, fatal: R.fatal, mode: R.mode });
export const onPyState = f => { R.subs.add(f); return () => R.subs.delete(f); };
const emit = () => R.subs.forEach(f => { try { f(pyState()); } catch (e) { } });
function start() {
  if (R.w) return;
  R.st = 'loading'; R.fatal = null; emit();
  let w;
  const handle = ev => {
    const m = ev.data;
    if (m.t === 'ready') { if (R.triedInline && R.mode === 'main') { try { localStorage.setItem('nopyworker', '1'); } catch (e) { } } R.info = { version: m.version, python: m.python }; if (R.st === 'loading') R.st = 'ready'; emit(); if (R.readyRes) R.readyRes(); }
    else if (m.t === 'diag') { R.diag = m.s; }
    else if (m.t === 'fatal' && R.mode === 'worker' && !R.info && !R.triedInline) {
      // the worker could not start Python (some WebViews serve files differently to workers): try once on the main thread before giving up
      R.triedInline = true; R.wdiag = 'worker attempt failed: ' + m.s + '\n' + (R.diag || '') + '\n--- retrying on the main thread ---\n';
      try { if (R.w) R.w.terminate(); } catch (e) { } R.w = null; R.diag = ''; useInline();
    }
    else if (m.t === 'fatal') { if (R.wdiag) R.diag = R.wdiag + (R.diag || ''); R.fatal = m.s; R.st = 'off'; try { if (R.w) R.w.terminate(); } catch (e) { } R.w = null; R.info = null; R.readyRes = null; const c = R.cur; R.cur = null; R.chain = Promise.resolve(); emit(); if (c) c.ok({ err: 'Python failed to start: ' + m.s + '\nOpen Python diagnostics (button above), then tap Retry.' }); }
    else if (R.cur && m.id === R.cur.id) {
      if (m.t === 'out') R.cur.o.onOut && R.cur.o.onOut(m.s, false);
      else if (m.t === 'err') R.cur.o.onOut && R.cur.o.onOut(m.s, true);
      else if (m.t === 'status') { R.st = m.s === 'running' ? 'busy' : 'loading-pkgs'; emit(); R.cur.o.onStatus && R.cur.o.onStatus(m.s); }
      else if (m.t === 'done') { const c = R.cur; R.cur = null; R.st = 'ready'; emit(); c.ok(m); }
    }
  };
  const useInline = () => {
    R.mode = 'main'; const shim = { onmessage: null, postMessage: m => setTimeout(() => handle({ data: m }), 0) };
    window.__pyShim = shim; w = { postMessage: m => shim.onmessage && shim.onmessage({ data: m }), terminate: () => { } }; R.w = w;
    const sc = document.createElement('script'); sc.src = new URL('./pyworker.js', import.meta.url).href; sc.onerror = () => { R.fatal = 'could not load Python'; R.st = 'off'; emit(); }; document.head.appendChild(sc);
  };
  let forceInline = false; try { forceInline = localStorage.getItem('nopyworker') === '1'; } catch (e) { }
  if (forceInline || typeof Worker === 'undefined') return useInline();
  R.mode = 'worker';
  try { w = new Worker(new URL('./pyworker.js', import.meta.url)); } catch (e) { return useInline(); }
  R.w = w; w.onmessage = handle;
  w.onerror = e => {
    if (!R.info) { try { w.terminate(); } catch (x) { } R.w = null; useInline(); return; }
    // worker died mid-run (seen on phones when Android reclaims memory): settle the
    // in-flight run, or its promise never resolves, the cell spins forever and every
    // later run is blocked by the busy guard.
    R.fatal = String((e && e.message) || 'worker error');
    try { w.terminate(); } catch (x) { }
    R.w = null; R.info = null; R.readyRes = null; R.st = 'off';
    const c = R.cur; R.cur = null; R.chain = Promise.resolve(); emit();
    if (c) c.ok({ err: 'Python stopped unexpectedly (the phone may be low on memory). Close heavy apps, then tap Retry or run the cell again.\n' });
  };
}
import { PY_FILES, PY_TOTAL } from './pymanifest.js';
import { makeBridge, sheet, toast } from './util.js';
let packP = null;
const mb = n => (n / 1e6).toFixed(0) + ' MB';
let _full = null;
export function isFullBuild() { if (_full === null) { try { const x = new XMLHttpRequest(); x.open('GET', 'fullbuild.flag', false); x.send(); _full = x.status === 200 && /FULL/.test(x.responseText); } catch (e) { _full = false; } } return _full; }
export function packMissing() {
  const B = makeBridge(); if (!B.native || !B.pyList) return false;
  if (isFullBuild()) return false;
  const have = {}; B.pyList().forEach(x => { const k = x.lastIndexOf(':'); have[x.slice(0, k)] = +x.slice(k + 1); });
  return PY_FILES.some(f => have[f.name] !== f.size);
}
export function ensurePack() {
  if (!packMissing()) return Promise.resolve();
  if (packP) return packP;
  const B = makeBridge();
  packP = new Promise((ok, no) => {
    const el = sheet(`<div class="pk"><h3>Download the Python pack</h3><p class="muted">One-time, ${mb(PY_TOTAL)} (Python 3.12, NumPy, pandas, Matplotlib, SciPy, scikit-learn). Wi-Fi recommended. It is stored on your phone and Python then works offline.</p><div class="pkbar"><i id="pkb" style="width:0%"></i></div><div id="pkt" class="muted">Ready</div><div class="row"><button class="btn" id="pkgo">Download</button><button class="btn ghost" id="pkx">Not now</button></div></div>`, (root, close) => {
      const q = s => root.querySelector(s);
      q('#pkx').onclick = () => { packP = null; close(); no({ stopped: true }); };
      q('#pkgo').onclick = () => { q('#pkgo').disabled = true; q('#pkt').textContent = 'Starting…'; B.pyDownload(JSON.stringify(PY_FILES.map(f => ({ name: f.name, size: f.size, sha: f.sha, url: f.url })))); };
      B.on('pydl', v => { let d = v; try { if (typeof v === 'string') d = JSON.parse(v); } catch (e) { return; }
        if (d.err) { q('#pkt').textContent = 'Failed: ' + d.err + '. Check the connection and retry.'; q('#pkgo').disabled = false; q('#pkgo').textContent = 'Retry'; return; }
        const p = Math.round(100 * d.bytes / d.total); q('#pkb').style.width = p + '%'; q('#pkt').textContent = d.done ? 'Done' : p + '% · ' + mb(d.bytes) + ' of ' + mb(d.total);
        if (d.done) { toast('Python pack installed'); setTimeout(() => { close(); packP = null; ok(); }, 400); } });
    });
  });
  packP.catch(() => { packP = null; });
  return packP;
}
export function readKeys() { try { const k = JSON.parse(localStorage.getItem('dl_ai_keys') || '{}'); for (const p of Object.keys(k)) if (!Array.isArray(k[p])) k[p] = k[p] ? [k[p]] : []; return k; } catch (e) { return {}; } }
export function pyRun(opts, o = {}) {
  const job = () => ensurePack().then(() => new Promise((ok, no) => {
    start();
    const id = ++R.id; R.cur = { id, o, ok, no };
    const go = () => { if (R.cur && R.cur.id === id) R.w.postMessage({ t: 'run', id, keys: (/dl_llm/.test(opts.code || '') ? readKeys() : undefined), ...opts }); };
    if (R.info) go(); else { const prev = R.readyRes; R.readyRes = () => { R.readyRes = null; go(); if (prev) prev(); }; }
  }));
  const p = R.chain.then(job, job); R.chain = p.catch(() => { });
  return p;
}
export function pyStop() {
  if (R.w) { R.w.terminate(); R.w = null; }
  const c = R.cur; R.cur = null; R.info = null; R.st = 'off'; R.readyRes = null; R.chain = Promise.resolve(); emit();
  if (c) c.no({ stopped: true });
}
export function pyRetry() { pyStop(); R.fatal = null; R.diag = ''; R.wdiag = ''; R.triedInline = false; emit(); start(); }
export function pyRestart() { pyStop(); }
export function pyReset() { if (R.w && R.info) R.w.postMessage({ t: 'reset', id: 0 }); }
export const pyWarm = () => start();

import { askText } from './util.js';
import { mdFull, mdAfter } from './mdr.js';
import { scan, suggest, acState } from './ac.js';
import { uid } from './core.js';
import { renderNotebook } from './termux.js';
import { pyRun, pyStop, pyState, onPyState, pyReset, pyWarm, pyRetry, pyDiag, packMissing } from './pyrun.js';
import { PY_FILES } from './pymanifest.js';
import { toCSV } from './datahub.js';
import { viewPip } from './pipview.js';
import { viewDrills } from './drillview.js';
import { viewTerm } from './projterm.js';
import { SNIPPETS } from './snippets.js';
import { checkJson, checkYaml, parseYaml, toYaml } from './yamlmini.js';
import { traceInto } from './tracer.js';
import { explainPy as _explainPy } from './explain.js';
import { errBox as _errBox, arPy as _arPy, reveal as _reveal } from './errui.js';

const KW = new Set('False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case'.split(' '));
const BI = new Set('print len range int str float list dict set tuple sum min max abs sorted enumerate zip map filter open isinstance type input round bool any all reversed'.split(' '));
const E = s => String(s ?? '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
export function highlight(src) {
  let out = '', last = 0, prev = ''; const re = /(#[^\n]*)|("""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(\b\d[\d_]*\.?\d*(?:[eE][+-]?\d+)?\b)|([A-Za-z_]\w*)/g; let m;
  while ((m = re.exec(src))) {
    out += E(src.slice(last, m.index)); last = re.lastIndex; const t = m[0];
    if (m[1]) out += `<span class="cm">${E(t)}</span>`;
    else if (m[2]) out += `<span class="s">${E(t)}</span>`;
    else if (m[3]) out += `<span class="n">${E(t)}</span>`;
    else if (KW.has(t)) { out += `<span class="k">${t}</span>`; prev = t; continue; }
    else if (prev === 'def' || prev === 'class') out += `<span class="f">${t}</span>`;
    else if (BI.has(t) || src[last] === '(') out += `<span class="f">${t}</span>`;
    else out += E(t);
    prev = '';
  }
  return out + E(src.slice(last)) + '\n ';
}
export function md(src) {
  const lines = String(src).split('\n'); let h = '', ul = false, code = false;
  const inl = s => E(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|\W)\*([^*\n]+)\*/g, '$1<i>$2</i>').replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<u>$1</u>');
  for (const l of lines) {
    if (/^```/.test(l)) { h += code ? '</pre>' : '<pre class="code mono xs">'; code = !code; continue; }
    if (code) { h += E(l) + '\n'; continue; }
    const hd = /^(#{1,3})\s+(.*)/.exec(l), li = /^\s*[-*]\s+(.*)/.exec(l);
    if (li) { if (!ul) { h += '<ul>'; ul = true; } h += '<li>' + inl(li[1]) + '</li>'; continue; }
    if (ul) { h += '</ul>'; ul = false; }
    if (hd) h += `<div class="mdh h${hd[1].length}">${inl(hd[2])}</div>`; else if (l.trim()) h += '<p>' + inl(l) + '</p>';
  }
  return h + (ul ? '</ul>' : '') + (code ? '</pre>' : '');
}
const safeHtml = h => String(h).replace(/<(script|style|iframe|object|embed)[\s\S]*?<\/\1>/gi, '').replace(/\son\w+\s*=\s*("[^"]*"|'[^']*')/gi, '').replace(/javascript:/gi, '');

// ---------- state ----------
const STARTER_NB = () => ({
  id: uid('nb'), name: 'Welcome', cells: [
    { id: uid('c'), k: 'md', src: '# Python on your phone\nThis is **real Python 3.12** running offline inside the app (Pyodide). Tap a cell, edit, press the play button. Output appears below.\n\n- Variables stay between cells until you press Restart.\n- numpy, pandas, matplotlib, scipy, scikit-learn and seaborn are included.\n- More libraries: open the Packages tab (needs internet once).' },
    { id: uid('c'), k: 'code', src: 'name = "DataLab"\nprint("Hello from", name)\n[x**2 for x in range(8)]', out: [] },
    { id: uid('c'), k: 'code', src: 'import pandas as pd, numpy as np\nrng = np.random.default_rng(1)\ndf = pd.DataFrame({"city": rng.choice(["Cairo","Giza","Luxor"], 12), "sales": rng.integers(50, 500, 12)})\ndf.groupby("city")["sales"].agg(["count","sum","mean"]).round(1)', out: [] },
    { id: uid('c'), k: 'code', src: 'import matplotlib.pyplot as plt\nx = np.linspace(0, 6.28, 100)\nplt.plot(x, np.sin(x), label="sin")\nplt.plot(x, np.cos(x), label="cos")\nplt.legend(); plt.title("Two waves")', out: [] },
    { id: uid('c'), k: 'code', src: '# SQL from Python (sqlite3 is built in)\nimport sqlite3\ncon = sqlite3.connect(":memory:")\ndf.to_sql("sales", con, index=False)\npd.read_sql("SELECT city, SUM(sales) AS total FROM sales GROUP BY city ORDER BY total DESC", con)', out: [] },
  ]
});
const STARTER_PROJ = () => ({
  id: uid('p'), name: 'First project', main: 'main.py', files: {
    'main.py': 'from helpers import summarize\n\nnumbers = [3, 9, 4, 12, 7]\nprint(summarize(numbers))\n',
    'helpers.py': 'def summarize(nums):\n    """Return count, total and average."""\n    total = sum(nums)\n    return {"count": len(nums), "total": total, "avg": total / len(nums)}\n',
  }, bins: []
});
function S(ctx) {
  const st = ctx.state;
  if (!st.py) { const nb = STARTER_NB(), pr = STARTER_PROJ(); st.py = { nbs: [nb], nb: nb.id, projs: [pr], proj: pr.id, file: 'main.py', stdin: '' }; ctx.save(); }
  return st.py;
}
const curNb = ctx => { const p = S(ctx); if (!p.nbs.length) { const x = { id: uid('nb'), name: 'Untitled', cells: [{ id: uid('c'), k: 'code', src: '', out: [] }] }; p.nbs.push(x); p.nb = x.id; } return p.nbs.find(n => n.id === p.nb) || p.nbs[0]; };
export const pyS = S;
export const keysIdle = () => hideKeysIfIdle();
const curProj = ctx => { const p = S(ctx); return p.projs.find(n => n.id === p.proj) || p.projs[0]; };
export const setPySeg = k => { ui.seg = k; };
const ui = { seg: 'nb', busyCell: null, stopFlag: false, conOut: [], conHist: [], runningAll: false };

// ---------- editor ----------
export function makeEditor(value, onChange, opts = {}) {
  const w = document.createElement('div'); w.className = 'ed'; w.style.setProperty('--minh', (opts.minh || 72) + 'px');
  w.innerHTML = '<pre class="mono"></pre><textarea class="mono" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" rows="1"></textarea>';
  const pre = w.firstChild, ta = w.lastChild; ta.value = value;
  // highlight + relayout are O(cell size); coalesce keystrokes into one paint per frame
  // so typing in a large cell stays smooth on the phone.
  let paintRaf = 0;
  // regex highlighting is O(cell size); past a big paste it janks the phone, so large
  // cells render as plain text. The box also clamps to BOX_MAX tall and scrolls inside
  // instead of growing into a page-long cell that is hard to navigate on a small screen.
  const HL_MAX = opts.hlMax || 24000, BOX_MAX = 520;
  const paintNow = () => {
    const v = ta.value;
    pre.innerHTML = v.length > HL_MAX ? E(v) + '\n ' : (opts.hl || highlight)(v);
    ta.style.height = 'auto'; const h = Math.max(opts.minh || 72, ta.scrollHeight);
    ta.style.height = h + 'px'; pre.style.height = h + 'px';
    if (h > BOX_MAX) { w.style.maxHeight = BOX_MAX + 'px'; w.style.overflowY = 'auto'; }
    else { w.style.maxHeight = ''; w.style.overflowY = ''; }
  };
  const paint = () => { if (paintRaf) return; paintRaf = requestAnimationFrame(() => { paintRaf = 0; paintNow(); }); };
  const ins = txt => { ta.setRangeText(txt, ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); };
  ta.addEventListener('input', () => { paint(); onChange(ta.value); });
  ta.addEventListener('keydown', e => { if (e.key === 'Tab') { e.preventDefault(); ins('    '); } else if (e.key === 'Enter' && (e.ctrlKey || e.shiftKey) && opts.onRun) { e.preventDefault(); opts.onRun(); } });
  ta.addEventListener('beforeinput', e => {
    if (e.inputType !== 'insertLineBreak' && e.inputType !== 'insertParagraph') return;
    e.preventDefault(); const v = ta.value, pos = ta.selectionStart; const ls = v.lastIndexOf('\n', pos - 1) + 1; const line = v.slice(ls, pos);
    let ind = /^[ \t]*/.exec(line)[0]; if (/:\s*$/.test(line)) ind += '    '; ins('\n' + ind);
  });
  if (opts.ac) {
    // autocomplete: one debounced pass after typing stops; results go to the bar above the keys, never over the text
    let tm = 0, sig = '', base = null;
    const run = () => { tm = 0; if (!acState.on || document.activeElement !== ta) return setSug(null);
      try { const src = opts.ac(); if (!src) return setSug(null); const sg = src.length + ':' + src.reduce((n, x) => n + String(x).length, 0);
        if (sg !== sig || !base) { base = scan(src); sig = sg; }
        const cur = ta.value.length < 30000 ? scan([ta.value]) : { names: new Set(), types: {}, aliases: {} };
        const info = { names: new Set([...base.names, ...cur.names]), types: { ...base.types, ...cur.types }, aliases: { ...base.aliases, ...cur.aliases } };
        const r = suggest(ta.value, ta.selectionStart, info); setSug(r ? { ta, ...r } : null); } catch (e) { setSug(null); } };
    const sched = () => { if (!acState.on) return; clearTimeout(tm); tm = setTimeout(run, 110); };
    ta.addEventListener('input', sched); ta.addEventListener('focus', () => { sched(); }); ta.addEventListener('click', sched); ta.addEventListener('keyup', e => { if (/^Arrow/.test(e.key)) sched(); });
    ta.addEventListener('blur', () => { clearTimeout(tm); setTimeout(() => { if (!(document.activeElement && document.activeElement.closest && document.activeElement.closest('.ed'))) setSug(null, true); }, 160); });
  }
  ta.addEventListener('focus', () => showKeys(ta)); ta.addEventListener('blur', () => setTimeout(hideKeysIfIdle, 150));
  requestAnimationFrame(paintNow); w.paint = paintNow; w.ta = ta; w.setValue = v => { ta.value = v; paintNow(); };
  return w;
}
let sugEl = null, sugCur = null;
function setSug(r, hide) {
  if (hide) { if (sugEl) sugEl.remove(); sugEl = null; sugCur = null; return; }
  if (!acState.on) { if (sugEl) sugEl.remove(); sugEl = null; sugCur = null; return; }
  if (!sugEl) {
    sugEl = document.createElement('div'); sugEl.className = 'keys pysug'; sugEl.setAttribute('dir', 'ltr');
    sugEl.addEventListener('pointerdown', e => { e.preventDefault(); });
    sugEl.addEventListener('click', e => { const x = e.target.closest('[data-w]'); if (!x || !sugCur) return; const { ta, from } = sugCur, w = x.dataset.w; ta.focus(); ta.setRangeText(w, from, ta.selectionStart, 'end'); ta.dispatchEvent(new Event('input')); });
  }
  sugCur = r; sugEl.innerHTML = r ? r.items.map(w => `<span data-w="${w}">${w}</span>`).join('') : '<i class="mu xs" style="align-self:center;padding:0 4px">&nbsp;</i>'; sugEl.scrollLeft = 0;
  const nav = document.querySelector('.nav'); if (nav && !sugEl.isConnected) nav.parentNode.insertBefore(sugEl, keysEl && keysEl.isConnected ? keysEl : nav);
}
let keysEl = null, keysTa = null;
function showKeys(ta) {
  keysTa = ta;
  if (!keysEl) {
    keysEl = document.createElement('div'); keysEl.className = 'keys pykeys';
    const ks = ['Tab', '(', ')', '[', ']', '{', '}', ':', '"', "'", '=', '#', '_', '.', ','];
    keysEl.innerHTML = ks.map(k => `<span data-k="${k === '"' ? '&quot;' : k}">${k === 'Tab' ? '⇥' : k}</span>`).join('');
    keysEl.addEventListener('pointerdown', e => { e.preventDefault(); });
    keysEl.addEventListener('click', e => { const s = e.target.closest('[data-k]'); if (!s || !keysTa) return; const k = s.dataset.k; const pairs = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'" }; const ta = keysTa; const sel = ta.value.slice(ta.selectionStart, ta.selectionEnd); const txt = k === 'Tab' ? '    ' : pairs[k] && !sel ? k + pairs[k] : k; ta.setRangeText(txt, ta.selectionStart, ta.selectionEnd, 'end'); if (pairs[k] && !sel) ta.selectionStart = ta.selectionEnd = ta.selectionStart - 1; ta.dispatchEvent(new Event('input')); });
  }
  const nav = document.querySelector('.nav'); if (nav && !keysEl.isConnected) nav.parentNode.insertBefore(keysEl, nav);
}
function hideKeysIfIdle() { if (document.activeElement && document.activeElement.closest && document.activeElement.closest('.ed')) return; if (keysEl) keysEl.remove(); keysTa = null; setSug(null, true); }

// ---------- output rendering ----------
export function renderOut(box, outs, opt) {
  // cheap change signature: if nothing changed since the last render, skip the DOM rebuild
  // (a long run calls this on every output chunk; rebuilding a large box each time froze the phone)
  let tl = 0; for (const o of outs || []) tl += o.s.length;
  const last = outs && outs.length ? outs[outs.length - 1] : null;
  const sig = (outs ? outs.length : 0) + ':' + tl + ':' + (last ? last.k + '|' + last.s.slice(-48) : '');
  if (box._sig === sig) return; box._sig = sig;
  box.innerHTML = ''; let errCard = null, errKey = '';
  for (const o of outs || []) {
    if (o.k === 'img') { const i = document.createElement('img'); i.src = 'data:image/png;base64,' + o.s; i.className = 'pyimg'; box.appendChild(i); }
    else if (o.k === 'html') { const d = document.createElement('div'); d.className = 'pyhtml tblw'; d.innerHTML = safeHtml(o.s); box.appendChild(d); }
    else { const d = document.createElement('pre'); d.className = 'pyout mono' + (o.k === 'err' ? ' err' : o.k === 'res' ? ' res' : '') + (_tableLike(o.s) ? ' wide' : '');
      let s = o.s;
      if (false) { const note = document.createElement('div'); note.className = 'mu xs'; note.textContent = 'Long output (' + s.length + ' characters). Showing the end; the full text is kept in memory.'; box.appendChild(note); s = s.slice(-24000); }
      d.textContent = s; box.appendChild(d);
      if (o.k === 'err' && !(opt && opt.noExplain) && /Error|Exception|Traceback/.test(o.s) && !/^Stopped/.test(o.s)) { try { const x = _explainPy(o.s); const c = document.createElement('div'); c.innerHTML = _errBox({ title: x.title, why: x.why, fix: x.fix, line: x.line, ar: _arPy(x.type) }); errCard = c.firstChild; errCard.style.marginTop = '8px'; box.appendChild(errCard); errKey = o.s; } catch (e) { } }
      else if (o.k === 'err' && !(opt && opt.noExplain) && !/^Stopped/.test(o.s)) { const c = document.createElement('div'); c.innerHTML = _errBox({ title: 'Something went wrong', why: o.s }); errCard = c.firstChild; errCard.style.marginTop = '8px'; box.appendChild(errCard); errKey = o.s; } }
  }
  if (errCard && box._lastErr !== errKey) { box._lastErr = errKey; if (!(opt && opt.noReveal)) { setTimeout(() => _reveal(box.querySelector('.errbox')), 150); } }
  if (!errCard) box._lastErr = '';
}
// text that is a table (aligned columns, e.g. print(df)) must scroll sideways instead of wrapping into a mess
const _tableLike = s => { const L = s.slice(0, 20000).split('\n').filter(x => x.length > 40); if (L.length < 3) return false; let n = 0; for (const x of L) if (/\S {2,}\S[\s\S]* {2,}\S/.test(x)) n++; return n >= L.length * 0.6; };
// the console shows text only: turn a table (HTML) into aligned plain text
const _htmlText = h => { try { const d = document.createElement('div'); d.innerHTML = safeHtml(h); const note = (d.querySelector('.dfn') || {}).textContent || ''; const rows = [...d.querySelectorAll('tr')].map(r => [...r.children].map(c => c.textContent.trim())); const w = []; rows.forEach(r => r.forEach((c, i) => { w[i] = Math.max(w[i] || 0, Math.min(c.length, 40)); })); return (note ? note + '\n' : '') + rows.map(r => r.map((c, i) => c.padEnd(w[i])).join('  ')).join('\n'); } catch (e) { return String(h).replace(/<[^>]+>/g, ' '); } };
// throttle streaming re-renders to about 10/s; call .flush() for the final state.
export function throttledRender(box, outs, opt) {
  let t = null, pend = false;
  const go = () => { t = null; if (pend) { pend = false; renderOut(box, outs, opt); } };
  const f = () => { if (t) { pend = true; return; } renderOut(box, outs, opt); t = setTimeout(go, 100); };
  f.flush = () => { if (t) { clearTimeout(t); t = null; } pend = false; renderOut(box, outs, opt); };
  return f;
}
// flood guard: a runaway print loop used to grow one string without bound and re-render it on
// every chunk until the WebView froze. Cap a stream at OUT_CAP chars: keep the first and last
// OUT_HALF, roll the tail, and report how many middle characters were dropped.
const OUT_CAP = 250000, OUT_HALF = 125000;
const rebuildOut = o => { o.s = o.head + '\n\u2026 (middle of the output trimmed: ' + o.cut + ' characters not shown) \u2026\n' + o.tail; };
export function pushText(outs, s, isErr) {
  const k = isErr ? 'err' : 'out'; let l = outs[outs.length - 1];
  if (!l || l.k !== k) { l = { k, s: '' }; outs.push(l); }
  if (l.head != null) { const m = l.tail + s; if (m.length > OUT_HALF) l.cut += m.length - OUT_HALF; l.tail = m.slice(-OUT_HALF); rebuildOut(l); return; }
  l.s += s;
  if (l.s.length > OUT_CAP) { l.head = l.s.slice(0, OUT_HALF); l.tail = l.s.slice(-OUT_HALF); l.cut = l.s.length - OUT_CAP; rebuildOut(l); }
}
async function loadBins(ctx, pr) { const b = {}; for (const n of pr.bins || []) { const v = await ctx.kv().get('pyb:' + pr.id + ':' + n); if (v) b[n] = v; } return b; }
async function applySync(ctx, pr, out) {
  if (!out) return;
  const known = new Set(Object.keys(pr.files)); pr.files = out.text; if (!pr.main || !(pr.main in pr.files)) pr.main = Object.keys(pr.files).find(n => n.endsWith('.py')) || pr.main;
  const bn = [];
  for (const [n, v] of Object.entries(out.bins)) { if (v) { await ctx.kv().set('pyb:' + pr.id + ':' + n, v); bn.push(n); } }
  for (const n of pr.bins || []) if (!bn.includes(n) && !(n in out.bins)) await ctx.kv().del('pyb:' + pr.id + ':' + n);
  pr.bins = bn; ctx.save();
}
function execOpts(ctx, extra) { const p = S(ctx); return { ...extra, stdin: p.stdin || '', sync: true }; }
async function runCode(ctx, code, outs, onUpdate) {
  const pr = curProj(ctx); const bins = await loadBins(ctx, pr);
  const r = await pyRun(execOpts(ctx, { mode: 'cell', code, files: pr.files, bins }), { onOut: (s, e) => { pushText(outs, s, e); onUpdate(); } });
  if (r.err) outs.push({ k: 'err', s: r.err });
  if (r.res) outs.push({ k: r.res[0] === 'html' ? 'html' : 'res', s: r.res[1] });
  const fg = r.figs || []; for (const f of fg.slice(0, 24)) outs.push({ k: 'img', s: f });
  if (fg.length > 24) outs.push({ k: 'out', s: '[figures trimmed: showing 24 of ' + fg.length + ']' });
  await applySync(ctx, pr, r.out); onUpdate(); return r;
}
const keepOut = outs => (outs || []).filter(o => o.k !== 'img').map(o => (o.k === 'html' && o.s.length > 60000) ? { k: 'out', s: '(A large table was shown here. It is not saved with the notebook, run the cell again to see it.)' } : { k: o.k, s: o.s.length > 20000 && o.k !== 'html' ? o.s.slice(0, 20000) + '\n…(trimmed)' : o.s });
// slow-start watchdog: a stuck 'loading' state otherwise shows 'Starting Python…' forever.
let _loadSince = 0;
export function slowLoadHint(s, now, limitMs = 45000) {
  if (s.st === 'loading' && !s.fatal) { if (!_loadSince) _loadSince = now; return now - _loadSince >= limitMs ? 'Still starting. This is longer than usual - check free space, then tap Retry.' : null; }
  _loadSince = 0; return null;
}
function statusText(s) {
  if (s.fatal) return 'Python failed to start: ' + s.fatal;
  return { off: 'Python is off (starts when you run)', loading: 'Starting Python… (first start 5-20 s)', 'loading-pkgs': 'Loading libraries…', ready: 'Python ready' + (s.info ? ' · ' + s.info.python : '') + (s.mode === 'main' ? ' · compatibility mode (Stop unavailable)' : ''), busy: 'Running…' }[s.st] || s.st;
}

// ---------- diagnostics ----------
function pyDiagText(ctx) {
  const B = ctx.B || {}; const L = []; const st = pyState();
  L.push('DataLab Python diagnostics', 'state: ' + st.st + (st.fatal ? ' | fatal: ' + st.fatal : '') + ' | mode: ' + (st.mode || '?') + (st.info ? ' | ' + st.info.python : ''));
  L.push('--- Python worker log ---', pyDiag() || '(no startup error recorded in this session)');
  L.push('device: ' + navigator.userAgent, 'memory GB (approx): ' + (navigator.deviceMemory || '?') + ' | cores: ' + (navigator.hardwareConcurrency || '?') + ' | worker: ' + (typeof Worker !== 'undefined'));
  try { const have = {}; (B.pyList ? B.pyList() : []).forEach(x => { const k = x.lastIndexOf(':'); have[x.slice(0, k)] = +x.slice(k + 1); });
    const miss = PY_FILES.filter(f => have[f.name] !== f.size);
    L.push('--- installed Python files (size check against the pinned list) ---', 'pack complete: ' + (miss.length === 0) + ' (' + (PY_FILES.length - miss.length) + ' of ' + PY_FILES.length + ' ok)');
    for (const f of PY_FILES) if (have[f.name] !== f.size) L.push((have[f.name] === f.size ? 'ok      ' : (f.name in have ? 'BAD SIZE ' + have[f.name] + '/' + f.size + ' ' : 'MISSING ')) + ' ' + f.name);
    L.push('pyodide-lock.json: ' + (('pyodide-lock.json' in have) ? have['pyodide-lock.json'] + ' bytes (downloaded)' : 'app copy'));
  } catch (e) { L.push('file list failed: ' + e.message); }
  return L.join('\n');
}
function pyDiagSheet(ctx) {
  let txt = pyDiagText(ctx);
  ctx.sheet(`<div class="h2">Python log</div><pre class="pydiag mono">${ctx.esc(txt)}</pre><div class="row" style="flex-wrap:wrap"><span class="btn sm" id="pd-cp">Copy</span><span class="btn sm ghost" id="pd-retry">Retry start</span><span class="btn sm ghost" id="pd-fix">Re-download Python files</span></div>`, (root, close) => {
    (async () => { const pre = root.querySelector('.pydiag'); const out = ['--- runtime file SHA-256 (as the WebView reads them) ---'];
      for (const n of ['python_stdlib.zip', 'pyodide.asm.js', 'pyodide.asm.wasm']) { const f = PY_FILES.find(x => x.name === n); if (!f) continue;
        try { const r = await fetch(new URL('../vendor/pyodide/' + n, import.meta.url).href); const b = await r.arrayBuffer(); const h = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', b))).map(x => x.toString(16).padStart(2, '0')).join('');
          out.push((h === f.sha ? 'hash ok  ' : 'HASH BAD ') + n + ' HTTP ' + r.status + ' ' + b.byteLength + ' bytes'); } catch (e) { out.push('hash fail ' + n + ': ' + (e && e.message || e)); } }
      txt += '\n' + out.join('\n'); if (pre) pre.textContent = txt; })();
    root.querySelector('#pd-cp').onclick = () => { try { ctx.B.copy('Python log', txt); } catch (e) { } try { navigator.clipboard.writeText(txt); } catch (e) { } ctx.toast('Copied'); };
    root.querySelector('#pd-retry').onclick = () => { close(); pyRetry(); ctx.toast('Starting Python again…'); };
    root.querySelector('#pd-fix').onclick = async () => { if (!confirm('Delete the downloaded Python files and download them again (about 59 MB)?')) return; close(); try { ctx.B.pyDelete(); pyStop(); const { ensurePack } = await import('./pyrun.js'); await ensurePack(); pyRetry(); } catch (e) { } };
  });
}
// ---------- main view ----------
export const PYSTAT_HTML = `<div class="pystat" id="py-stat"><i></i><span></span><b id="py-stop" style="display:none">Stop</b><b id="py-retry" class="pybtn" style="display:none">Retry</b><b id="py-diag" class="pybtn" style="font-size:11px;padding:3px 9px;opacity:.85;color:var(--mu);border-color:var(--line)">Log</b></div>`;
export function wirePyStat(ctx, el) {
  const upd = s => { const e = el.querySelector('#py-stat'); if (!e || !e.isConnected) return; e.className = 'pystat ' + (s.fatal ? 'bad' : s.st); e.querySelector('span').textContent = statusText(s); e.querySelector('#py-stop').style.display = (s.st === 'busy' || s.st === 'loading-pkgs') ? '' : 'none'; e.querySelector('#py-retry').style.display = s.fatal ? '' : 'none'; };
  upd(pyState()); const off = onPyState(s => { if (!el.isConnected) return off(); upd(s); });
  const wd = setInterval(() => { if (!el.isConnected) { clearInterval(wd); return; } const h = slowLoadHint(pyState(), Date.now()); if (!h) return; const e = el.querySelector('#py-stat'); if (!e || !e.isConnected) return; e.querySelector('span').textContent = statusText(pyState()) + ' ' + h; e.querySelector('#py-retry').style.display = ''; }, 5000);
  el.querySelector('#py-retry').onclick = () => { pyRetry(); ctx.toast('Starting Python again…'); };
  el.querySelector('#py-diag').onclick = () => pyDiagSheet(ctx);
  el.querySelector('#py-stop').onclick = () => { ui.stopFlag = true; pyStop(); ctx.toast('Stopped. Python restarts on the next run (variables cleared).'); };
}
export function renderPython(ctx, el) {
  const { t, esc, ic } = ctx; S(ctx);
  el.innerHTML = `<div class="top" style="--c:var(--nb)"><h1>Python</h1><span class="chip badge-real">${esc(t('real'))} · Python 3.12</span></div>
  <div style="padding:0 16px 8px"><div class="seg" id="py-seg">${[['nb', 'Notebook'], ['files', 'Files'], ['con', 'Console'], ['term', 'Terminal'], ['dr', 'Drills'], ['pip', 'Packages'], ['tx', 'Termux']].map(([k, n]) => `<span data-v="${k}" class="${ui.seg === k ? 'on' : ''}" style="--c:var(--nb)">${n}</span>`).join('')}</div></div>
  ${PYSTAT_HTML}
  <div class="content" id="py-body" style="--c:var(--nb)"></div>`;
  const body = el.querySelector('#py-body');
  wirePyStat(ctx, el);
  el.querySelectorAll('#py-seg span').forEach(s => s.onclick = () => { ui.seg = s.dataset.v; hideKeysIfIdle(); ctx.shell(); });
  hideKeysIfIdle();
  if (ui.seg === 'nb') viewNb(ctx, body); else if (ui.seg === 'files') viewFiles(ctx, body); else if (ui.seg === 'con') viewCon(ctx, body); else if (ui.seg === 'term') viewTerm(ctx, body, { pr: () => curProj(ctx), loadBins: () => loadBins(ctx, curProj(ctx)), applySync: out => applySync(ctx, curProj(ctx), out), execOpts: o => execOpts(ctx, o), open: f => { S(ctx).file = f; ui.seg = 'files'; ctx.shell(); } }); else if (ui.seg === 'dr') viewDrills(ctx, body); else if (ui.seg === 'pip') viewPip(ctx, body); else { el.querySelector('.pystat').style.display = 'none'; renderNotebook(ctx, body); const h = el.querySelector('.top h1'); }
}

// ---------- Notebook ----------
export function viewNb(ctx, body, opts = {}) {
  const { esc, ic } = ctx; const nb = opts.nb || curNb(ctx);
  body.innerHTML = `<div class="card sec" style="padding:12px"><div class="row"><div class="grow" id="nb-name" style="cursor:pointer"><b>${esc(nb.name)}</b> <span class="mu xs">· project ${esc(curProj(ctx).name)}</span></div><span class="iconbtn" id="nb-menu" style="width:36px;height:36px">${ic('edit')}</span></div>
  <div class="row" style="flex-wrap:wrap"><span class="btn sm" id="nb-all">${ic('run')}Run all</span><span class="btn sm ghost" id="nb-restart">${ic('reset')}Restart</span><span class="btn sm ghost" id="nb-addc">${ic('plus')}Code</span><span class="btn sm ghost" id="nb-addm">${ic('plus')}Markdown</span></div></div><div id="nb-cells" style="display:flex;flex-direction:column;gap:12px"></div>
  <div class="mu xs" style="line-height:1.6;padding-bottom:8px">REAL Python 3.12 (Pyodide) running offline in a background thread. Not included: pip install, internet from Python, threads. Stop restarts Python. Figures and rich tables are not kept after closing the app; text output is.</div>`;
  const cellsEl = body.querySelector('#nb-cells');
  const cellEl = c => {
    const d = document.createElement('div'); d.className = 'cell card'; d.dataset.id = c.id; const idx = nb.cells.indexOf(c);
    d.innerHTML = `<div class="row cellh"><span class="chip" style="white-space:nowrap;--c:${c.k === 'code' ? 'var(--nb)' : 'var(--data)'}">${c.k === 'code' ? 'Code' : 'Markdown'} ${idx + 1}</span><span class="grow"></span>${c.k === 'md' ? '<span class="btn sm ghost cedit" style="min-height:34px;padding:0 10px">Edit</span>' : ''}<span class="iconbtn cplay" title="Run" style="width:38px;height:38px;color:var(--nb)">${ic('run')}</span><span class="iconbtn cnext" title="Run and go to next cell" style="width:38px;height:38px;color:var(--nb)">${ic('down')}</span><span class="iconbtn cdel" title="Delete cell" style="width:38px;height:38px;color:#f87171">${ic('trash')}</span><span class="iconbtn cmenu" title="More" style="width:38px;height:38px">${ic('edit')}</span></div><div class="cbody"></div><div class="cout"></div>`;
    const cb = d.querySelector('.cbody'), co = d.querySelector('.cout');
    if (c.k === 'code') {
      c.outs = c.outs || (c.out || []);
      const ed = makeEditor(c.src, v => { c.src = v; ctx.save(); }, { onRun: () => runAdv(c, d), ac: () => nb.cells.filter(x => x !== c && x.k === 'code').map(x => x.src) }); cb.appendChild(ed); renderOut(co, c.outs, { noReveal: true });
      d.querySelector('.cplay').onclick = () => runCell(c, d); d.querySelector('.cnext').onclick = () => runAdv(c, d);
    } else {
      let last = 0, editing = false;
      const ce = d.querySelector('.cedit'), pl = d.querySelector('.cplay');
      const show = () => { editing = false; if (ce) ce.style.display = ''; cb.innerHTML = c.src.trim() ? `<div class="mdv mdc">${mdFull(c.src)}</div>` : '<div class="mdv"><span class="mu">Empty Markdown cell. Double tap or press Edit to write.</span></div>'; mdAfter(cb);
        const v = cb.firstChild;
        v.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a.mdl'); if (a) { e.preventDefault(); try { ctx.B.url(a.dataset.href); } catch (x) { } return; } const t = Date.now(); if (t - last < 420) { last = 0; edit(); } else last = t; });
        v.addEventListener('dblclick', e => { if (!(e.target.closest && e.target.closest('a.mdl'))) edit(); }); };
      const edit = () => { if (editing) return; editing = true; if (ce) ce.style.display = 'none'; cb.innerHTML = ''; const ed = makeEditor(c.src, v => { c.src = v; ctx.save(); }, { minh: 90, onRun: () => runAdv(c, d) }); cb.appendChild(ed); const hn = document.createElement('div'); hn.className = 'mu xs'; hn.style.margin = '4px 2px 0'; hn.textContent = 'Markdown: press Run (play) to show it. Edit again with double tap or Edit.'; cb.appendChild(hn); ed.ta.focus(); };
      d._md = { show, edit, isEditing: () => editing };
      if (ce) ce.onclick = edit; pl.onclick = () => show(); d.querySelector('.cnext').onclick = () => runAdv(c, d);
      if (c.src.trim()) show(); else edit();
    }
    d.querySelector('.cmenu').onclick = () => cellMenu(c, d);
    d.querySelector('.cdel').onclick = () => delCell(c);
    return d;
  };
  const mkCell = k => ({ id: uid('c'), k, src: '', out: [] });
  const focusCell = c => { const l = cellsEl.querySelector(`[data-id="${c.id}"]`); if (!l) return; l.scrollIntoView({ block: 'center', behavior: 'smooth' }); const ta = l.querySelector('textarea'); if (ta) ta.focus(); else if (l._md) l._md.edit(); };
  const insertAt = (idx, k) => { const c = mkCell(k); nb.cells.splice(idx, 0, c); ctx.save(); paintAll(); setTimeout(() => focusCell(c), 60); };
  const delCell = c => { const i = nb.cells.indexOf(c); if (i < 0) return; if ((c.src || '').trim() && !confirm('Delete this cell?')) return; nb.cells.splice(i, 1); if (!nb.cells.length) nb.cells.push(mkCell('code')); ctx.save(); paintAll(); ctx.toast('Cell deleted'); };
  const barEl = idx => { const b = document.createElement('div'); b.className = 'cadd'; b.innerHTML = `<i></i><span class="cab" data-k="code">${ic('plus')}Code</span><span class="cab" data-k="md">${ic('plus')}Markdown</span><i></i>`; b.querySelectorAll('.cab').forEach(x => x.onclick = () => insertAt(idx, x.dataset.k)); return b; };
  const paintAll = () => { cellsEl.innerHTML = ''; cellsEl.appendChild(barEl(0)); nb.cells.forEach((c, i) => { cellsEl.appendChild(cellEl(c)); cellsEl.appendChild(barEl(i + 1)); }); };
  async function runAdv(c, d) {
    await runCell(c, d);
    const i = nb.cells.indexOf(c); if (i < 0) return;
    let n = nb.cells[i + 1]; if (!n) { n = mkCell('code'); nb.cells.push(n); ctx.save(); paintAll(); }
    setTimeout(() => focusCell(n), 60);
  }
  paintAll();
  async function runCell(c, d) {
    if (c.k === 'md') { if (d._md) d._md.show(); return; }
    if (ui.busyCell) { ctx.toast('Another cell is still running'); return; }
    ui.busyCell = c.id; ui.stopFlag = false; const outs = []; c.outs = outs; const co = d.querySelector('.cout'); d.classList.add('running');
    const upd = throttledRender(co, outs);
    try { await runCode(ctx, c.src, outs, upd); } catch (e) { if (e && e.stopped) outs.push({ k: 'err', s: 'Stopped.' }); else outs.push({ k: 'err', s: String(e && e.message || e) }); }
    c.out = keepOut(outs); upd.flush(); d.classList.remove('running'); ui.busyCell = null; ctx.save();
  }
  const runAll = async () => {
    if (ui.busyCell || ui.runningAll) { ctx.toast('Already running'); return; }
    ui.stopFlag = false; ui.runningAll = true;
    for (const c of nb.cells) { if (ui.stopFlag) break; if (c.k !== 'code') continue; const d = cellsEl.querySelector(`[data-id="${c.id}"]`); if (!d) break; await runCell(c, d); if (c.outs.some(o => o.k === 'err')) break; }
    ui.runningAll = false;
  };
  body.querySelector('#nb-all').onclick = runAll;
  body.querySelector('#nb-restart').onclick = () => { pyStop(); ctx.toast('Python restarted. Variables cleared.'); };
  const add = k => insertAt(nb.cells.length, k);
  body.querySelector('#nb-addc').onclick = () => add('code'); body.querySelector('#nb-addm').onclick = () => add('md');
  function cellMenu(c, d) {
    const i = nb.cells.indexOf(c);
    ctx.sheet(`<div class="h2">Cell ${i + 1}</div><div class="row" style="flex-wrap:wrap"><span class="btn sm ghost" data-m="up">${ic('up')}Move up</span><span class="btn sm ghost" data-m="down">${ic('down')}Move down</span><span class="btn sm ghost" data-m="dupe">Duplicate</span><span class="btn sm ghost" data-m="type">Make ${c.k === 'code' ? 'Markdown' : 'Code'}</span><span class="btn sm ghost" data-m="clear">Clear output</span>${c.k === 'code' ? '<span class="btn sm ghost" data-m="trace">Step through</span>' : ''}<span class="btn sm ghost" data-m="above">Add code above</span><span class="btn sm ghost" data-m="below">Add code below</span><span class="btn sm danger" data-m="del">${ic('trash')}Delete</span></div>`, (root, close) => {
      root.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {
        const m = b.dataset.m, a = nb.cells;
        if (m === 'trace') { close(); const co = d.querySelector('.cout'); co.innerHTML = '<div class="trm sm"></div><div class="trb"></div>'; traceInto(ctx, c.src, co.querySelector('.trb'), co.querySelector('.trm'), { files: curProj(ctx).files }); return; }
        if (m === 'up' && i > 0) [a[i - 1], a[i]] = [a[i], a[i - 1]]; else if (m === 'down' && i < a.length - 1) [a[i + 1], a[i]] = [a[i], a[i + 1]];
        else if (m === 'dupe') a.splice(i + 1, 0, { id: uid('c'), k: c.k, src: c.src, out: [] });
        else if (m === 'type') { c.k = c.k === 'code' ? 'md' : 'code'; c.out = []; c.outs = []; ctx.toast('Converted to ' + (c.k === 'md' ? 'Markdown' : 'Code') + '. Text kept.'); }
        else if (m === 'clear') { c.out = []; c.outs = []; }
        else if (m === 'above') a.splice(i, 0, { id: uid('c'), k: 'code', src: '', out: [] }); else if (m === 'below') a.splice(i + 1, 0, { id: uid('c'), k: 'code', src: '', out: [] });
        else if (m === 'del') { if (!confirm('Delete this cell?')) return; a.splice(i, 1); }
        ctx.save(); close(); paintAll();
      });
    });
  }
  const nbMenu = () => {
    const p = S(ctx);
    ctx.sheet(`<div class="h2">Notebooks</div>${p.nbs.map(n => `<div class="card row" style="padding:10px" data-open="${n.id}"><div class="grow sm"><b>${esc(n.name)}</b><div class="mu xs">${n.cells.length} cells</div></div>${n.id === nb.id ? '<span class="chip okc">open</span>' : ''}</div>`).join('')}
    <div class="row" style="flex-wrap:wrap"><span class="btn sm" data-a="new">${ic('plus')}New notebook</span><span class="btn sm ghost" data-a="ren">Rename</span><span class="btn sm ghost" data-a="imp">${ic('import')}Import .ipynb</span><span class="btn sm ghost" data-a="exp">${ic('download')}Export .ipynb</span><span class="btn sm danger" data-a="del">${ic('trash')}Delete</span></div>
    <div class="h2">Project (files the notebook can read)</div><div class="row" style="flex-wrap:wrap">${p.projs.map(x => `<span class="chip" data-proj="${x.id}" style="--c:${x.id === p.proj ? 'var(--nb)' : 'var(--mu)'};cursor:pointer">${esc(x.name)}</span>`).join('')}</div>`, (root, close) => {
      root.querySelectorAll('[data-open]').forEach(b => b.onclick = () => { p.nb = b.dataset.open; ctx.save(); close(); ctx.shell(); });
      root.querySelectorAll('[data-proj]').forEach(b => b.onclick = () => { p.proj = b.dataset.proj; ctx.save(); close(); ctx.shell(); });
      root.querySelector('[data-a=new]').onclick = async () => { const n = await askText('Notebook name', 'Untitled'); if (!n) return; const x = { id: uid('nb'), name: n, cells: [{ id: uid('c'), k: 'code', src: '', out: [] }] }; p.nbs.push(x); p.nb = x.id; ctx.save(); close(); ctx.shell(); };
      root.querySelector('[data-a=ren]').onclick = async () => { const n = await askText('Name', nb.name); if (n) { nb.name = n; ctx.save(); close(); ctx.shell(); } };
      root.querySelector('[data-a=del]').onclick = () => { if (p.nbs.length < 2) return ctx.toast('Keep at least one notebook'); if (!confirm('Delete notebook "' + nb.name + '"?')) return; p.nbs = p.nbs.filter(x => x !== nb); p.nb = p.nbs[0].id; ctx.save(); close(); ctx.shell(); };
      root.querySelector('[data-a=exp]').onclick = () => { close(); ctx.B.exportFile(nb.name.replace(/[^\w.-]+/g, '_') + '.ipynb', 'application/json', toIpynb(nb)); };
      root.querySelector('[data-a=imp]').onclick = () => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.ipynb,application/json'; i.onchange = async () => { try { const x = fromIpynb(await i.files[0].text(), i.files[0].name.replace(/\.ipynb$/, '')); p.nbs.push(x); p.nb = x.id; ctx.save(); close(); ctx.shell(); if (x._dropped) ctx.toast('Big file: imported the first 500 cells (' + x._dropped + ' left out)'); } catch (e) { ctx.toast('Import failed: ' + e.message); } }; i.click(); };
    });
  };
  const menuFn = opts.menu || nbMenu;
  body.querySelector('#nb-menu').onclick = menuFn; body.querySelector('#nb-name').onclick = menuFn;
}
export function toIpynb(nb) {
  const src = s => { const l = String(s).split('\n'); return l.map((x, i) => i < l.length - 1 ? x + '\n' : x); };
  return JSON.stringify({ nbformat: 4, nbformat_minor: 5, metadata: { kernelspec: { name: 'python3', display_name: 'Python 3', language: 'python' }, language_info: { name: 'python' } }, cells: nb.cells.map(c => c.k === 'md' ? { cell_type: 'markdown', metadata: {}, source: src(c.src) } : { cell_type: 'code', metadata: {}, execution_count: null, source: src(c.src), outputs: (c.out || []).map(o => o.k === 'out' || o.k === 'err' ? { output_type: 'stream', name: o.k === 'err' ? 'stderr' : 'stdout', text: src(o.s) } : { output_type: 'execute_result', execution_count: null, metadata: {}, data: { 'text/plain': src(o.s) } }) }) }, null, 1);
}
export function fromIpynb(text, name) {
  const j = JSON.parse(text); if (!j.cells || !Array.isArray(j.cells)) throw new Error('Not a notebook file');
  const j2s = s => Array.isArray(s) ? s.join('') : String(s || '');
  // cap the cell count: every cell is a live editor, and a several-hundred-cell
  // notebook would otherwise open hundreds of editors at once and freeze the phone
  const MAXC = 500;
  const all = j.cells.filter(c => c && (c.cell_type === 'code' || c.cell_type === 'markdown' || c.cell_type === 'raw'));
  // text outputs (stream, text/plain results, errors) come along; images and HTML are skipped
  const CAP = 20000, clip = x => { x = String(x || ''); return x.length > CAP ? x.slice(0, CAP) + '\n… (cut, ' + (x.length - CAP) + ' more characters)' : x; };
  const outsOf = c => c.cell_type !== 'code' || !Array.isArray(c.outputs) ? [] : c.outputs.slice(0, 50).map(o => {
    if (!o) return null;
    if (o.output_type === 'stream') return { k: o.name === 'stderr' ? 'err' : 'out', s: clip(j2s(o.text)) };
    if (o.output_type === 'error') return { k: 'err', s: clip((o.ename || 'Error') + ': ' + (o.evalue || '') + '\n' + (Array.isArray(o.traceback) ? o.traceback.join('\n').replace(/\u001b\[[0-9;]*m/g, '') : '')) };
    const d = o.data && o.data['text/plain']; return d ? { k: 'res', s: clip(j2s(d)) } : null;
  }).filter(Boolean);
  const cells = all.slice(0, MAXC).map(c => ({ id: uid('c'), k: c.cell_type === 'code' ? 'code' : 'md', src: j2s(c.source), out: outsOf(c) }));
  if (!cells.length) cells.push({ id: uid('c'), k: 'code', src: '', out: [] });
  const nb = { id: uid('nb'), name: name || 'Imported', cells };
  if (all.length > MAXC) nb._dropped = all.length - MAXC;
  return nb;
}

// ---------- Files / projects ----------
function viewFiles(ctx, body) {
  const { esc, ic } = ctx; const p = S(ctx); const pr = curProj(ctx);
  if (!p.file || !(p.file in pr.files) && !(pr.bins || []).includes(p.file)) p.file = pr.main in pr.files ? pr.main : Object.keys(pr.files)[0];
  const names = [...Object.keys(pr.files).filter(n => n.split('/').pop() !== '.keep').sort(), ...(pr.bins || [])];
  body.innerHTML = `<div class="card sec" style="padding:12px"><div class="row"><div class="grow" id="pf-proj" style="cursor:pointer"><b>${esc(pr.name)}</b> <span class="mu xs">· ${names.length} files</span></div><span class="iconbtn" id="pf-menu" style="width:36px;height:36px">${ic('edit')}</span></div>
  <div class="chips" id="pf-files">${names.map(n => `<span class="chip" data-f="${esc(n)}" style="--c:${n === p.file ? 'var(--nb)' : 'var(--mu)'}">${n === pr.main ? '★ ' : ''}${esc(n)}</span>`).join('')}<span class="chip" id="pf-add" style="--c:var(--lx)">${ic('plus')}new</span><span class="chip" id="pf-dir" style="--c:var(--lx)">${ic('plus')}folder</span><span class="chip" id="pf-snip" style="--c:var(--nb)">${ic('bolt')}snippets</span></div></div>
  <div id="pf-ed"></div>
  <div class="row" style="flex-wrap:wrap"><span class="btn" id="pf-run">${ic('run')}Run ${esc(pr.main || '')}</span><span class="btn sm ghost" id="pf-runcur">Run this file</span><span class="btn sm ghost" id="pf-trace">Step through</span><span class="btn sm ghost" id="pf-fm">${ic('edit')}File</span>${/\.(json|ya?ml)$/i.test(p.file || '') ? `<span class="btn sm" id="pf-chk" style="--c:var(--lx)">${ic('check')}Check</span>${/\.json$/i.test(p.file) ? '<span class="btn sm ghost" id="pf-fmt">Format</span>' : ''}` : ''}</div>
  <div class="card sec" style="padding:12px"><div class="lbl">Input for input() calls (one line each)</div><textarea class="inp mono" id="pf-stdin" rows="2" style="--c:var(--nb)">${esc(p.stdin || '')}</textarea></div>
  <div id="pf-tmsg" class="sm"></div><div id="pf-trace-box"></div><div id="pf-out"></div>
  <div class="mu xs" style="line-height:1.6">Files live in the app and in your backups (text files; binary data files stay on the phone only). Notebook cells and the Console run in this project's folder, so <code>open("data.csv")</code> and <code>import helpers</code> work everywhere.</div>`;
  const edBox = body.querySelector('#pf-ed'), outBox = body.querySelector('#pf-out');
  if (p.file in pr.files) edBox.appendChild(makeEditor(pr.files[p.file], v => { pr.files[p.file] = v; ctx.save(); }, { minh: 200, ac: () => /\.py$/.test(p.file) ? Object.entries(pr.files).filter(([k]) => k !== p.file && /\.py$/.test(k)).map(([, v]) => v) : null }));
  else edBox.innerHTML = `<div class="card mu sm">${esc(p.file || '')} is a binary data file (${'imported'}). It is available to Python but cannot be edited here.</div>`;
  body.querySelector('#pf-trace').onclick = async () => { if (!(p.file in pr.files)) return ctx.toast('Pick a .py file'); const bins = await loadBins(ctx, pr); traceInto(ctx, pr.files[p.file], body.querySelector('#pf-trace-box'), body.querySelector('#pf-tmsg'), { files: pr.files, bins, stdin: p.stdin || '' }); };
  { const chk = body.querySelector('#pf-chk'), tm = body.querySelector('#pf-tmsg'); const isJ = /\.json$/i.test(p.file || '');
    if (chk) chk.onclick = () => { const txt = pr.files[p.file] || ''; const r = isJ ? checkJson(txt) : checkYaml(txt); tm.innerHTML = r.ok ? `<span class="okc">${isJ ? 'Valid JSON.' : 'Valid YAML (common subset checked: maps, lists, quotes, comments, block text).'}</span>` : `<span class="err">${isJ ? 'Invalid JSON' : 'Invalid YAML'}: ${esc(r.msg)}</span>`; };
    const fm = body.querySelector('#pf-fmt'); if (fm) fm.onclick = () => { const r = checkJson(pr.files[p.file] || ''); if (!r.ok) { tm.innerHTML = `<span class="err">Invalid JSON: ${esc(r.msg)}</span>`; return; } pr.files[p.file] = JSON.stringify(JSON.parse(pr.files[p.file]), null, 2) + '\n'; ctx.save(); ctx.shell(); }; }
  body.querySelector('#pf-stdin').oninput = e => { p.stdin = e.target.value; ctx.save(); };
  body.querySelectorAll('[data-f]').forEach(c => c.onclick = () => { p.file = c.dataset.f; ctx.shell(); });
  body.querySelector('#pf-snip').onclick = () => ctx.sheet(`<div class="h2">Snippets</div><div class="mu xs" style="margin-bottom:8px">Tap one to add it to the end of ${esc(p.file || 'the current file')}.</div>${SNIPPETS.map((x, i) => `<div class="card" data-sn="${i}" style="padding:10px;margin-bottom:8px;cursor:pointer"><b class="sm">${esc(x[0])}</b></div>`).join('')}`, (root, close) => {
    root.querySelectorAll('[data-sn]').forEach(c => c.onclick = () => { if (!(p.file in pr.files)) { ctx.toast('Open a text file first'); return; } const cur = pr.files[p.file] || ''; pr.files[p.file] = cur + (cur && !cur.endsWith('\n') ? '\n' : '') + (cur ? '\n' : '') + SNIPPETS[+c.dataset.sn][1]; ctx.save(); close(); ctx.shell(); });
  });
  body.querySelector('#pf-dir').onclick = async () => { let n = await askText('New folder name (like data or src/utils)', 'data'); if (!n) return; n = n.trim().replace(/^\/+|\/+$/g, ''); if (!n) return; pr.files[n + '/.keep'] = ''; ctx.save(); ctx.toast('Folder created: ' + n + '/ (new files: type ' + n + '/name.py)'); ctx.shell(); };
  body.querySelector('#pf-add').onclick = async () => { let n = await askText('New file name (like utils.py or notes/data.csv)', 'new.py'); if (!n) return; n = n.trim().replace(/^\/+/, ''); if (!n || n in pr.files) return ctx.toast('Name is empty or exists'); pr.files[n] = n.endsWith('.py') ? '' : ''; p.file = n; ctx.save(); ctx.shell(); };
  const run = async path => {
    if (!path || !(path in pr.files)) return ctx.toast('Pick a .py file to run');
    if (ui.busyCell) return ctx.toast('Something is still running'); ui.busyCell = 'file'; const outs = []; const upd = throttledRender(outBox, outs); outBox.innerHTML = '<div class="mu sm">Running…</div>';
    try {
      const bins = await loadBins(ctx, pr);
      const r = await pyRun(execOpts(ctx, { mode: 'file', path, files: pr.files, bins, code: '' }), { onOut: (s, e) => { pushText(outs, s, e); upd(); } });
      if (r.err) outs.push({ k: 'err', s: r.err }); for (const f of r.figs || []) outs.push({ k: 'img', s: f }); if (!outs.length) outs.push({ k: 'out', s: '(finished, no output)' });
      const before = Object.keys(pr.files).length; await applySync(ctx, pr, r.out); if (Object.keys(pr.files).length !== before) { ui.busyCell = null; return ctx.shell(); }
    } catch (e) { outs.push({ k: 'err', s: e && e.stopped ? 'Stopped.' : String(e && e.message || e) }); }
    ui.busyCell = null; upd.flush();
  };
  body.querySelector('#pf-run').onclick = () => run(pr.main); body.querySelector('#pf-runcur').onclick = () => run(p.file);
  body.querySelector('#pf-fm').onclick = () => ctx.sheet(`<div class="h2">${esc(p.file || '')}</div><div class="row" style="flex-wrap:wrap"><span class="btn sm ghost" data-a="main">★ Set as main</span><span class="btn sm ghost" data-a="ren">Rename</span><span class="btn sm ghost" data-a="exp">${ic('download')}Export</span><span class="btn sm danger" data-a="del">${ic('trash')}Delete</span></div>`, (root, close) => {
    const bin = (pr.bins || []).includes(p.file);
    root.querySelector('[data-a=main]').onclick = () => { if (bin) return; pr.main = p.file; ctx.save(); close(); ctx.shell(); };
    root.querySelector('[data-a=ren]').onclick = async () => { const n = await askText('New name', p.file); if (!n || n === p.file) return; if (bin) { const v = await ctx.kv().get('pyb:' + pr.id + ':' + p.file); await ctx.kv().set('pyb:' + pr.id + ':' + n, v); await ctx.kv().del('pyb:' + pr.id + ':' + p.file); pr.bins = pr.bins.map(x => x === p.file ? n : x); } else { pr.files[n] = pr.files[p.file]; delete pr.files[p.file]; if (pr.main === p.file) pr.main = n; } p.file = n; ctx.save(); close(); ctx.shell(); };
    root.querySelector('[data-a=exp]').onclick = async () => { close(); if (bin) { const v = await ctx.kv().get('pyb:' + pr.id + ':' + p.file); ctx.B.exportFile(p.file.split('/').pop(), 'application/octet-stream', Uint8Array.from(atob(v), c => c.charCodeAt(0))); } else ctx.B.exportFile(p.file.split('/').pop(), 'text/plain', pr.files[p.file]); };
    root.querySelector('[data-a=del]').onclick = async () => { if (!confirm('Delete ' + p.file + '?')) return; if (bin) { await ctx.kv().del('pyb:' + pr.id + ':' + p.file); pr.bins = pr.bins.filter(x => x !== p.file); } else delete pr.files[p.file]; p.file = null; ctx.save(); close(); ctx.shell(); };
  });
  const projMenu = () => ctx.sheet(`<div class="h2">Projects</div>${p.projs.map(x => `<div class="card row" style="padding:10px" data-open="${x.id}"><div class="grow sm"><b>${esc(x.name)}</b><div class="mu xs">${Object.keys(x.files).length} files</div></div>${x.id === pr.id ? '<span class="chip okc">open</span>' : ''}</div>`).join('')}
   <div class="row" style="flex-wrap:wrap"><span class="btn sm" data-a="new">${ic('plus')}New project</span><span class="btn sm ghost" data-a="ren">Rename</span><span class="btn sm ghost" data-a="data">${ic('data')}Add from Data Hub</span><span class="btn sm ghost" data-a="imp">${ic('import')}Add file from phone</span><span class="btn sm danger" data-a="del">${ic('trash')}Delete</span></div>`, (root, close) => {
    root.querySelectorAll('[data-open]').forEach(b => b.onclick = () => { p.proj = b.dataset.open; p.file = null; ctx.save(); close(); ctx.shell(); });
    root.querySelector('[data-a=new]').onclick = async () => { const n = await askText('Project name', 'My project'); if (!n) return; const x = { id: uid('p'), name: n, main: 'main.py', files: { 'main.py': 'print("hello")\n' }, bins: [] }; p.projs.push(x); p.proj = x.id; p.file = 'main.py'; ctx.save(); close(); ctx.shell(); };
    root.querySelector('[data-a=ren]').onclick = async () => { const n = await askText('Name', pr.name); if (n) { pr.name = n; ctx.save(); close(); ctx.shell(); } };
    root.querySelector('[data-a=del]').onclick = async () => { if (p.projs.length < 2) return ctx.toast('Keep at least one project'); if (!confirm('Delete project "' + pr.name + '" and its files?')) return; for (const n of pr.bins || []) await ctx.kv().del('pyb:' + pr.id + ':' + n); p.projs = p.projs.filter(x => x !== pr); p.proj = p.projs[0].id; p.file = null; ctx.save(); close(); ctx.shell(); };
    root.querySelector('[data-a=imp]').onclick = () => { const i = document.createElement('input'); i.type = 'file'; i.onchange = async () => { const f = i.files[0]; if (!f) return; try { const buf = new Uint8Array(await f.arrayBuffer()); let isText = true; try { if (buf.length > 400000) throw 0; pr.files[f.name] = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (e) { isText = false; } if (!isText) { let s = ''; for (let k = 0; k < buf.length; k += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(k, k + 0x8000)); await ctx.kv().set('pyb:' + pr.id + ':' + f.name, btoa(s)); pr.bins = [...new Set([...(pr.bins || []), f.name])]; } p.file = f.name; ctx.save(); close(); ctx.shell(); } catch (e) { ctx.toast('Import failed: ' + e.message); } }; i.click(); };
    root.querySelector('[data-a=data]').onclick = () => { close(); const ds = ctx.state.datasets; if (!ds.length) return ctx.toast('No imported data yet. Import in the Data tab first.'); ctx.sheet(`<div class="h2">Add to ${esc(pr.name)}</div>${ds.map(d => `<div class="card row" style="padding:10px" data-d="${d.id}"><div class="grow sm"><b>${esc(d.name)}</b><div class="mu xs">${d.kind === 'table' ? 'saved as ' + esc(d.table) + '.csv' : 'SQLite file'}</div></div>${ic('plus')}</div>`).join('')}`, (r2, c2) => r2.querySelectorAll('[data-d]').forEach(b => b.onclick = async () => { const d = ds.find(x => x.id === b.dataset.d); const raw = await ctx.kv().get('ds:' + d.id); if (d.kind === 'table') { const v = JSON.parse(raw); pr.files[d.table + '.csv'] = toCSV(v.cols, v.rows); p.file = d.table + '.csv'; } else { await ctx.kv().set('pyb:' + pr.id + ':' + d.name, raw); pr.bins = [...new Set([...(pr.bins || []), d.name])]; p.file = d.name; } ctx.save(); c2(); ctx.shell(); ctx.toast('Added'); })); };
  });
  body.querySelector('#pf-menu').onclick = projMenu; body.querySelector('#pf-proj').onclick = projMenu;
}

// ---------- Console ----------
function viewCon(ctx, body) {
  const { esc, ic } = ctx; const p = S(ctx);
  body.innerHTML = `<div class="card sec" style="padding:12px"><div class="row"><b class="grow sm">Console · shares variables with the notebook</b><span class="btn sm ghost" id="co-clear">Clear</span></div><div class="termbox" id="co-out" style="height:260px"></div><div id="co-err"></div><div id="co-ed"></div><div class="row"><span class="btn" id="co-run">${ic('run')}Run</span><span class="mu xs grow">Ctrl+Enter also runs</span></div></div>
  <div class="mu xs" style="line-height:1.6">Runs inside project "${esc(curProj(ctx).name)}". Last expression value is printed like in a notebook.</div>`;
  const o = body.querySelector('#co-out');
  const paint = () => { o.innerHTML = ui.conOut.map(x => `<span class="${x.k === 'in' ? 'f' : x.k === 'err' ? 'err' : x.k === 'res' ? 'okc' : ''}">${E(x.s)}</span>`).join(''); o.scrollTop = o.scrollHeight; };
  let lastPaint = 0, paintPend = false;
  const paintT = () => { const now = Date.now(); if (now - lastPaint < 100) { if (!paintPend) { paintPend = true; setTimeout(() => { paintPend = false; lastPaint = Date.now(); paint(); }, 110); } return; } lastPaint = now; paint(); };
  paint();
  const ed = makeEditor('', () => { }, { minh: 64, onRun: () => go(), ac: () => curNb(ctx).cells.filter(x => x.k === 'code').map(x => x.src) }); body.querySelector('#co-ed').appendChild(ed);
  const go = async () => {
    const code = ed.ta.value; if (!code.trim()) return; if (ui.busyCell) return ctx.toast('Still running'); ui.busyCell = 'con'; ed.setValue('');
    ui.conOut.push({ k: 'in', s: '>>> ' + code.split('\n').join('\n... ') + '\n' }); paint();
    const outs = []; const flush = () => { ui.conOut = ui.conOut.filter(x => !x.live); for (const x0 of outs) { if (x0.k === 'img') continue; const x = x0.k === 'html' ? { k: 'res', s: _htmlText(x0.s) } : x0; const s = x.s.length > 20000 ? x.s.slice(0, 20000) + '\n\u2026(trimmed)' : x.s; ui.conOut.push({ k: x.k === 'out' ? 'out' : x.k, s: s + (x.k === 'res' ? '\n' : ''), live: true }); } paintT(); };
    try { await runCode(ctx, code, outs, flush); } catch (e) { outs.push({ k: 'err', s: e && e.stopped ? 'Stopped.\n' : String(e && e.message || e) }); flush(); }
    body.querySelector('#co-err').innerHTML = ''; { const errs = outs.filter(x => x.k === 'err' && x.s !== 'Stopped.'); if (errs.length) renderOut(body.querySelector('#co-err'), errs); }
    ui.conOut.forEach(x => delete x.live); if (outs.some(x => x.k === 'img')) ui.conOut.push({ k: 'out', s: '[figure created: open it by running the same code in a Notebook cell]\n' }); if (ui.conOut.length > 400) ui.conOut = ui.conOut.slice(-300); paint(); ui.busyCell = null;
  };
  body.querySelector('#co-run').onclick = go; body.querySelector('#co-clear').onclick = () => { ui.conOut = []; paint(); };
}
export { pyWarm };

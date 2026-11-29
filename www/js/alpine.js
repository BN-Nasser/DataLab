import { isFullBuild } from './pyrun.js';
// Real Alpine Linux 3.24.4 (x86, 32-bit) running inside an x86 emulator (v86, WebAssembly). REAL Linux kernel and userland, but emulated: slow, 32-bit, one CPU.
import { esc as E, ic, makeBridge } from './util.js';
import { openTerminalIn } from './term.js';
export const ALPINE_FILES = [{ name: 'alpine-virt-3.24.4-x86.iso', size: 51380224, sha: 'cccf118b601128c81007b98260b9778be077c586c1fd12e04023cb975cc7f4a1', url: 'https://dl-cdn.alpinelinux.org/alpine/v3.24/releases/x86/alpine-virt-3.24.4-x86.iso' }];
const loadPref = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
const savePref = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
const initHist = loadPref('dl_alhist', []).slice(-100);
const A = { st: 'off', emu: null, lines: [''], cl: [''], cur: ' ', fs: loadPref('dl_alfs', 12), hist: initHist, hi: initHist.length, col: 0, esc: '', subs: new Set(), t0: 0, bootMs: 0, msg: '', dl: null, auto: 0 };
const emit = () => A.subs.forEach(f => { try { f(); } catch (e) { } });
const MEM = 160;
// ---- minimal terminal for the serial console
function feed(b) {
  const L = A.lines, C = A.cl, c = String.fromCharCode(b);
  if (A.esc) {
    A.esc += c;
    if (A.esc.length === 2 && c !== '[') { A.esc = ''; return; }
    if (A.esc.length > 2 && /[@-~]/.test(c)) {
      const m = /^\x1b\[([0-9;?]*)([@-~])$/.exec(A.esc); A.esc = '';
      if (m && m[2] === 'm') { for (const p of (m[1] || '0').split(';').map(Number)) { if (p === 0 || p === 39) A.cur = ' '; else if (p >= 30 && p <= 37) A.cur = String.fromCharCode(97 + p - 30); else if (p >= 90 && p <= 97) A.cur = String.fromCharCode(65 + p - 90); } }
      else if (m) { const n = parseInt(m[1], 10) || 1; if (m[2] === 'K') { L[L.length - 1] = L[L.length - 1].slice(0, A.col); C[C.length - 1] = C[C.length - 1].slice(0, A.col); } else if (m[2] === 'J' && /^[23]$/.test(m[1])) { L.length = 0; L.push(''); C.length = 0; C.push(''); A.col = 0; } else if (m[2] === 'H') A.col = 0; else if (m[2] === 'D') A.col = Math.max(0, A.col - n); else if (m[2] === 'C') A.col += n; }
    }
    return;
  }
  if (b === 27) { A.esc = '\x1b'; return; }
  if (b === 13) { A.col = 0; return; }
  if (b === 10) { L.push(''); C.push(''); A.col = 0; if (L.length > 600) { L.splice(0, L.length - 500); C.splice(0, C.length - 500); } return; }
  if (b === 8) { A.col = Math.max(0, A.col - 1); return; }
  if (b < 32 && b !== 9) return;
  let s = L[L.length - 1]; while (s.length < A.col) s += ' ';
  L[L.length - 1] = s.slice(0, A.col) + c + s.slice(A.col + 1); let k = C[C.length - 1]; while (k.length < A.col) k += ' '; C[C.length - 1] = k.slice(0, A.col) + A.cur + k.slice(A.col + 1); A.col++;
}
// ---- read /boot files out of the ISO (Joliet directory)
function isoFile(buf, path) {
  const dv = new DataView(buf); let sec = 16, root = null;
  for (; sec < 40; sec++) { const t = dv.getUint8(sec * 2048); if (t === 255) break; if (t === 2) { root = sec * 2048 + 156; break; } }
  if (root === null) throw new Error('ISO has no Joliet table');
  const rec = o => ({ ext: dv.getUint32(o + 2, true), len: dv.getUint32(o + 10, true), dir: !!(dv.getUint8(o + 25) & 2), n: dv.getUint8(o + 32), o });
  let cur = rec(root);
  for (const part of path.split('/')) {
    let found = null; const end = cur.ext * 2048 + cur.len; let o = cur.ext * 2048;
    while (o < end) {
      const rl = dv.getUint8(o); if (!rl) { o = (Math.floor(o / 2048) + 1) * 2048; continue; }
      const r = rec(o); let name = ''; for (let i = 0; i < r.n; i += 2) name += String.fromCharCode(dv.getUint16(o + 33 + i, false)); name = name.replace(/;1$/, '');
      if (name === part) { found = r; break; } o += rl;
    }
    if (!found) throw new Error('not in ISO: ' + path); cur = found;
  }
  return buf.slice(cur.ext * 2048, cur.ext * 2048 + cur.len);
}
const nativeFile = n => (location.origin + location.pathname.replace(/[^/]*$/, '') + 'vendor/pyodide/' + n);
async function haveIso() { if (isFullBuild()) return true; try { const r = await fetch(nativeFile(ALPINE_FILES[0].name), { method: 'HEAD' }); return r.ok && +r.headers.get('content-length') === ALPINE_FILES[0].size; } catch (e) { return false; } }
function loadScript(src) { return new Promise((ok, no) => { if (window.V86) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('could not load emulator')); document.head.appendChild(s); }); }
const idb = () => new Promise((ok, no) => { const r = indexedDB.open('datalab-alpine', 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const idbGet = async k => { const d = await idb(); return new Promise(ok => { const q = d.transaction('s').objectStore('s').get(k); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); }); };
const idbPut = async (k, v) => { const d = await idb(); return new Promise((ok, no) => { const t = d.transaction('s', 'readwrite'); t.objectStore('s').put(v, k); t.oncomplete = ok; t.onerror = () => no(t.error); }); };
const idbDel = async k => { const d = await idb(); return new Promise(ok => { const t = d.transaction('s', 'readwrite'); t.objectStore('s').delete(k); t.oncomplete = ok; }); };
const gz = async (buf, dir) => new Response(new Blob([buf]).stream().pipeThrough(dir === 'c' ? new CompressionStream('gzip') : new DecompressionStream('gzip'))).arrayBuffer();
const PAL = { a: '#6b7280', b: '#f87171', c: '#4ade80', d: '#facc15', e: '#60a5fa', f: '#c084fc', g: '#22d3ee', h: '#e5e7eb', A: '#9ca3af', B: '#fca5a5', C: '#86efac', D: '#fde68a', E: '#93c5fd', F: '#d8b4fe', G: '#67e8f9', H: '#ffffff' };
const paintLines = () => { const L = A.lines.slice(-200), C = A.cl.slice(-200); return L.map((t, i) => { const c = C[i] || ''; let h = '', j = 0; while (j < t.length) { const k = c[j] || ' '; let e = j + 1; while (e < t.length && (c[e] || ' ') === k) e++; const seg = E(t.slice(j, e)); h += k === ' ' ? seg : `<span style="color:${PAL[k] || 'inherit'}">${seg}</span>`; j = e; } return h; }).join('\n'); };
export const alpineState = () => A.st;
window.__alpine = A;
async function boot(useSnap) {
  if (A.st === 'booting' || A.st === 'ready') return;
  A.st = 'booting'; A.msg = 'Loading emulator…'; A.lines = ['']; A.cl = ['']; A.cur = ' '; A.col = 0; A.t0 = Date.now(); emit();
  try {
    await loadScript('vendor/v86/libv86.js');
    const get = async u => (await fetch(u)).arrayBuffer();
    A.msg = 'Reading Alpine image…'; emit();
    const [bios, vga, iso] = await Promise.all([get('vendor/v86/seabios.bin'), get('vendor/v86/vgabios.bin'), get(nativeFile(ALPINE_FILES[0].name))]);
    const snapGz = useSnap ? await idbGet('state') : null; const snap = snapGz ? await gz(snapGz, 'd') : null;
    const cfg = { wasm_path: 'vendor/v86/v86.wasm', memory_size: MEM * 1024 * 1024, vga_memory_size: 2 * 1024 * 1024, bios: { buffer: bios }, vga_bios: { buffer: vga }, cdrom: { buffer: iso }, autostart: true, disable_keyboard: true, disable_mouse: true, disable_speaker: true };
    if (snap) cfg.initial_state = { buffer: snap }; else { cfg.bzimage = { buffer: isoFile(iso, 'boot/vmlinuz-virt') }; cfg.initrd = { buffer: isoFile(iso, 'boot/initramfs-virt') }; cfg.cmdline = 'console=ttyS0 modules=loop,squashfs,sr_mod,isofs,cdrom,ata_piix,ata_generic alpine_dev=sr0 quiet'; }
    A.msg = snap ? 'Restoring saved session…' : 'Booting Alpine (first boot can take minutes on a phone)…'; emit();
    const emu = new window.V86(cfg); A.emu = emu; A.auto = 0; A.fromSnap = !!snap;
    emu.add_listener('serial0-output-byte', b => {
      feed(b); const tail = A.lines[A.lines.length - 1];
      if (A.auto === 0 && /login: $/.test(tail)) { A.auto = 1; emu.serial0_send('root\n'); }
      else if ((A.auto === 1 || (A.fromSnap && A.auto === 0)) && /[#$] $/.test(tail) && A.st === 'booting') { A.auto = 2; A.st = 'ready'; A.bootMs = Date.now() - A.t0; A.msg = ''; }
      emit();
    });
    if (snap) { setTimeout(() => { if (A.st === 'booting') { A.st = 'ready'; A.bootMs = Date.now() - A.t0; A.msg = ''; emu.serial0_send('\n'); emit(); } }, 1500); }
  } catch (e) { A.st = 'off'; A.msg = 'Could not start: ' + (e.message || e); emit(); }
}
function stop() { try { A.emu && A.emu.destroy(); } catch (e) { } A.emu = null; A.st = 'off'; A.msg = ''; emit(); }
export function renderAlpine(ctx, el) {
  const B = makeBridge(); const { toast } = ctx;
  el.innerHTML = `<div class="card sec"><div class="row"><b class="grow">Alpine Linux terminal</b><span class="chip badge-real">REAL Linux · emulated</span></div>
   <div class="sm mu" id="al-intro" style="line-height:1.6">A real Alpine Linux 3.24.4 (Linux kernel 6.18, BusyBox, apk) running inside an x86 emulator in the app. It is not a simulator and not Ubuntu. It is 32-bit x86 and emulated. It is slow: the first boot takes minutes. A faster native terminal is planned for a beta. Offline. No internet inside it.</div>
   <div class="row" style="flex-wrap:wrap;margin-bottom:8px"><span class="btn" id="al-tub">Open Ubuntu (Terminal app)</span><span class="btn ghost" id="al-tal">Open Alpine (Terminal app)</span></div><div id="al-ctl" class="row" style="flex-wrap:wrap"></div><div class="mu xs" id="al-msg"></div></div>
  <div id="al-term" style="display:none"><div class="row" style="align-items:center;gap:8px;margin:0 0 6px"><span id="al-dot" style="width:9px;height:9px;border-radius:50%;background:var(--ok,#34d399);box-shadow:0 0 8px var(--ok,#34d399)"></span><b class="grow sm">datalab@alpine</b><span class="btn sm ghost" id="al-fm">A-</span><span class="btn sm ghost" id="al-fp">A+</span><span class="btn sm ghost" id="al-cp">Copy</span><span class="btn sm ghost" id="al-clr">Clear</span></div>
   <div class="termbox" id="al-out" style="height:min(36vh,330px);font-size:12px;border-radius:14px;box-shadow:inset 0 0 0 1px var(--line),0 8px 30px rgba(0,0,0,.25);background:#0b0f14;color:#d7dde5;line-height:1.35;overflow:auto;white-space:pre-wrap;word-break:break-all"></div>
   <div class="chips" id="al-q" style="display:flex;gap:6px;overflow-x:auto;margin:8px 0;padding-bottom:2px">${['ls -la', 'pwd', 'cat students.csv', 'grep ERROR logs/app.log', 'wc -l notes.txt', 'uname -a', 'free -m', 'df -h', 'ps', 'cat /etc/os-release'].map(c => `<span class="fchip" data-q="${E(c)}" style="white-space:nowrap"><b>${E(c)}</b></span>`).join('')}</div>
   <div class="row"><input class="inp mono" id="al-in" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" style="flex:1" placeholder="type a command, Enter to run"><span class="btn sm" id="al-go">${ic('run')}</span></div>
   <div class="keys">${[['^C', '\x03'], ['^D', '\x04'], ['^L', '\x0c'], ['Tab', '\t'], ['↑', '\x1b[A'], ['↓', '\x1b[B'], ['Esc', '\x1b'], ['|', '|'], ['/', '/'], ['-', '-'], ['~', '~'], ['>', '>']].map(([l, v]) => `<span data-k="${E(v)}">${l}</span>`).join('')}</div></div>`;
  const $ = s => el.querySelector(s);
  const paint = async () => {
    const have = await haveIso(); const snap = !!(await idbGet('state'));
    const ctl = $('#al-ctl'); if (!ctl) return;
    ctl.innerHTML = A.st === 'ready' ? `<span class="btn sm" id="al-save">Save session</span><span class="btn sm ghost danger" id="al-stop">Power off</span>` : A.st === 'booting' ? `<span class="btn sm ghost danger" id="al-stop">Cancel</span>` :
      !have ? `<span class="btn" id="al-dl">Download Alpine (51 MB)</span>` : `<span class="btn" id="al-boot">Start Alpine</span>${snap ? '<span class="btn sm" id="al-fast">Resume saved session</span><span class="btn sm ghost danger" id="al-del">Delete saved</span>' : ''}`;
    const on = (i, f) => { const x = $(i); if (x) x.onclick = f; };
    on('#al-tub', () => openTerminalIn('ubuntu')); on('#al-tal', () => openTerminalIn('alpine'));
    on('#al-boot', () => boot(false)); on('#al-fast', () => boot(true)); on('#al-stop', stop);
    on('#al-del', async () => { await idbDel('state'); toast('Deleted'); paint(); });
    on('#al-save', async () => { try { $('#al-msg').textContent = 'Saving session…'; const s0 = await A.emu.save_state(); const s = await gz(s0, 'c'); await idbPut('state', s); $('#al-msg').textContent = 'Saved (' + (s.byteLength / 1e6).toFixed(0) + ' MB on the phone). Next time use Resume saved session.'; } catch (e) { $('#al-msg').textContent = 'Save failed: ' + (e.name === 'QuotaExceededError' ? 'not enough free storage (needs about 100 MB)' : (e.message || e)); } });
    on('#al-dl', () => { if (!B.native) { $('#al-msg').textContent = 'Open the app on the phone to download.'; return; } A.dl = 0; $('#al-msg').textContent = 'Starting download…'; B.pyDownload(JSON.stringify(ALPINE_FILES)); });
    $('#al-term').style.display = (A.st === 'ready' || A.st === 'booting') ? '' : 'none'; $('#al-intro').style.display = (A.st === 'ready' || A.st === 'booting') ? 'none' : '';
    $('#al-msg').textContent = A.msg || ($('#al-msg').textContent || '');
  };
  // the serial console emits one event per byte; rebuild the DOM at most once per frame
  let drawRaf = 0;
  const draw = () => { if (drawRaf) return; drawRaf = requestAnimationFrame(() => { drawRaf = 0; drawNow(); }); };
  const drawNow = () => {
    const o = $('#al-out'); if (!o) { A.subs.delete(draw); return; }
    o.style.fontSize = A.fs + 'px'; o.innerHTML = paintLines(); o.scrollTop = o.scrollHeight;
    if (A.st === 'booting') $('#al-msg').textContent = A.msg + ' ' + Math.round((Date.now() - A.t0) / 1000) + 's';
    else if (A.st === 'ready' && A.bootMs && $('#al-msg').dataset.s !== String(A.t0)) { $('#al-msg').dataset.s = String(A.t0); $('#al-msg').textContent = 'Ready in ' + Math.round(A.bootMs / 1000) + ' s.'; paint(); }
    if (A.st === 'off' && $('#al-term').style.display !== 'none') paint();
  };
  A.subs.add(draw); paint(); drawNow();
  B.on('pydl', v => { let d = v; try { if (typeof v === 'string') d = JSON.parse(v); } catch (e) { return; } const m = $('#al-msg'); if (!m || A.dl === null) return; if (d.err) { m.textContent = 'Download failed: ' + d.err; A.dl = null; } else if (d.done) { A.dl = null; m.textContent = 'Downloaded and checked (SHA-256).'; paint(); } else m.textContent = 'Downloading ' + Math.round(d.bytes / 1e6) + ' / ' + Math.round(d.total / 1e6) + ' MB'; });
  const pushHist = v => { if (!v.trim()) return; A.hist.push(v); if (A.hist.length > 100) A.hist.splice(0, A.hist.length - 100); A.hi = A.hist.length; savePref('dl_alhist', A.hist); };
  const send = () => { const i = $('#al-in'); const v = i.value; i.value = ''; pushHist(v); if (A.emu && A.st === 'ready') A.emu.serial0_send(v + '\n'); };
  $('#al-go').onclick = send; $('#al-in').addEventListener('keydown', e => { if (e.key === 'Enter') send(); else if (e.key === 'ArrowUp' && A.hist.length) { A.hi = Math.max(0, A.hi - 1); e.target.value = A.hist[A.hi] || ''; e.preventDefault(); } else if (e.key === 'ArrowDown' && A.hist.length) { A.hi = Math.min(A.hist.length, A.hi + 1); e.target.value = A.hist[A.hi] || ''; e.preventDefault(); } });
  el.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { if (A.emu && A.st === 'ready') { pushHist(b.dataset.q); A.emu.serial0_send(b.dataset.q + '\n'); } });
  $('#al-fm').onclick = () => { A.fs = Math.max(9, A.fs - 1); savePref('dl_alfs', A.fs); drawNow(); }; $('#al-fp').onclick = () => { A.fs = Math.min(20, A.fs + 1); savePref('dl_alfs', A.fs); drawNow(); };
  $('#al-clr').onclick = () => { A.lines = ['']; A.cl = ['']; A.col = 0; if (A.emu && A.st === 'ready') A.emu.serial0_send('\x0c'); drawNow(); };
  $('#al-cp').onclick = async () => { const t = A.lines.join('\n'); try { await navigator.clipboard.writeText(t); toast('Copied'); } catch (e) { toast('Copy not available here'); } };
  el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { if (A.emu && A.st === 'ready') A.emu.serial0_send(b.dataset.k); });
}

import { renderLab } from './lab.js';
let sub = 'lab';
export function renderLinux(ctx, el) {
  el.innerHTML = `<div style="padding:12px 16px 0"><div class="seg" id="lx-seg">${[['lab', 'Lab (simulated)'], ['al', 'Alpine (real)']].map(([k, n]) => `<span data-v="${k}" class="${sub === k ? 'on' : ''}" style="--c:var(--lx)">${n}</span>`).join('')}</div></div><div id="lx-body"></div>`;
  el.querySelectorAll('#lx-seg [data-v]').forEach(b => b.onclick = () => { sub = b.dataset.v; renderLinux(ctx, el); });
  const body = el.querySelector('#lx-body');
  if (sub === 'lab') renderLab(ctx, body);
  else { body.innerHTML = `<div class="top" style="--c:var(--lx)"><h1>Alpine</h1><span class="chip badge-real">REAL · emulated</span></div><div class="content" style="--c:var(--lx)" id="al-wrap"></div>`; renderAlpine(ctx, body.querySelector('#al-wrap')); }
}

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const ic = (n, cls = '') => `<svg class="ic ${cls}"><use href="#i-${n}"/></svg>`;
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const COLORS = { plan: 'var(--plan)', sql: 'var(--sql)', nb: 'var(--nb)', linux: 'var(--lx)', lx: 'var(--lx)', data: 'var(--data)', bad: 'var(--bad)' };

let toastTimer;
export function toast(msg) {
  let el = document.getElementById('toast'); if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast'; document.body.appendChild(el); }
  el.textContent = msg; el.style.display = 'block'; clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.style.display = 'none'; }, 2600);
}
// Modal sheet. build(root) fills content; returns close().
export function sheet(html, onMount) {
  const wrap = document.createElement('div'); wrap.className = 'sheetm';
  wrap.innerHTML = `<div>${html}</div>`; document.body.appendChild(wrap);
  const close = () => wrap.remove();
  wrap.addEventListener('click', e => { if (e.target === wrap) close(); });
  if (onMount) onMount(wrap.firstChild, close);
  return close;
}
export function download(name, mime, text) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: mime })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
export function b64(str) { const bytes = new TextEncoder().encode(str); let s = ''; bytes.forEach(b => { s += String.fromCharCode(b); }); return btoa(s); }
export function b64bytes(u8) { let s = ''; const CH = 0x8000; for (let i = 0; i < u8.length; i += CH) s += String.fromCharCode.apply(null, u8.subarray(i, i + CH)); return btoa(s); }
export const fmtDate = ts => ts ? new Date(ts).toLocaleString() : '';

// Bridge to Android (or a browser stub for tests/previews)
let __bridge = null;
export function makeBridge() { return __bridge || (__bridge = makeBridge0()); }
function makeBridge0() {
  const A = typeof window !== 'undefined' ? window.Android : null;
  const mem = (window.__mockStore = window.__mockStore || { files: {}, secret: null, folder: false });
  const cbs = {};
  window.__native = (ev, val) => { (cbs[ev] || []).forEach(f => f(val)); };
  const on = (ev, f) => { (cbs[ev] = cbs[ev] || []).push(f); };
  if (A) {
  let store = false; try { store = JSON.parse(A.info()).store === true; } catch (e) { }
  return {
    native: true, on, store,
    pdfGet: typeof A.pdfGet === 'function' ? (id, fid, sha, name) => A.pdfGet(id, fid, sha, name) : null, pdfOpen: u => { try { return typeof A.pdfOpen === 'function' ? !!A.pdfOpen(u) : false; } catch (e) { return false; } },
    fetchText: typeof A.fetchText === 'function' ? (id, url) => A.fetchText(id, url) : null,
    freeBytes: () => { try { return +A.freeBytes(); } catch (e) { return -1; } },
    info: () => { try { return JSON.parse(A.info()); } catch (e) { return {}; } },
    pickFolder: () => A.pickBackupFolder(),
    write: async (n, c) => A.writeBackup(n, c), list: async () => { try { return JSON.parse(A.listBackups()); } catch (e) { return []; } },
    read: async n => A.readBackup(n), del: async n => A.deleteBackup(n),
    exportFile: (n, mime, text) => A.exportFile(n, mime, typeof text === 'string' ? b64(text) : b64bytes(text)),
    secretSet: (k, v) => A.secretSet(k, v), secretHas: k => A.secretHas(k),
    copy: (l, tx) => A.copyText(l, tx), termux: () => A.openTermux(),
    termHavePending: () => { try { return typeof A.termHavePending === 'function' ? !!A.termHavePending() : false; } catch (e) { return false; } }, termOpenInstaller: () => { try { return typeof A.termOpenInstaller === 'function' ? !!A.termOpenInstaller() : false; } catch (e) { return false; } }, termVersion: () => { try { return typeof A.termVersion === 'function' ? +A.termVersion() : 0; } catch (e) { return 0; } }, openTerminalIn: (d, cmd) => { try { return typeof A.openTerminalIn === 'function' ? !!A.openTerminalIn(d, cmd || '') : false; } catch (e) { return false; } }, openTerminal: cmd => { try { return typeof A.openTerminal === 'function' ? !!A.openTerminal(cmd || '') : false; } catch (e) { return false; } }, termInstall: (u, h) => { if (typeof A.termInstall === 'function') A.termInstall(u, h); }, jupyter: url => A.openJupyter(url), url: u => A.openUrl(u),
    battery: () => A.openBatterySettings(), dev: () => A.openDevSettings(),
    pyList: () => { try { return JSON.parse(A.pyList()); } catch (e) { return []; } }, pyDownload: j => { if (!store) return A.pyDownload(j); consentDownload(j).then(ok => { if (ok) A.pyDownload(j); else window.__native('pydl', JSON.stringify({ err: 'Download cancelled' })); }); }, packImport: (s, n) => A.packImport(s, n), pyDelete: () => A.pyDelete(),
    ghCall: (id, m, p, b) => A.ghCall(id, m, p, b || ''),
    updCheck: u => A.updCheck(u), updInstall: (u, s, v) => A.updInstall(u, s, v),
    updInfo: () => { try { return typeof A.updInfo === 'function' ? JSON.parse(A.updInfo()) : {}; } catch (e) { return {}; } }, updOpenInstaller: () => { try { return typeof A.updOpenInstaller === 'function' ? !!A.updOpenInstaller() : false; } catch (e) { return false; } },
    updPickFolder: () => { if (typeof A.updPickFolder === 'function') A.updPickFolder(); }, updOpenFolder: () => { try { return typeof A.updOpenFolder === 'function' ? !!A.updOpenFolder() : false; } catch (e) { return false; } },
    updDeleteOld: () => { try { return typeof A.updDeleteOld === 'function' ? JSON.parse(A.updDeleteOld()) : { err: 'Not available' }; } catch (e) { return { err: 'Failed' }; } },
  };
  }
  return {
    native: false, on, mock: true, store: false,
    pdfGet: (id) => setTimeout(() => window.__native('pdfget', JSON.stringify({ id, done: true, uri: 'mock', path: 'Download/DataLab/mock.pdf' })), 30), pdfOpen: () => true,
    info: () => ({ package: 'browser', versionName: 'web', hasFolder: mem.folder, termux: false, model: 'browser' }),
    pickFolder: () => { mem.folder = true; setTimeout(() => window.__native('folder', 'mock-folder'), 10); },
    write: async (n, c) => { if (!mem.folder) return 'no-folder'; mem.files[n] = c; return 'ok'; },
    list: async () => Object.keys(mem.files).map(n => ({ name: n, size: mem.files[n].length, modified: Date.now() })),
    read: async n => mem.files[n] ?? null, del: async n => { delete mem.files[n]; },
    exportFile: (n, mime, text) => { download(n, mime, typeof text === 'string' ? text : new Blob([text])); },
    secretSet: (k, v) => { mem.secret = v || null; return true; }, secretHas: k => !!mem.secret,
    copy: (l, tx) => { try { navigator.clipboard.writeText(tx); } catch (e) { } }, termux: () => false, termHavePending: () => false, termOpenInstaller: () => false, termVersion: () => 0, openTerminalIn: () => false, openTerminal: () => false, termInstall: () => { }, jupyter: () => { }, url: u => window.open(u, '_blank'),
    battery: () => { }, dev: () => { },
    pyList: null,
    ghCall: null, updCheck: null,
    updInfo: () => ({}), updOpenInstaller: () => false, updInstall: () => { }, updPickFolder: () => { }, updOpenFolder: () => { }, updDeleteOld: () => { }, freeBytes: () => 1e9,
  };
}

// In-app text prompt (Promise<string|null>). window.prompt() depends on WebView defaults on
// Android; this works the same everywhere and is testable headless.
// Store build only: say what a download is before it starts (hosts, size, that it contains program code).
export function consentDownload(json) {
  let files = []; try { files = JSON.parse(json); } catch (e) { }
  const total = files.reduce((a, f) => a + (+f.size || 0), 0), hosts = [...new Set(files.map(f => { try { return new URL(f.url).host; } catch (e) { return ''; } }).filter(Boolean))];
  return new Promise(res => {
    let done = false; const fin = v => { if (!done) { done = true; res(v); } };
    sheet(`<div class="h2">Download extra components?</div><div class="mu sm" style="line-height:1.6">This downloads ${files.length} file${files.length === 1 ? '' : 's'} (${(total / 1e6).toFixed(1)} MB) from ${esc(hosts.join(', ') || 'the internet')}. They contain program code (Python, WebAssembly or Linux packages) that runs inside DataLab, and they are not part of the app you installed from the store. Each file is checked against a fixed SHA-256 before it is used.</div><div class="row" style="margin-top:10px"><span class="btn" id="dc-ok">Download</span><span class="btn ghost" id="dc-no">Cancel</span></div>`, (r, cl) => {
      r.querySelector('#dc-ok').onclick = () => { cl(); fin(true); }; r.querySelector('#dc-no').onclick = () => { cl(); fin(false); };
    });
    document.querySelector('.sheetm:last-child').addEventListener('click', e => { if (e.target.classList.contains('sheetm')) fin(false); });
  });
}
export function askText(title, value = '') {
  return new Promise(res => {
    let done = false; const fin = v => { if (!done) { done = true; res(v); } };
    const close = sheet(`<div class="h2">${esc(title)}</div><input class="inp" id="at-v" value="${esc(value)}" autocapitalize="off" autocomplete="off" spellcheck="false"><div class="row" style="margin-top:10px"><span class="btn" id="at-ok">OK</span><span class="btn ghost" id="at-no">Cancel</span></div>`, (r, cl) => {
      const inp = r.querySelector('#at-v'); const ok = () => { const v = inp.value.trim(); if (!v) return; cl(); fin(v); };
      r.querySelector('#at-ok').onclick = ok; r.querySelector('#at-no').onclick = () => { cl(); fin(null); };
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') ok(); });
      setTimeout(() => { inp.focus(); inp.select(); }, 50);
    });
    document.querySelector('.sheetm:last-child').addEventListener('click', e => { if (e.target.classList.contains('sheetm')) fin(null); });
  });
}

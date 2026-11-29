import { uid } from './core.js';
import { b64bytes } from './util.js';

export function parseCSV(text) {
  const rows = []; let row = [], f = '', q = false;
  if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
  const delim = (() => { const l = text.split('\n')[0] || ''; const c = { ',': (l.match(/,/g) || []).length, ';': (l.match(/;/g) || []).length, '\t': (l.match(/\t/g) || []).length }; return Object.entries(c).sort((a, b) => b[1] - a[1])[0][0]; })();
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === delim) { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); f = ''; if (row.length > 1 || row[0] !== '') rows.push(row); row = []; }
    else f += c;
  }
  if (f !== '' || row.length) { row.push(f); rows.push(row); }
  if (!rows.length) throw new Error('The file is empty.');
  const cols = rows[0].map((c, i) => (c || 'col' + (i + 1)).trim());
  return { cols, rows: rows.slice(1).map(r => cols.map((_, i) => r[i] ?? '')) };
}
export function fromJSON(text) {
  let j = JSON.parse(text); if (!Array.isArray(j)) { const k = Object.keys(j).find(x => Array.isArray(j[x])); if (!k) throw new Error('JSON must be an array of objects.'); j = j[k]; }
  if (!j.length || typeof j[0] !== 'object') throw new Error('JSON must be an array of objects.');
  const cols = [...new Set(j.flatMap(o => Object.keys(o)))];
  return { cols, rows: j.map(o => cols.map(c => { const v = o[c]; return v === undefined || v === null ? '' : typeof v === 'object' ? JSON.stringify(v) : v; })) };
}
export const safeName = s => (String(s).replace(/\.[^.]+$/, '').replace(/[^A-Za-z0-9_]+/g, '_').replace(/^(\d)/, '_$1') || 'data').slice(0, 40);
export function inferTypes(t) { return t.cols.map((_, i) => { const vals = t.rows.map(r => r[i]).filter(v => v !== '' && v != null); if (!vals.length) return 'TEXT'; if (vals.every(v => /^-?\d+$/.test(String(v)))) return 'INTEGER'; if (vals.every(v => /^-?\d*\.?\d+(e-?\d+)?$/i.test(String(v)))) return 'REAL'; return 'TEXT'; }); }
export function createTable(db, name, t) {
  const types = inferTypes(t); const q = s => '"' + String(s).replace(/"/g, '""') + '"';
  db.run(`DROP TABLE IF EXISTS ${q(name)}`);
  db.run(`CREATE TABLE ${q(name)} (${t.cols.map((c, i) => q(c) + ' ' + types[i]).join(', ')})`);
  const st = db.prepare(`INSERT INTO ${q(name)} VALUES (${t.cols.map(() => '?').join(',')})`);
  db.run('BEGIN'); for (const r of t.rows) st.run(r.map((v, i) => v === '' ? null : types[i] === 'TEXT' ? String(v) : Number(v))); db.run('COMMIT'); st.free();
}
export function toCSV(cols, rows) { const e = v => { const s = v === null || v === undefined ? '' : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }; return [cols.map(e).join(','), ...rows.map(r => r.map(e).join(','))].join('\n') + '\n'; }

function loadXLSX() { return new Promise((res, rej) => { if (window.XLSX) return res(window.XLSX); const s = document.createElement('script'); s.src = 'vendor/xlsx.mini.min.js'; s.onload = () => res(window.XLSX); s.onerror = () => rej(new Error('Could not load the spreadsheet reader')); document.head.appendChild(s); }); }

export function renderData(ctx, el) {
  const { t, esc, ic, state } = ctx;
  ctx.loadMyData = async (db) => { for (const d of state.datasets.filter(x => x.kind === 'table')) { const v = JSON.parse(await ctx.kv().get('ds:' + d.id)); createTable(db, d.table, v); } };

  const builtins = [['Retail_Training.db', 'Retail', 'Orders, customers, products'], ['Northwind_Training.db', 'Northwind', 'Classic trading company'], ['Chinook_Training.db', 'Chinook', 'Music store'], ['HR_Training.db', 'HR', 'Employees and departments'], ['Library_Training.db', 'Library', 'Books and loans'], ['School_Training.db', 'School', 'Students and courses']];
  const kvv = () => ctx.kv();
  const bi = builtins.map(([f, n, d]) => ({ f, n, d }));
  const packRow = p => { const have = new Set(state.datasets.map(d => d.src).filter(Boolean)); return `<div class="dsrow" style="margin-top:8px"><div class="dsico">${ic('data')}</div><div class="grow"><b class="sm">${esc(p.title)}</b><div class="mu xs">${esc(p.desc)}<br>${p.fmt.toUpperCase()} · ${p.size > 1e6 ? (p.size / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(p.size / 1024)) + ' KB'} · SHA-256 ${p.sha256.slice(0, 10)}… · needs internet</div></div>${have.has(p.id) ? `<span class="chip">saved</span>` : `<span class="btn sm" data-pk="${p.id}">${ic('download')}</span>`}</div>`; };
  const biRow = b => `<div class="dsrow" style="margin-top:8px"><div class="dsico">${ic('data')}</div><div class="grow"><b class="sm">${b.n}</b><div class="mu xs">${b.d}</div></div><span class="btn sm ghost" data-open="${b.f}">${ic('sql')}</span><span class="btn sm ghost" data-dl="${b.f}">${ic('download')}</span></div>`;
  const myRow = d => `<div class="dsrow" style="margin-top:8px"><div class="dsico">${ic(d.kind === 'sqlite' ? 'sql' : 'file')}</div><div class="grow"><b class="sm">${esc(d.name)}</b><div class="mu xs">${d.kind === 'table' ? d.rows + ' ' + esc(t('rows')) + ' · table ' + esc(d.table) : 'SQLite · ' + Math.round(d.size / 1024) + ' KB'}${d.skippedInBackup ? ' · too big for backup' : ''}</div></div><span class="btn sm ghost" data-myopen="${d.id}">${ic('sql')}</span><span class="btn sm ghost" data-mydl="${d.id}">${ic('download')}</span><span class="btn sm ghost danger" data-mydel="${d.id}">${ic('trash')}</span></div>`;
  let packs = [], packsLoaded = false, q = '', urlMsgText = '';
  const ptags = p => p.tags.split(',');
  const dsFolders = () => { const m = new Map(); for (const p of packs) { const k = ptags(p)[0]; if (!m.has(k)) m.set(k, []); m.get(k).push(p); } return [...m.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])); };
  const cap = s => s === 'ml' ? 'ML' : s.charAt(0).toUpperCase() + s.slice(1);
  const sqlPacks = () => packs.filter(p => ptags(p).includes('sql'));
  const sqlCount = () => bi.length + state.datasets.length + sqlPacks().length;
  const path = () => (Array.isArray(state.dhPath) ? state.dhPath : []);
  const setPath = p => { state.dhPath = p; q = ''; ctx.save(); render(); };
  const folderTile = (key, name, count, sub) => `<div class="dsrow dhf" data-fold="${key}" style="margin-top:10px;padding:14px;border-radius:16px;background:var(--s2);border:1px solid color-mix(in srgb,var(--c) 30%,transparent);cursor:pointer"><div class="dsico">${ic('folder')}</div><div class="grow"><b>${esc(name)}</b><div class="mu xs">${count} item${count === 1 ? '' : 's'}${sub ? ' · ' + esc(sub) : ''}</div></div><span class="mu">›</span></div>`;
  const listFor = p => {
    const s = p.join('/');
    if (s === 'sql/my') return { title: 'My data', html: `<div class="row" style="margin-top:10px"><b class="grow">${esc(t('mydata'))}</b><span class="btn sm" id="dh-imp">${ic('import')}${esc(t('importFile'))}</span></div><div class="mu xs">CSV, JSON, XLSX or a SQLite database file (.db .sqlite). Imported data is saved on the phone and included in backups (up to 8 MB total).</div>` + (state.datasets.length ? state.datasets.map(myRow).join('') : '<div class="mu sm" style="margin-top:8px">-</div>') + `<div style="margin-top:16px"><b>Download from a link</b> <span class="chip">needs internet</span></div><div class="mu xs">Any https link to a CSV, JSON, XLSX or SQLite file, up to 25 MB. No expected checksum exists for your own links, so the app shows the SHA-256 it computed but cannot verify the content.</div><div class="row" style="margin-top:8px;gap:8px"><input id="dh-urlin" class="inp grow" placeholder="https://example.com/data.csv" style="flex:1"><span class="btn sm" id="dh-url">${ic('download')}</span></div><div class="mu xs" id="dh-urlmsg">${esc(urlMsgText)}</div>`, n: state.datasets.length };
    if (s === 'sql/packs') return { title: 'SQL packs', html: packsLoaded ? sqlPacks().map(packRow).join('') : '<div class="mu sm">Loading…</div>', n: sqlPacks().length };
    if (p[0] === 'sql' && p[1] && p[1].startsWith('b:')) { const b = bi.find(x => x.f === p[1].slice(2)); if (b) return { title: b.n, html: biRow(b), n: 1 }; }
    if (p[0] === 'ds' && p[1] && p[1].startsWith('t:')) { const k = p[1].slice(2); const ps = packs.filter(x => ptags(x)[0] === k); return { title: cap(k), html: packsLoaded ? ps.map(packRow).join('') : '<div class="mu sm">Loading…</div>', n: ps.length }; }
    return null;
  };
  const crumbs = p => { const names = ['Data']; let cur = []; if (p[0]) names.push(p[0] === 'sql' ? 'SQL' : 'Data Science'); if (p[1]) names.push((listFor(p) || {}).title || p[1]); return names; };
  const searchAll = s => {
    s = s.toLowerCase(); const r = [];
    for (const b of bi) if ((b.n + ' ' + b.d).toLowerCase().includes(s)) r.push(['SQL', biRow(b)]);
    for (const d of state.datasets) if ((d.name + ' ' + (d.table || '')).toLowerCase().includes(s)) r.push(['SQL / My data', myRow(d)]);
    for (const p of packs) if ((p.title + ' ' + p.desc + ' ' + p.tags + ' ' + p.id).toLowerCase().includes(s)) r.push(['Data Science / ' + cap(ptags(p)[0]), packRow(p)]);
    return r;
  };
  const view0 = () => el.querySelector('#dh-view');
  let view;
  function render() {
    const p = path(); let body = '', back = p.length > 0;
    if (q) { const r = searchAll(q); body = `<div class="mu xs" style="margin-top:8px">${r.length} result${r.length === 1 ? '' : 's'}</div>` + r.map(([w, h]) => `<div class="mu xs" style="margin-top:10px">${esc(w)}</div>${h}`).join(''); }
    else if (!p.length) body = folderTile('sql', 'SQL', sqlCount(), bi.length + ' databases') + folderTile('ds', 'Data Science', packs.length, packsLoaded ? dsFolders().length + ' folders' : 'loading');
    else if (p.length === 1 && p[0] === 'sql') body = bi.map(b => folderTile('b:' + b.f, b.n, 1, b.d)).join('') + folderTile('my', 'My data', state.datasets.length, 'imported files') + folderTile('packs', 'SQL packs', sqlPacks().length, 'also usable in Python');
    else if (p.length === 1 && p[0] === 'ds') body = packsLoaded ? dsFolders().map(([k, ps]) => folderTile('t:' + k, cap(k), ps.length)).join('') || '<div class="mu sm">No packs.</div>' : '<div class="mu sm" style="margin-top:8px">Loading…</div>';
    else { const l = listFor(p); body = l ? l.html : '<div class="mu sm">Folder not found.</div>'; if (!l) { state.dhPath = []; } }
    const cr = crumbs(p);
    view.innerHTML = `<div class="row" style="gap:8px;align-items:center;flex-wrap:wrap">${back ? `<span class="btn sm ghost" id="dh-back">‹</span>` : ''}<div class="grow xs mu" id="dh-crumb">${cr.map((c, i) => i < cr.length - 1 ? `<span class="dhc" data-ci="${i}" style="cursor:pointer;text-decoration:underline">${esc(c)}</span> › ` : `<b>${esc(c)}</b>`).join('')}</div></div><input id="dh-q" class="inp" placeholder="Search" value="${esc(q)}" style="width:100%;margin-top:10px">` + `<div id="dh-body">${body}</div>`;
    const qi = view.querySelector('#dh-q'); qi.oninput = () => { q = qi.value; const pos = qi.selectionStart; render(); const n = view.querySelector('#dh-q'); n.focus(); n.setSelectionRange(pos, pos); };
    const bk = view.querySelector('#dh-back'); if (bk) bk.onclick = () => { if (q) { q = ''; render(); } else setPath(p.slice(0, -1)); };
    view.querySelectorAll('[data-ci]').forEach(c => c.onclick = () => setPath(p.slice(0, +c.dataset.ci)));
    view.querySelectorAll('[data-fold]').forEach(c => c.onclick = () => setPath([...p, c.dataset.fold]));
    view.querySelectorAll('[data-pk]').forEach(b => b.onclick = () => dlPack(b));
    bindMy(); bindB(); bindImp(); bindUrl();
  }
  function bindMy() {
    view.querySelectorAll('[data-myopen]').forEach(b => b.onclick = () => { const d = state.datasets.find(x => x.id === b.dataset.myopen); ctx.go('sql', { view: { ...ctx.ui.view, sqlDb: d.kind === 'sqlite' ? 'ds:' + d.id : 'mydata' } }); });
    view.querySelectorAll('[data-mydl]').forEach(b => b.onclick = async () => { const d = state.datasets.find(x => x.id === b.dataset.mydl); const raw = await ctx.kv().get('ds:' + d.id); if (d.kind === 'sqlite') ctx.B.exportFile(d.name, 'application/octet-stream', Uint8Array.from(atob(raw), c => c.charCodeAt(0))); else { const v = JSON.parse(raw); ctx.B.exportFile(d.table + '.csv', 'text/csv', toCSV(v.cols, v.rows)); } });
    view.querySelectorAll('[data-mydel]').forEach(b => b.onclick = async () => { if (!confirm(t('del') + '?')) return; const id = b.dataset.mydel; state.datasets = state.datasets.filter(x => x.id !== id); await ctx.kv().del('ds:' + id); ctx.save(); render(); });
  }
  function bindB() {
  view.querySelectorAll('[data-open]').forEach(b => b.onclick = () => ctx.go('sql', { view: { ...ctx.ui.view, sqlDb: b.dataset.open } }));
  view.querySelectorAll('[data-dl]').forEach(b => b.onclick = async () => { const buf = new Uint8Array(await (await fetch('data/' + b.dataset.dl)).arrayBuffer()); ctx.B.exportFile(b.dataset.dl, 'application/octet-stream', buf); });
  }

  async function ingest(fname, buf) {
    const ext = (fname.split('.').pop() || '').toLowerCase();
    const id = uid('d'); const base = safeName(fname); let entry;
    if (['db', 'sqlite', 'sqlite3'].includes(ext)) {
      if (new TextDecoder().decode(buf.slice(0, 15)) !== 'SQLite format 3') throw new Error('This is not a SQLite database file.');
      await ctx.kv().set('ds:' + id, b64bytes(buf)); entry = { id, name: fname, kind: 'sqlite', size: buf.length };
    } else {
      let tb;
      if (ext === 'csv' || ext === 'tsv' || ext === 'txt') tb = parseCSV(new TextDecoder().decode(buf)); else if (ext === 'json') tb = fromJSON(new TextDecoder().decode(buf));
      else if (ext === 'xlsx' || ext === 'xls') { const X = await loadXLSX(); const wb = X.read(buf, { type: 'array' }); const aoa = X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' }); if (!aoa.length) throw new Error('The sheet is empty.'); const cols = aoa[0].map((c, k) => String(c || 'col' + (k + 1))); tb = { cols, rows: aoa.slice(1).map(r => cols.map((_, k) => r[k] ?? '')) }; }
      else throw new Error('Unsupported file type: .' + ext);
      let table = base; const used = new Set(state.datasets.map(d => d.table)); let n = 2; while (used.has(table)) table = base + '_' + n++;
      const str = JSON.stringify(tb); await ctx.kv().set('ds:' + id, str);
      entry = { id, name: fname, kind: 'table', table, rows: tb.rows.length, cols: tb.cols.length, size: str.length };
    }
    entry.at = Date.now(); state.datasets.unshift(entry); ctx.save(); render(); return entry;
  }
  function bindImp() { const q = view.querySelector('#dh-imp'); if (!q) return; q.onclick = () => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = '.csv,.tsv,.json,.xlsx,.xls,.db,.sqlite,.sqlite3,text/csv,application/json'; i.onchange = async () => {
      const f = i.files[0]; if (!f) return;
      try { await ingest(f.name, new Uint8Array(await f.arrayBuffer())); ctx.toast('Imported ' + f.name); } catch (e) { ctx.toast('Import failed: ' + e.message); }
    }; i.click();
  }; }
  // ---- download on demand ----
  const MAXDL = 25 * 1024 * 1024;
  async function getBytes(url, st) {
    let r; try { r = await fetch(url); } catch (e) { throw new Error('No internet or the server blocked the request (' + e.message + ')'); }
    if (!r.ok) throw new Error('Server answered HTTP ' + r.status);
    const len = +r.headers.get('content-length') || 0; if (len > MAXDL) throw new Error('File is larger than 25 MB');
    const rd = r.body && r.body.getReader ? r.body.getReader() : null; if (!rd) { const b = new Uint8Array(await r.arrayBuffer()); if (b.length > MAXDL) throw new Error('File is larger than 25 MB'); return b; }
    const parts = []; let got = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; if (got > MAXDL) { rd.cancel(); throw new Error('File is larger than 25 MB'); } if (st) st(got, len); }
    const out = new Uint8Array(got); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out;
  }
  async function dlPack(b) {
      const p = packs.find(x => x.id === b.dataset.pk); b.textContent = '…';
      try {
        const buf = await getBytes(p.url, (g) => { b.textContent = Math.round(g / 1024) + ' KB'; });
        const h = await sha256hex(buf); if (h !== p.sha256) throw new Error('Checksum mismatch. The file was changed or damaged, so it was NOT saved.');
        const e = await ingest(p.id + '.' + p.fmt, buf); e.src = p.id; e.verified = true; ctx.save(); render(); ctx.toast('Downloaded and verified: ' + p.title);
      } catch (e) { ctx.toast('Download failed: ' + e.message); render(); }
  }
  function bindUrl() { const q = view.querySelector('#dh-url'); if (!q) return; q.onclick = async () => {
    const u = view.querySelector('#dh-urlin').value.trim(); const msg = { set textContent(v) { urlMsgText = v; const e = view.querySelector('#dh-urlmsg'); if (e) e.textContent = v; }, get textContent() { return urlMsgText; } };
    if (!/^https:\/\//i.test(u)) { msg.textContent = 'Only https:// links are allowed.'; return; }
    msg.textContent = 'Downloading…';
    try {
      const buf = await getBytes(u, (g) => { msg.textContent = 'Downloading ' + Math.round(g / 1024) + ' KB…'; });
      let name = decodeURIComponent((u.split('?')[0].split('/').pop() || 'data.csv')); if (!/\.[A-Za-z0-9]+$/.test(name)) name += '.csv';
      const h = await sha256hex(buf); const e = await ingest(name, buf); e.src = 'url'; ctx.save();
      msg.textContent = 'Saved ' + name + '. SHA-256 ' + h.slice(0, 16) + '… (no expected checksum, so the content is NOT verified).';
    } catch (e) { msg.textContent = 'Failed: ' + e.message; }
  }; }
  const loadPacks = async () => { try { packs = await (await fetch('data/dspacks.json')).json(); } catch (e) { packs = []; } packsLoaded = true; if (view && view.isConnected) render(); };
  const top = `<div class="top" style="--c:var(--data)"><h1>Data Hub</h1><span class="chip badge-real">${esc(t('real'))}</span></div><div class="content" style="--c:var(--data)"><div id="dh-view"></div></div>`;
  el.innerHTML = top; view = el.querySelector('#dh-view');
  if (!Array.isArray(state.dhPath)) state.dhPath = [];
  render(); loadPacks();
}
export async function sha256hex(buf) {
  if (window.crypto && crypto.subtle) { try { const d = await crypto.subtle.digest('SHA-256', buf); return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, '0')).join(''); } catch (e) { } }
  const K = new Uint32Array([0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
  const H = new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]);
  const n = buf.length, tot = ((n + 9 + 63) >> 6) << 6, m = new Uint8Array(tot); m.set(buf); m[n] = 0x80;
  const dv = new DataView(m.buffer); dv.setUint32(tot - 8, Math.floor(n / 0x20000000)); dv.setUint32(tot - 4, (n << 3) >>> 0);
  const w = new Uint32Array(64); const rr = (x, k) => (x >>> k) | (x << (32 - k));
  for (let o = 0; o < tot; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4);
    for (let i = 16; i < 64; i++) { const a = rr(w[i - 15], 7) ^ rr(w[i - 15], 18) ^ (w[i - 15] >>> 3), b = rr(w[i - 2], 17) ^ rr(w[i - 2], 19) ^ (w[i - 2] >>> 10); w[i] = (w[i - 16] + a + w[i - 7] + b) | 0; }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) { const t1 = (h + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0, t2 = ((rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0; h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0; }
    H[0] += a; H[1] += b; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
  }
  return [...H].map(x => x.toString(16).padStart(8, '0')).join('');
}

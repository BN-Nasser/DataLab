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
  el.innerHTML = `<div class="top" style="--c:var(--data)"><h1>Data Hub</h1><span class="chip badge-real">${esc(t('real'))}</span></div><div class="content" style="--c:var(--data)">
  <div class="card sec"><div class="row"><b class="grow">${esc(t('mydata'))}</b><span class="btn sm" id="dh-imp">${ic('import')}${esc(t('importFile'))}</span></div><div class="mu xs">CSV, JSON, XLSX or a SQLite database file (.db .sqlite). Imported data is saved on the phone and included in backups (up to 8 MB total).</div><div id="dh-my"></div></div>
  <div class="card sec"><b>Dataset packs</b> <span class="chip">needs internet</span><div class="mu xs">Not inside the app, so the APK stays small. Each pack downloads over https, is checked against a SHA-256 fixed in the app, and is saved only if it matches. Saved packs work offline and open in SQL and Python.</div><div id="dh-packs"><div class="mu sm">Loading…</div></div></div>
  <div class="card sec"><b>Download from a link</b> <span class="chip">needs internet</span><div class="mu xs">Any https link to a CSV, JSON, XLSX or SQLite file, up to 25 MB. No expected checksum exists for your own links, so the app shows the SHA-256 it computed but cannot verify the content.</div><div class="row" style="margin-top:8px;gap:8px"><input id="dh-urlin" class="inp grow" placeholder="https://example.com/data.csv" style="flex:1"><span class="btn sm" id="dh-url">${ic('download')}</span></div><div class="mu xs" id="dh-urlmsg"></div></div>
  <div class="card sec"><b>${esc(t('builtin'))}</b>${builtins.map(([f, n, d]) => `<div class="dsrow"><div class="dsico">${ic('data')}</div><div class="grow"><b class="sm">${n}</b><div class="mu xs">${d}</div></div><span class="btn sm ghost" data-open="${f}">${ic('sql')}</span><span class="btn sm ghost" data-dl="${f}">${ic('download')}</span></div>`).join('')}</div>
  </div>`;
  const my = el.querySelector('#dh-my');
  const paint = () => {
    my.innerHTML = state.datasets.length ? state.datasets.map(d => `<div class="dsrow" style="margin-top:8px"><div class="dsico">${ic(d.kind === 'sqlite' ? 'sql' : 'file')}</div><div class="grow"><b class="sm">${esc(d.name)}</b><div class="mu xs">${d.kind === 'table' ? d.rows + ' ' + esc(t('rows')) + ' · table ' + esc(d.table) : 'SQLite · ' + Math.round(d.size / 1024) + ' KB'}${d.skippedInBackup ? ' · too big for backup' : ''}</div></div><span class="btn sm ghost" data-myopen="${d.id}">${ic('sql')}</span><span class="btn sm ghost" data-mydl="${d.id}">${ic('download')}</span><span class="btn sm ghost danger" data-mydel="${d.id}">${ic('trash')}</span></div>`).join('') : `<div class="mu sm" style="margin-top:8px">-</div>`;
    my.querySelectorAll('[data-myopen]').forEach(b => b.onclick = () => { const d = state.datasets.find(x => x.id === b.dataset.myopen); ctx.go('sql', { view: { ...ctx.ui.view, sqlDb: d.kind === 'sqlite' ? 'ds:' + d.id : 'mydata' } }); });
    my.querySelectorAll('[data-mydl]').forEach(b => b.onclick = async () => { const d = state.datasets.find(x => x.id === b.dataset.mydl); const raw = await ctx.kv().get('ds:' + d.id); if (d.kind === 'sqlite') ctx.B.exportFile(d.name, 'application/octet-stream', Uint8Array.from(atob(raw), c => c.charCodeAt(0))); else { const v = JSON.parse(raw); ctx.B.exportFile(d.table + '.csv', 'text/csv', toCSV(v.cols, v.rows)); } });
    my.querySelectorAll('[data-mydel]').forEach(b => b.onclick = async () => { if (!confirm(t('del') + '?')) return; const id = b.dataset.mydel; state.datasets = state.datasets.filter(x => x.id !== id); await ctx.kv().del('ds:' + id); ctx.save(); paint(); });
  };
  paint();
  el.querySelectorAll('[data-open]').forEach(b => b.onclick = () => ctx.go('sql', { view: { ...ctx.ui.view, sqlDb: b.dataset.open } }));
  el.querySelectorAll('[data-dl]').forEach(b => b.onclick = async () => { const buf = new Uint8Array(await (await fetch('data/' + b.dataset.dl)).arrayBuffer()); ctx.B.exportFile(b.dataset.dl, 'application/octet-stream', buf); });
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
    entry.at = Date.now(); state.datasets.unshift(entry); ctx.save(); paint(); return entry;
  }
  el.querySelector('#dh-imp').onclick = () => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = '.csv,.tsv,.json,.xlsx,.xls,.db,.sqlite,.sqlite3,text/csv,application/json'; i.onchange = async () => {
      const f = i.files[0]; if (!f) return;
      try { await ingest(f.name, new Uint8Array(await f.arrayBuffer())); ctx.toast('Imported ' + f.name); } catch (e) { ctx.toast('Import failed: ' + e.message); }
    }; i.click();
  };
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
  const pk = el.querySelector('#dh-packs'); let packs = [];
  const loadPacks = async () => { try { packs = await (await fetch('data/dspacks.json')).json(); } catch (e) { packs = []; } paintPacks(); };
  let tagF = '';
  function paintPacks() {
    const tags = [...new Set(packs.flatMap(p => p.tags.split(',')))].sort();
    const have = new Set(state.datasets.map(d => d.src).filter(Boolean));
    pk.innerHTML = `<div class="row" style="flex-wrap:wrap;gap:6px;margin:8px 0"><span class="chip ${tagF ? '' : 'on'}" data-tag="">all ${packs.length}</span>${tags.map(g => `<span class="chip ${tagF === g ? 'on' : ''}" data-tag="${g}">${g}</span>`).join('')}</div>` + packs.filter(p => !tagF || p.tags.split(',').includes(tagF)).map(p => `<div class="dsrow"><div class="dsico">${ic('data')}</div><div class="grow"><b class="sm">${esc(p.title)}</b><div class="mu xs">${esc(p.desc)}<br>${p.fmt.toUpperCase()} · ${p.size > 1e6 ? (p.size / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(p.size / 1024)) + ' KB'} · SHA-256 ${p.sha256.slice(0, 10)}… · needs internet</div></div>${have.has(p.id) ? `<span class="chip">saved</span>` : `<span class="btn sm" data-pk="${p.id}">${ic('download')}</span>`}</div>`).join('');
    pk.querySelectorAll('[data-tag]').forEach(b => b.onclick = () => { tagF = b.dataset.tag; paintPacks(); });
    pk.querySelectorAll('[data-pk]').forEach(b => b.onclick = async () => {
      const p = packs.find(x => x.id === b.dataset.pk); b.textContent = '…';
      try {
        const buf = await getBytes(p.url, (g) => { b.textContent = Math.round(g / 1024) + ' KB'; });
        const h = await sha256hex(buf); if (h !== p.sha256) throw new Error('Checksum mismatch. The file was changed or damaged, so it was NOT saved.');
        const e = await ingest(p.id + '.' + p.fmt, buf); e.src = p.id; e.verified = true; ctx.save(); paintPacks(); ctx.toast('Downloaded and verified: ' + p.title);
      } catch (e) { ctx.toast('Download failed: ' + e.message); paintPacks(); }
    });
  }
  loadPacks();
  el.querySelector('#dh-url').onclick = async () => {
    const u = el.querySelector('#dh-urlin').value.trim(); const msg = el.querySelector('#dh-urlmsg');
    if (!/^https:\/\//i.test(u)) { msg.textContent = 'Only https:// links are allowed.'; return; }
    msg.textContent = 'Downloading…';
    try {
      const buf = await getBytes(u, (g) => { msg.textContent = 'Downloading ' + Math.round(g / 1024) + ' KB…'; });
      let name = decodeURIComponent((u.split('?')[0].split('/').pop() || 'data.csv')); if (!/\.[A-Za-z0-9]+$/.test(name)) name += '.csv';
      const h = await sha256hex(buf); const e = await ingest(name, buf); e.src = 'url'; ctx.save();
      msg.textContent = 'Saved ' + name + '. SHA-256 ' + h.slice(0, 16) + '… (no expected checksum, so the content is NOT verified).';
    } catch (e) { msg.textContent = 'Failed: ' + e.message; }
  };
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

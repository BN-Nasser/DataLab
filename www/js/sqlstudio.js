import { askText } from './util.js';
import { viewDrills } from './drillview.js';
import * as Q from './sqlcore.js';
import { errBox, arSql, reveal } from './errui.js';
import { panePg } from './pgpane.js';
import { paneMy } from './mysqlpane.js';
import { lessonCount } from './learn.js';

const DBS = ['Retail_Training.db', 'Northwind_Training.db', 'Chinook_Training.db', 'HR_Training.db', 'Library_Training.db', 'School_Training.db'];
const LABEL = n => n.replace('_Training.db', '');
let SQLlib = null, db = null, dbRef = 'Retail_Training.db', dbBytes = null, schemaCache = null;
let lessons = null, exercises = null;
const V = { sub: 'editor', sql: 'SELECT customer_id, customer_name, city\nFROM customers\nLIMIT 10;', res: null, err: null, msg: '', plan: null, stages: null, ex: null, exMsg: '', cli: { out: '', buf: '', headers: true, mode: 'column' }, hist: [] };

async function ensureLib(ctx) {
  if (SQLlib) return SQLlib;
  SQLlib = await window.initSqlJs({ locateFile: f => 'vendor/' + f });
  return SQLlib;
}
async function loadJson(n) { const r = await fetch('data/' + n); return r.json(); }
async function openDb(ctx, ref) {
  await ensureLib(ctx);
  if (db) { try { db.close(); } catch (e) { } }
  dbRef = ref;
  if (DBS.includes(ref)) { dbBytes = new Uint8Array(await (await fetch('data/' + ref)).arrayBuffer()); db = new SQLlib.Database(new Uint8Array(dbBytes)); }
  else if (ref === 'mydata') { db = new SQLlib.Database(); dbBytes = null; await ctx.loadMyData(db, SQLlib); }
  else if (ref.startsWith('ds:')) { const s = await ctx.kv().get(ref); const bin = Uint8Array.from(atob(s), c => c.charCodeAt(0)); dbBytes = bin; db = new SQLlib.Database(new Uint8Array(bin)); }
  readSchema();
}
function readSchema() {
  const r = db.exec("SELECT name, type FROM sqlite_master WHERE type IN ('table','view') AND name NOT LIKE 'sqlite_%' ORDER BY type DESC, name");
  const tables = (r[0] ? r[0].values : []).map(([name, type]) => {
    let cols = [], count = null;
    try { cols = db.exec(`PRAGMA table_info("${name}")`)[0].values.map(x => ({ n: x[1], t: x[2], pk: x[5] })); } catch (e) { }
    try { count = db.exec(`SELECT COUNT(*) FROM "${name}"`)[0].values[0][0]; } catch (e) { }
    return { name, type, cols: cols.map(c => c.n), colInfo: cols, count };
  });
  schemaCache = { tables };
}
function runSql(sql) {
  const t0 = performance.now();
  const r = db.exec(sql);
  return { sets: r, ms: Math.round(performance.now() - t0) };
}
function tblHtml(ctx, res, max = 200) {
  if (!res) return '';
  const { esc } = ctx; const rows = res.values.slice(0, max);
  return `<div class="tblw"><table><thead><tr>${res.columns.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(v => `<td>${v === null ? '<span class="mu">NULL</span>' : esc(String(v).slice(0, 80))}</td>`).join('')}</tr>`).join('')}</tbody></table></div><div class="mu xs">${res.values.length} ${esc(ctx.t('rows'))}${res.values.length > max ? ' (showing ' + max + ')' : ''}</div>`;
}

export async function renderSql(ctx, el) {
  const { t, esc, ic } = ctx;
  el.innerHTML = `<div class="top" style="--c:var(--sql)"><h1>SQL Studio</h1><span class="chip badge-real">${esc(t('real'))} SQLite</span></div><div class="content" id="sql-body" style="--c:var(--sql)"><div class="mu">Loading SQLite engine...</div></div>`;
  try {
    if (!db) await openDb(ctx, ctx.ui.view.sqlDb || dbRef);
    else if (ctx.ui.view.sqlDb && ctx.ui.view.sqlDb !== dbRef) await openDb(ctx, ctx.ui.view.sqlDb);
    ctx.ui.view.sqlDb = null;
    if (!lessons) lessons = await loadJson('lessons.json');
    if (!exercises) exercises = await loadJson('exercises.json');
  } catch (e) { $b().innerHTML = `<div class="card err">Could not start SQLite: ${esc(e.message)}</div>`; return; }
  draw(ctx);
}
const $b = () => document.getElementById('sql-body');
const SUBS = [['editor', 'editor'], ['schema', 'schema'], ['lessons', 'lessons'], ['ex', 'exercises'], ['dr', 'drills'], ['cli', 'cli'], ['pg', 'pg'], ['my', 'my']];

function draw(ctx) {
  const { t, esc, ic } = ctx; const body = $b(); if (!body) return;
  const dbOpts = [...DBS.map(d => [d, LABEL(d)]), ['mydata', 'My data (' + t('data') + ')'], ...ctx.state.datasets.filter(d => d.kind === 'sqlite').map(d => ['ds:' + d.id, d.name])];
  body.innerHTML = `<div class="row"><select class="inp" id="sq-db" style="flex:1">${dbOpts.map(([v, l]) => `<option value="${esc(v)}" ${v === dbRef ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select><span class="btn sm ghost" id="sq-reset">${ic('reset')}${esc(t('reset'))}</span></div>
  <div class="seg">${SUBS.map(([k, l]) => `<span data-sub="${k}" class="${V.sub === k ? 'on' : ''}" style="--c:var(--sql)">${esc(t(l))}</span>`).join('')}</div><div id="sq-pane" class="sec"></div>
  <div class="mu xs">Changes you make (INSERT, UPDATE, DROP...) live in memory only. Reset reloads the database.</div>`;
  $('#sq-db').onchange = async e => { await openDb(ctx, e.target.value); V.res = V.err = null; draw(ctx); };
  $('#sq-reset').onclick = async () => { await openDb(ctx, dbRef); V.res = V.err = null; ctx.toast(t('reset') + ' OK'); draw(ctx); };
  body.querySelectorAll('[data-sub]').forEach(b => b.onclick = () => { V.sub = b.dataset.sub; draw(ctx); });
  ({ editor: paneEditor, schema: paneSchema, lessons: paneLessons, ex: paneEx, dr: (c, p) => viewDrills(c, p, 'sql'), cli: paneCli, pg: panePg, my: paneMy })[V.sub](ctx, $('#sq-pane'));
}
const $ = (s, r = document) => r.querySelector(s);

// ---------- Editor ----------
function editorHtml(id, val) { return `<div class="ed"><pre id="${id}-hl"></pre><textarea id="${id}" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" rows="6">${val.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</textarea></div>`; }
function wireEditor(ctx, id, onChange) {
  const ta = $('#' + id), hl = $('#' + id + '-hl'); const chips = $('#' + id + '-chips');
  // highlight + relayout are O(text size); coalesce keystrokes into one paint per frame.
  let paintRaf = 0;
  const paintNow = () => { hl.innerHTML = Q.highlight(ta.value); ta.style.height = 'auto'; ta.style.height = Math.max(120, ta.scrollHeight) + 'px'; hl.style.height = ta.style.height; };
  const paint = () => { if (paintRaf) return; paintRaf = requestAnimationFrame(() => { paintRaf = 0; paintNow(); }); };
  const sug = () => {
    if (!chips) return; const w = Q.wordAt(ta.value, ta.selectionStart); const lw = w.toLowerCase();
    let list = [];
    const tabs = schemaCache.tables.map(x => x.name), cols = [...new Set(schemaCache.tables.flatMap(x => x.cols))];
    if (w.includes('.')) { const [tn, cp] = w.split('.'); const tt = schemaCache.tables.find(x => x.name.toLowerCase() === tn.toLowerCase()); if (tt) list = tt.cols.filter(c => c.toLowerCase().startsWith(cp.toLowerCase())).map(c => tn + '.' + c); }
    else if (lw.length >= 1) list = [...tabs, ...cols, ...Q.KEYWORDS].filter(x => x.toLowerCase().startsWith(lw) && x.toLowerCase() !== lw);
    else { const before = ta.value.slice(0, ta.selectionStart).trim().split(/\s+/).pop().toUpperCase(); list = before === 'FROM' || before === 'JOIN' ? tabs : ['SELECT', 'FROM', 'WHERE', 'GROUP BY', 'ORDER BY', 'LIMIT', 'JOIN']; }
    list = [...new Set(list)].slice(0, 14);
    chips.innerHTML = list.map(x => `<span class="chip">${ctx.esc(x)}</span>`).join('');
    chips.querySelectorAll('.chip').forEach((c, i) => c.onmousedown = e => { e.preventDefault(); const pos = ta.selectionStart; const start = pos - w.length; ta.value = ta.value.slice(0, start) + list[i] + (/[(]$/.test(list[i]) ? '' : ' ') + ta.value.slice(pos); const np = start + list[i].length + 1; ta.setSelectionRange(np, np); ta.focus(); paint(); sug(); onChange && onChange(ta.value); });
  };
  ta.addEventListener('input', () => { paint(); sug(); onChange && onChange(ta.value); });
  ta.addEventListener('click', sug); ta.addEventListener('keyup', sug);
  paint(); sug(); return ta;
}
function paneEditor(ctx, pane) {
  const { t, esc, ic } = ctx;
  const myN = lessonCount('mysql');
  pane.innerHTML = `<div class="card sm row" style="padding:10px 14px;margin-bottom:10px;gap:10px"><div class="grow"><b class="sm">Learning SQL? Start with the MySQL course</b><div class="mu xs">${myN ? myN + ' hands-on steps, from first SELECT to transactions.' : 'The primary SQL course, step by step.'}</div></div><span class="btn sm" data-act="area" data-v="mysql" style="flex:none">${ic('chev')}Open</span></div>
  ${editorHtml('sq-ed', V.sql)}<div class="chips" id="sq-ed-chips"></div>
  <div class="row" style="flex-wrap:wrap"><span class="btn" id="sq-run">${ic('run')}${esc(t('runq'))}</span><span class="btn sm ghost" id="sq-exp">${ic('explain')}${esc(t('plan'))}</span><span class="btn sm ghost" id="sq-dbg">${ic('debug')}${esc(t('debug'))}</span><span class="btn sm ghost" id="sq-save">${ic('save')}</span><span class="btn sm ghost" id="sq-hist">${ic('clock')}</span><span class="btn sm ghost" id="sq-clr">${esc(t('clear'))}</span></div>
  <div id="sq-out"></div>`;
  const ta = wireEditor(ctx, 'sq-ed', v => { V.sql = v; });
  const out = () => $('#sq-out');
  const showErr = e => { V.err = Q.explainError(e.message, schemaCache, ta.value); out().innerHTML = errBox({ title: e.message, why: V.err, raw: e.message, ar: arSql(e.message) }); reveal(out().firstChild); };
  const addHist = s => { const st = ctx.state; st.history = [s, ...(st.history || []).filter(x => x !== s)].slice(0, 30); ctx.save(); };
  const exec = () => {
    const sql = ta.value.trim(); if (!sql) return;
    try {
      const { sets, ms } = runSql(sql); addHist(sql); readSchema();
      V.res = sets[sets.length - 1] || null;
      out().innerHTML = V.res ? `${tblHtml(ctx, V.res)}<div class="mu xs">${ms} ms</div>` : `<div class="card okc sm">${ic('check')} OK (${ms} ms). ${db.getRowsModified()} row(s) changed.</div>`;
    } catch (e) { showErr(e); }
  };
  $('#sq-run').onclick = exec;
  $('#sq-clr').onclick = () => { ta.value = ''; V.sql = ''; ta.dispatchEvent(new Event('input')); out().innerHTML = ''; };
  $('#sq-exp').onclick = () => {
    try { const r = db.exec('EXPLAIN QUERY PLAN ' + ta.value.trim().replace(/;+\s*$/, '')); const rows = r[0] ? r[0].values : [];
      const tree = rows.map(x => ({ id: x[0], p: x[1], d: x[3] })); const depth = id => { let d = 0, cur = tree.find(n => n.id === id); while (cur && cur.p) { d++; cur = tree.find(n => n.id === cur.p); } return d; };
      const hint = rows.some(x => /SCAN/.test(x[3]) && !/USING/.test(x[3])) ? 'SCAN means every row is read. An index on the filtered or joined column can make it SEARCH.' : 'SEARCH means an index is used.';
      out().innerHTML = `<div class="card"><div class="h2">${esc(t('plan'))}</div><div class="code mono" style="white-space:pre-wrap;margin:8px 0">${tree.map(n => '  '.repeat(depth(n.id)) + (depth(n.id) ? '└ ' : '') + esc(n.d)).join('\n')}</div><div class="mu sm" style="line-height:1.6">${esc(hint)}</div></div>`;
    } catch (e) { showErr(e); }
  };
  $('#sq-dbg').onclick = () => {
    const st = Q.debugStages(ta.value); if (!st) { out().innerHTML = `<div class="card sm">Stage debug works on one SELECT with a FROM clause. Use Run for other statements.</div>`; return; }
    let html = '';
    for (const s of st) { try { const r = db.exec(s.sql)[0]; const n = r ? r.values.length : 0; html += `<div class="card" style="padding:10px"><div class="row"><b class="grow sm">${esc(s.name)}</b><span class="chip" style="--c:var(--sql)">${n} ${esc(t('rows'))}</span></div><div class="mu xs">${esc(s.note)}</div>${r ? tblHtml(ctx, { columns: r.columns, values: r.values.slice(0, 3) }, 3) : ''}</div>`; } catch (e) { html += `<div class="card err sm"><b>${esc(s.name)}</b>: ${esc(Q.explainError(e.message, schemaCache, s.sql))}</div>`; break; } }
    out().innerHTML = html;
  };
  $('#sq-save').onclick = async () => { const sql = ta.value.trim(); if (!sql) return; const name = await askText('Name for this query', sql.slice(0, 30)); if (name) { ctx.state.queries.unshift({ name, sql, at: Date.now() }); ctx.save(); ctx.toast(t('saved')); } };
  $('#sq-hist').onclick = () => {
    const st = ctx.state;
    ctx.sheet(`<div class="h2">${esc(t('saveQuery'))}</div>${st.queries.length ? st.queries.map((q, i) => `<div class="card sm" data-q="${i}" style="padding:10px"><b>${esc(q.name)}</b><div class="mono mu xs" style="white-space:pre-wrap">${esc(q.sql.slice(0, 120))}</div></div>`).join('') : '<div class="mu sm">-</div>'}<div class="h2">${esc(t('history'))}</div>${(st.history || []).slice(0, 15).map((q, i) => `<div class="card sm" data-h="${i}" style="padding:10px"><div class="mono xs" style="white-space:pre-wrap">${esc(q.slice(0, 140))}</div></div>`).join('')}`, (root, close) => {
      const load = sql => { close(); V.sql = sql; ta.value = sql; ta.dispatchEvent(new Event('input')); };
      root.querySelectorAll('[data-q]').forEach(x => x.onclick = () => load(st.queries[+x.dataset.q].sql)); root.querySelectorAll('[data-h]').forEach(x => x.onclick = () => load(st.history[+x.dataset.h]));
    });
  };
  if (V.res) out().innerHTML = tblHtml(ctx, V.res);
}

// ---------- Schema ----------
function paneSchema(ctx, pane) {
  const { esc, ic, t } = ctx;
  pane.innerHTML = schemaCache.tables.map(tb => `<div class="card" style="padding:12px"><div class="row"><b class="grow">${esc(tb.name)} <span class="mu xs">${tb.type}</span></b><span class="chip" style="--c:var(--sql)">${tb.count ?? '?'} ${esc(t('rows'))}</span></div>
   <div class="mono xs" style="margin-top:8px;line-height:1.7">${tb.colInfo.map(c => `<span style="color:${c.pk ? 'var(--nb)' : 'var(--tx)'}">${esc(c.n)}</span> <span class="mu">${esc(c.t)}${c.pk ? ' PK' : ''}</span>`).join('<br>')}</div>
   <div class="row" style="margin-top:8px"><span class="btn sm ghost" data-q="${esc(tb.name)}">SELECT * LIMIT 20</span></div></div>`).join('') || '<div class="mu">No tables.</div>';
  pane.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { V.sql = `SELECT * FROM ${b.dataset.q} LIMIT 20;`; V.sub = 'editor'; draw(ctx); });
}

// ---------- Lessons ----------
function paneLessons(ctx, pane) {
  const { esc, ic, t } = ctx; const extra = (ctx.state.content && ctx.state.content.lessons) || [];
  const all = [...lessons, ...extra];
  pane.innerHTML = all.map(l => `<div class="card" style="padding:12px"><div class="row"><b class="grow sm">${esc(l.id)} · ${esc(l.title)}</b><span class="chip" style="--c:var(--sql)">${esc(l.level || '')}</span></div><div class="mu sm" style="margin:6px 0">${esc(l.goal || '')}</div>
   <div class="xs mu">${(l.topics || []).map(x => '• ' + esc(x)).join('<br>')}</div>
   ${l.example ? `<div class="code mono xs" style="white-space:pre-wrap;margin:8px 0">${esc(l.example)}</div><div class="mu xs">${esc(l.explanation || '')}</div><span class="btn sm" data-ex="${esc(l.id)}">${ic('run')}${esc(t('tryOn'))} ${esc(LABEL(dbRef))}</span>` : ''}</div>`).join('');
  pane.querySelectorAll('[data-ex]').forEach(b => b.onclick = () => { V.sql = all.find(l => l.id === b.dataset.ex).example; V.sub = 'editor'; draw(ctx); });
}

// ---------- Exercises ----------
function paneEx(ctx, pane) {
  const { esc, ic, t } = ctx; const prog = ctx.state.sqlProgress; const extra = (ctx.state.content && ctx.state.content.exercises) || [];
  const all = [...exercises, ...extra];
  if (V.ex == null) {
    const done = all.filter(e => prog[e.id]).length;
    pane.innerHTML = `<div class="card"><b>${done}/${all.length}</b> ${esc(t('done'))}</div>` + all.map(e => `<div class="card row" data-e="${e.id}" style="padding:12px;cursor:pointer"><div class="cb ${prog[e.id] ? 'd' : ''}" style="--c:var(--sql)">${prog[e.id] ? ic('check') : ''}</div><div class="grow sm"><b>${e.id}. ${esc(e.title)}</b><div class="mu xs">${esc(e.level)} · ${esc(LABEL(e.database))}</div></div>${ic('chev')}</div>`).join('');
    pane.querySelectorAll('[data-e]').forEach(c => c.onclick = async () => { V.ex = all.find(e => String(e.id) === c.dataset.e); V.exMsg = ''; V.exSql = ''; if (V.ex.database !== dbRef) { await openDb(ctx, V.ex.database); } draw(ctx); });
    return;
  }
  const e = V.ex;
  pane.innerHTML = `<div class="row"><span class="iconbtn" id="ex-back">${ic('back')}</span><b class="grow">${e.id}. ${esc(e.title)}</b></div>
  <div class="card sm" style="line-height:1.6">${esc(e.task)}<div class="mu xs" style="margin-top:6px">${esc(LABEL(e.database))}</div></div>
  ${editorHtml('ex-ed', V.exSql || '')}<div class="chips" id="ex-ed-chips"></div>
  <div class="row" style="flex-wrap:wrap"><span class="btn" id="ex-check">${ic('check')}${esc(t('check'))}</span><span class="btn sm ghost" id="ex-run">${ic('run')}${esc(t('runq'))}</span><span class="btn sm ghost" id="ex-hint">${esc(t('hint'))}</span><span class="btn sm ghost" id="ex-sol">${esc(t('solution'))}</span></div><div id="ex-out"></div>`;
  const ta = wireEditor(ctx, 'ex-ed', v => { V.exSql = v; });
  $('#ex-back').onclick = () => { V.ex = null; draw(ctx); };
  const out = $('#ex-out');
  $('#ex-run').onclick = () => { try { const r = runSql(ta.value).sets; const x = r[r.length - 1]; out.innerHTML = x ? tblHtml(ctx, x) : '<div class="card sm okc">OK</div>'; } catch (er) { out.innerHTML = errBox({ title: er.message, why: Q.explainError(er.message, schemaCache, ta.value), raw: er.message, ar: arSql(er.message) }); reveal(out.firstChild); } };
  $('#ex-hint').onclick = () => { out.innerHTML = `<div class="card sm">${esc(e.hint)}</div>`; };
  $('#ex-sol').onclick = () => { out.innerHTML = `<div class="card"><div class="code mono xs" style="white-space:pre-wrap">${esc(e.solution)}</div><span class="btn sm" id="ex-use" style="margin-top:8px">Copy into editor</span></div>`; $('#ex-use').onclick = () => { ta.value = e.solution; ta.dispatchEvent(new Event('input')); }; };
  $('#ex-check').onclick = async () => {
    if (!ta.value.trim()) return;
    const bytes = dbBytes || new Uint8Array(await (await fetch('data/' + e.database)).arrayBuffer());
    const r = Q.checkExercise(SQLlib, bytes, e, ta.value);
    if (r.ok) { ctx.state.sqlProgress[e.id] = true; ctx.save(); out.innerHTML = `<div class="card okc"><b>${ic('check')} ${esc(t('correct'))}</b></div>`; }
    else { out.innerHTML = errBox({ title: t('notyet'), why: r.error ? Q.explainError(r.msg, schemaCache, ta.value) : r.msg, raw: r.error ? r.msg : '', ar: r.error ? arSql(r.msg) : '' }); reveal(out.firstChild); }
  };
}

// ---------- CLI (sqlite3 style) ----------
function cliRun(ctx, line) {
  const c = V.cli;
  if (!c.buf && line.trim().startsWith('.')) {
    const [cmd, ...a] = line.trim().split(/\s+/);
    if (cmd === '.tables') return schemaCache.tables.map(x => x.name).join('  ') + '\n';
    if (cmd === '.schema') { const r = db.exec(`SELECT sql FROM sqlite_master WHERE sql IS NOT NULL ${a[0] ? `AND name='${a[0].replace(/'/g, '')}'` : ''}`); return (r[0] ? r[0].values.map(x => x[0] + ';').join('\n') : '') + '\n'; }
    if (cmd === '.headers') { c.headers = (a[0] || 'on') === 'on'; return ''; }
    if (cmd === '.mode') { if (['column', 'csv', 'list'].includes(a[0])) { c.mode = a[0]; return ''; } return 'modes: column csv list\n'; }
    if (cmd === '.databases') return `main: ${dbRef}\n`;
    if (cmd === '.help') return '.tables  .schema [table]  .headers on|off  .mode column|csv|list  .databases  .clear\nEnd statements with ;\n';
    if (cmd === '.clear') { c.out = ''; return ''; }
    return `Error: unknown command or invalid arguments: "${cmd}". Enter ".help" for help\n`;
  }
  c.buf += (c.buf ? '\n' : '') + line;
  const sp = Q.splitStatements(c.buf); c.buf = sp.rest; let out = '';
  // a SELECT with no LIMIT on a big table used to format every row into one giant
  // string and freeze the phone; cap rows shown (the editor view already caps at 200)
  const CLI_ROWS = 1000;
  for (const s of sp.statements) {
    try {
      const r = db.exec(s);
      for (const set of r) {
        if (set.values.length > CLI_ROWS) { out += Q.formatCli({ columns: set.columns, values: set.values.slice(0, CLI_ROWS) }, c.mode, c.headers) + '(' + set.values.length + ' rows total, showing the first ' + CLI_ROWS + ' - add LIMIT to see others)\n'; }
        else out += Q.formatCli(set, c.mode, c.headers);
      }
    } catch (e) { out += 'Error: ' + e.message + '\n'; }
  }
  readSchema(); return out;
}
function paneCli(ctx, pane) {
  const { esc, ic } = ctx; const c = V.cli;
  pane.innerHTML = `<div class="termbox" id="cli-out"></div><div class="row"><span class="mono mu" id="cli-prompt"></span><input class="inp mono" id="cli-in" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" style="flex:1"><span class="btn sm" id="cli-go">${ic('run')}</span></div><div class="mu xs">sqlite3-style on the real SQLite engine. Try .help, .tables, .schema customers</div>`;
  const outEl = $('#cli-out'); const render = () => { outEl.textContent = c.out || 'SQLite (sql.js) shell. Type .help\n'; $('#cli-prompt').textContent = c.buf ? '   ...>' : 'sqlite>'; outEl.scrollTop = outEl.scrollHeight; }; render();
  const go = () => { const i = $('#cli-in'); const line = i.value; i.value = ''; c.out += (c.buf ? '   ...> ' : 'sqlite> ') + line + '\n'; c.out += cliRun(ctx, line);
    if (c.out.length > 60000) c.out = c.out.slice(-45000);  // keep the scrollback bounded
    render(); i.focus(); };
  $('#cli-go').onclick = go; $('#cli-in').addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
}
export const __test = { V };

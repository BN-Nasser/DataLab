// PostgreSQL in the app (PGlite = real PostgreSQL compiled to WebAssembly, runs on the phone, offline). Scratch database is kept on the phone (IndexedDB).
import { esc as E, toast } from './util.js';
import { makeEditor, md } from './py.js';
import * as Q from './sqlcore.js';
import { errBox, arSql, reveal, watchMsg } from './errui.js';
let dbP = null, status = '';
export function getPg(onStatus) {
  if (!dbP) { onStatus && onStatus('Starting PostgreSQL (first start 5-20 s)…'); dbP = import('../vendor/pglite/index.js').then(m => m.PGlite.create('idb://datalab-pg')).catch(e => { dbP = null; throw e; }); }
  return dbP;
}
const EXS = [
  { id: 'pg1', title: 'Create a table and insert', task: 'Create a table **people(id serial primary key, name text)**, insert **Omar** and **Salma**, then select all rows ordered by id.', setup: '', test: r => r.length === 2 && r[0].name === 'Omar' && r[1].name === 'Salma', hint: "CREATE TABLE people(id serial PRIMARY KEY, name text); INSERT INTO people(name) VALUES ('Omar'),('Salma'); SELECT * FROM people ORDER BY id;", sol: "CREATE TABLE people(id serial PRIMARY KEY, name text);\nINSERT INTO people(name) VALUES ('Omar'),('Salma');\nSELECT * FROM people ORDER BY id;" },
  { id: 'pg2', title: 'generate_series', task: 'Return the numbers **1 to 5** as a column named **n** using **generate_series**.', setup: '', test: r => r.length === 5 && r.every((x, i) => Number(x.n) === i + 1), hint: 'SELECT generate_series(1,5) AS n;', sol: 'SELECT generate_series(1,5) AS n;' },
  { id: 'pg3', title: 'ILIKE (case-insensitive)', task: "Table **cities(name)** has Cairo, cairo-like and Giza. Return the names that match **'cai%'** ignoring case.", setup: "CREATE TABLE cities(name text); INSERT INTO cities VALUES ('Cairo'),('CAIRO-EAST'),('Giza');", test: r => r.length === 2, hint: "WHERE name ILIKE 'cai%'", sol: "SELECT name FROM cities WHERE name ILIKE 'cai%';" },
  { id: 'pg4', title: 'RETURNING', task: "Insert a row **('Nile')** into **rivers(id serial primary key, name text)** and return the new **id** with RETURNING.", setup: 'CREATE TABLE rivers(id serial PRIMARY KEY, name text);', test: r => r.length === 1 && Number(r[0].id) === 1, hint: "INSERT INTO rivers(name) VALUES ('Nile') RETURNING id;", sol: "INSERT INTO rivers(name) VALUES ('Nile') RETURNING id;" },
  { id: 'pg5', title: 'Window function', task: 'Table **sales(city, amount)** is ready. Return **city, amount** and a running total column **running** ordered by amount (SUM(amount) OVER (ORDER BY amount)).', setup: "CREATE TABLE sales(city text, amount int); INSERT INTO sales VALUES ('A',10),('B',20),('C',30);", test: r => r.length === 3 && r.map(x => Number(x.running)).join() === '10,30,60', hint: 'SUM(amount) OVER (ORDER BY amount) AS running', sol: 'SELECT city, amount, SUM(amount) OVER (ORDER BY amount) AS running FROM sales ORDER BY amount;' },
  { id: 'pg6', title: 'JSONB', task: "Table **docs(data jsonb)** holds {\"lang\":\"sql\"} and {\"lang\":\"py\"}. Return the rows where **data->>'lang' = 'py'**.", setup: `CREATE TABLE docs(data jsonb); INSERT INTO docs VALUES ('{"lang":"sql"}'),('{"lang":"py"}');`, test: r => r.length === 1, hint: "WHERE data->>'lang' = 'py'", sol: "SELECT * FROM docs WHERE data->>'lang' = 'py';" },
];
const table = (res) => { if (!res || !res.fields || !res.fields.length) return '<div class="mu sm">OK (no rows returned)</div>'; const rows = res.rows.slice(0, 100); return `<div style="overflow:auto;max-height:260px;margin-top:8px"><table><tr>${res.fields.map(f => `<th>${E(f.name)}</th>`).join('')}</tr>${rows.map(r => `<tr>${res.fields.map(f => `<td>${r[f.name] === null ? '<i class="mu">NULL</i>' : E(typeof r[f.name] === 'object' ? JSON.stringify(r[f.name]) : String(r[f.name]))}</td>`).join('')}</tr>`).join('')}</table></div><div class="mu xs">${res.rows.length} row(s)</div>`; };
export function paneDone(ctx) { return (ctx.state.pgdone = ctx.state.pgdone || {}); }
export function panePg(ctx, el) {
  const done = paneDone(ctx);
  el.innerHTML = `<div class="card"><div class="row"><span class="chip badge-real">REAL · PostgreSQL (PGlite)</span><span class="grow"></span><span class="btn sm ghost danger" id="pg-reset">Reset database</span></div>
  <div class="mu xs" style="margin:6px 0">A real PostgreSQL running on your phone. The database is kept between sessions. Ctrl+Enter or the Run button.</div><div id="pg-ed"></div>
  <div class="row" style="margin-top:8px"><span class="btn sm" id="pg-run">Run</span><span class="mu xs" id="pg-st"></span></div><div id="pg-msg" class="sm"></div><div id="pg-out"></div></div>
  <div class="card"><b>Practice (${Object.keys(done).filter(k => EXS.some(e => e.id === k)).length}/${EXS.length})</b><div class="mu xs">Each exercise runs in its own scratch schema. Write the SQL, Run, then Check.</div><div id="pg-exs"></div></div>`;
  const st = el.querySelector('#pg-st'), msg = el.querySelector('#pg-msg'), out = el.querySelector('#pg-out');
  const ed = makeEditor(ctx.state.pgsql || "SELECT version();", v => { ctx.state.pgsql = v; ctx.save(); }, { minh: 110, hl: Q.highlight, onRun: () => run() }); el.querySelector('#pg-ed').appendChild(ed);
  const run = async () => { msg.textContent = ''; out.innerHTML = ''; st.textContent = 'Running…'; try { const db = await getPg(s => { st.textContent = s; }); const rs = await db.exec(ed.ta.value); st.textContent = ''; out.innerHTML = table(rs[rs.length - 1]); } catch (e) { st.textContent = ''; msg.innerHTML = errBox({ title: e.message || String(e), why: pgHelp(e.message || String(e)), raw: e.message || String(e), ar: arSql(e.message || String(e)) }); reveal(msg.firstChild); } };
  el.querySelector('#pg-run').onclick = run;
  el.querySelector('#pg-reset').onclick = async () => { if (!confirm('Delete everything in your Postgres scratch database?')) return; try { const db = await getPg(); await db.exec("DROP SCHEMA public CASCADE; CREATE SCHEMA public;"); toast('Database reset'); } catch (e) { toast(String(e.message || e)); } };
  const exs = el.querySelector('#pg-exs');
  EXS.forEach((x, i) => {
    const d = document.createElement('div'); d.style.cssText = 'margin-top:12px;border-top:1px solid var(--line);padding-top:10px';
    d.innerHTML = `<div class="row"><b class="grow">${i + 1}. ${E(x.title)}</b><span class="chip okc pass" style="--c:var(--lx);${done[x.id] ? '' : 'display:none'}">passed</span></div><div class="sm" style="line-height:1.6">${md(x.task)}</div><div class="slot"></div><div class="row" style="flex-wrap:wrap;margin-top:6px"><span class="btn sm chk" style="--c:var(--lx)">Check</span><span class="btn sm ghost hnt">Hint</span><span class="btn sm ghost sol">Solution</span></div><div class="m sm" style="margin-top:6px"></div>`;
    const e2 = makeEditor('', () => { }, { minh: 80, hl: Q.highlight }); d.querySelector('.slot').appendChild(e2); const m = d.querySelector('.m');
    d.querySelector('.chk').onclick = async () => {
      m.textContent = 'Running…';
      try { const db = await getPg(s => { m.textContent = s; }); await db.exec('DROP SCHEMA IF EXISTS ex CASCADE; CREATE SCHEMA ex; SET search_path TO ex;'); if (x.setup) await db.exec(x.setup); const rs = await db.exec(e2.ta.value); const last = rs[rs.length - 1]; await db.exec('SET search_path TO public; DROP SCHEMA IF EXISTS ex CASCADE;');
        const ok = !!last && x.test(last.rows); if (ok) { done[x.id] = true; ctx.save(); d.querySelector('.pass').style.display = ''; m.innerHTML = '<span class="okc">Correct. Well done.</span>'; } else { m.innerHTML = '<span class="err">Not yet.</span> ' + (last ? 'The rows are not what the task asks for.' : 'Your last statement returned no rows. End with a SELECT (or RETURNING).'); reveal(m); } }
      catch (err) { try { (await getPg()).exec('SET search_path TO public;'); } catch (z) { } m.innerHTML = errBox({ title: err.message || String(err), why: pgHelp(err.message || String(err)), raw: err.message || String(err), ar: arSql(err.message || String(err)) }); reveal(m.firstChild); }
    };
    d.querySelector('.hnt').onclick = () => { m.innerHTML = '<b>Hint:</b> ' + E(x.hint); };
    d.querySelector('.sol').onclick = () => { m.innerHTML = '<b>Solution:</b><pre class="pyout mono">' + E(x.sol) + '</pre>'; };
    exs.appendChild(d);
  });
}
export const PG_EXS = EXS;

function pgHelp(m) {
  let x;
  if ((x = /relation "([^"]+)" does not exist/i.exec(m))) return `Table "${x[1]}" does not exist. Create it first with CREATE TABLE, or check the spelling.`;
  if ((x = /column "([^"]+)" does not exist/i.exec(m))) return `Column "${x[1]}" was not found. Check the spelling and the table it belongs to.`;
  if (/syntax error at or near/i.test(m)) return 'Postgres cannot read the statement near the quoted word. Check keywords, commas and the order SELECT, FROM, WHERE, GROUP BY, ORDER BY.';
  if (/duplicate key/i.test(m)) return 'That row would repeat a value that must be unique.';
  if (/null value in column/i.test(m)) return 'A required column was left empty.';
  if (/already exists/i.test(m)) return 'That name is already used. Pick another name or use IF NOT EXISTS.';
  if (/PGlite|WebAssembly|Aborted|memory/i.test(m)) return 'The Postgres engine could not start on this device. Close other apps and try again.';
  return 'Postgres said: ' + m;
}

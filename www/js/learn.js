// Lesson engine: every roadmap step with a lesson opens into explanation + editor/terminal + auto-checked exercises.
import { esc as E, ic } from './util.js';
import { md, makeEditor, renderOut, pushText } from './py.js';
import { pyRun, pyStop } from './pyrun.js';
import { explainPy } from './explain.js';
import { traceUI } from './tracer.js';
import { errBox, errPlain, arPy, arSql, watchMsg, reveal } from './errui.js';
import { LESSONS_PY } from './lessons_py.js';
import { LESSONS_SH, mkShellSim } from './lessons_sh.js';
import { LESSONS_GIT, mkGitSim } from './lessons_git.js';
import { LESSONS_DK, mkDockerSim } from './lessons_dk.js';
import * as Q from './sqlcore.js';
import { LESSONS_SQL, LESSONS_SQLITE } from './lessons_sql.js';
import { AR } from './ar_lessons.js';
import { runMyOn, registerFuncs as myFuncs } from './mysqlpane.js';
import { getPg } from './pgpane.js';
import { LESSONS_MY } from './lessons_my.js';
import { LESSONS_PGX } from './lessons_pgx.js';
import { getLang } from './i18n.js';
import { LESSONS_CFG } from './lessons_cfg.js';
import { LESSONS_K8S, mkKubeSim } from './lessons_k8s.js';
import { LESSONS_LANGCHAIN } from './lessons_lang_a.js';
import { LESSONS_LANGGRAPH } from './lessons_lang_b.js';
import { LESSONS_LANGSMITH } from './lessons_lang_c.js';
import { LESSONS_MINIMIND, LESSONS_LEARNH } from './lessons_mm.js';
import { PROJ_A } from './projects_a.js';
import { PROJ_B } from './projects_b.js';
import { PROJ_C } from './projects_c.js';

const ALL = [...LESSONS_PY, ...LESSONS_SH, ...LESSONS_GIT, ...LESSONS_DK, ...LESSONS_K8S, ...LESSONS_SQL, ...LESSONS_SQLITE, ...LESSONS_MY, ...LESSONS_PGX, ...LESSONS_CFG, ...LESSONS_LANGCHAIN, ...LESSONS_LANGGRAPH, ...LESSONS_LANGSMITH, ...LESSONS_MINIMIND, ...LESSONS_LEARNH, ...PROJ_A, ...PROJ_B, ...PROJ_C];
const BY = Object.fromEntries(ALL.map(l => [l.step, l]));
// The GenAI lesson pack + its Arabic text are ~590KB of local lesson data. They load
// AFTER first paint so app start stays fast on slow phones (bytes are bundled, so this
// stays fully offline). When they land, home re-renders via the dl:gai event and any
// lesson view that was waiting continues (renderLesson awaits gaiReady).
let gaiResolve; export const gaiReady = new Promise(r => { gaiResolve = r; });
const startGai = () => Promise.all([import('./lessons_gai.js'), import('./ar_gai.js')]).then(([g, a]) => {
  ALL.push(...g.LESSONS_GAI); for (const l of g.LESSONS_GAI) BY[l.step] = l;
  Object.assign(AR, a.AR_GAI);
  document.dispatchEvent(new Event('dl:gai'));
  gaiResolve();
});
if (document.readyState === 'complete') setTimeout(startGai, 0);
else addEventListener('load', () => setTimeout(startGai, 0));
export const projectList = () => ALL.filter(l => l.step.startsWith('proj.'));
export const hasLesson = id => !!BY[id];
export const lessonCount = areaId => ALL.filter(l => l.step.startsWith(areaId + '.')).length;
const SIMS = { sh: mkShellSim, git: mkGitSim, docker: mkDockerSim, k8s: mkKubeSim };
const ENG = { py: ['REAL', 'Python 3.12'], sh: ['SIMULATED', 'Linux shell'], git: ['SIMULATED', 'Git'], docker: ['SIMULATED', 'Docker'], k8s: ['SIMULATED', 'Kubernetes (kubectl)'], sql: ['REAL', 'SQLite'], my: ['SIMULATED', 'MySQL mode'], pg: ['REAL', 'PostgreSQL (PGlite)'], cfg: ['CHECKED BY PATTERN', 'Config file'] };
import { openTerminalWith } from './term.js';
import { DIAGS, DEEPS } from './diag_data.js';
const sess = {}; // per-exercise runtime state (terminal sim, outputs)

function learnState(ctx) { const s = ctx.state; if (!s.learn) s.learn = { done: {} }; return s.learn; }
export const exDone = (ctx, id) => !!learnState(ctx).done[id];
const normc = t => String(t || '').replace(/\s+/g, ' ').trim();
export function lessonProgress(ctx, stepId) { const l = BY[stepId]; if (!l) return null; const L = learnState(ctx); const d = L.done, v = L.viaSol || {}; const dn = l.ex.filter(e => d[e.id]); return { done: dn.length, total: l.ex.length, clean: dn.filter(e => !v[e.id]).length, withSol: dn.filter(e => v[e.id]).length, tries: l.ex.reduce((n, e) => n + ((L.tries || {})[e.id] || 0), 0) }; }
// Progress over a set of step ids (a chapter or a whole course). "clean" = solved correctly by Check without copying the shown solution.
export function groupProgress(ctx, stepIds) { const r = { done: 0, total: 0, clean: 0, withSol: 0 }; for (const id of stepIds) { const p = lessonProgress(ctx, id); if (!p) continue; r.done += p.done; r.total += p.total; r.clean += p.clean; r.withSol += p.withSol; } return r; }
export const progText = p => `${p.clean}/${p.total} solved correctly` + (p.withSol ? ` · ${p.withSol} with solution` : '');

function markDone(ctx, lesson, ex, code) {
  const L = learnState(ctx); L.done[ex.id] = true;
  // Solved after viewing the solution counts as "with solution" unless the passing answer differs from the shown solution.
  L.viaSol = L.viaSol || {}; const c = code != null ? code : (L.code || {})[ex.id]; const sol = ex.solution != null ? ex.solution : ex.sol;
  if ((L.seen || {})[ex.id] && (c == null || normc(c) === normc(sol))) L.viaSol[ex.id] = true; else delete L.viaSol[ex.id];
  const p = lessonProgress(ctx, lesson.step);
  if (p && p.done === p.total) {
    const aid = lesson.step.split('.')[0]; const a = ctx.state.areas[aid];
    if (a) { const f = ctx.C.findStep(a, lesson.step); if (f && f.s.state !== 'done') { f.s.state = 'done'; ctx.toast('Lesson complete: step ticked ✓'); } }
  }
  ctx.save();
}

const arOn = () => true; // lesson Arabic is content, always shown where a lesson has it
const bidi = t => { const src = String(t == null ? '' : t); const re = /[A-Za-z0-9_.@$%][\x20-\x7E]*[A-Za-z0-9_)\]"'*;>]|[A-Za-z0-9_]/g; let o = '', last = 0, m; while ((m = re.exec(src))) { o += E(src.slice(last, m.index)) + '<bdi dir="ltr">' + E(m[0]) + '</bdi>'; last = m.index + m[0].length; } return o + E(src.slice(last)); };
function arCard(l) { const a = AR[l.step]; if (!a || !arOn() || !a.b) return ''; return `<div class="card" dir="rtl" style="text-align:right;line-height:1.9;border-color:var(--lx)"><div class="mu xs">Arabic explanation (code and terms stay in English)</div><b>${bidi(a.t || l.title)}</b><div style="margin-top:6px">${bidi(a.b)}</div></div>`; }
const arTask = (l, i) => { const a = AR[l.step]; return a && arOn() && a.x && a.x[i] ? `<div dir="rtl" style="text-align:right;line-height:1.8;margin-bottom:4px"><b>${bidi(a.x[i])}</b></div>` : ''; };
export function renderLesson(ctx, el, stepId) {
  const lesson = BY[stepId];
  if (!lesson) {
    // A GenAI lesson opened before its pack finished loading: wait for it once.
    el.innerHTML = '<div class="card mu">Loading lesson…</div>';
    gaiReady.then(() => {
      const l = BY[stepId];
      if (l) renderLesson(ctx, el, stepId);
      else el.innerHTML = '<div class="card">Lesson not found.</div>';
    });
    return;
  }
  const [badge, engName] = ENG[lesson.engine]; const aid = stepId.split('.')[0]; const area = ctx.state.areas[aid]; const col = area ? `var(--${area.color})` : 'var(--sql)';
  const prog = () => lessonProgress(ctx, stepId);
  el.innerHTML = `<div class="top" style="--c:${col}"><div class="iconbtn" data-act="lessonback">${ic('back')}</div><h1 style="font-size:18px">${E(lesson.title)}</h1><span class="chip ${badge === 'REAL' ? 'badge-real' : 'badge-emu'}">${badge} · ${E(engName)}</span></div>
  <div class="content" style="--c:${col}"><div class="card"><div class="row"><div class="grow sm mu" id="ls-prog"></div></div><div class="bar" style="margin-top:8px"><i id="ls-bar" style="width:0"></i></div></div>
  ${arCard(lesson)}<div class="card mdv">${md(DEEPS[stepId] || lesson.body)}${(DIAGS[stepId] || []).map(d => `<div class="dgm" style="color:#46526b;font-size:12px;text-align:center;background:#fff;border-radius:10px;padding:8px;margin-top:12px;overflow:hidden">${d}</div>`).join('')}</div><div id="ls-ex" style="display:flex;flex-direction:column;gap:12px"></div></div>`;
  const paintProg = () => { const p = prog(); el.querySelector('#ls-prog').textContent = progText(p) + (p.tries ? ` · ${p.tries} wrong attempt${p.tries > 1 ? 's' : ''}` : '') + (p.done === p.total ? ' · step done' : ''); el.querySelector('#ls-bar').style.width = (p.clean / p.total * 100) + '%'; };
  paintProg();
  const exEl = el.querySelector('#ls-ex');
  lesson.ex.forEach((ex, i) => exEl.appendChild(lesson.engine === 'py' ? pyExercise(ctx, lesson, ex, i, paintProg) : lesson.engine === 'sql' ? sqlExercise(ctx, lesson, ex, i, paintProg) : (lesson.engine === 'my' || lesson.engine === 'pg') ? dbExercise(ctx, lesson, ex, i, paintProg) : lesson.engine === 'cfg' ? cfgExercise(ctx, lesson, ex, i, paintProg) : termExercise(ctx, lesson, ex, i, paintProg)));
  // Projects and lessons with a `why`: after the student opens the solution, explain why it is correct.
  [...exEl.children].forEach((card, i) => { const ex = lesson.ex[i]; const sb = card.querySelector('.sol'); if (sb && ex && ex.why) sb.addEventListener('click', () => { const m = card.querySelector('.msg'); if (m && !m.querySelector('.why')) m.insertAdjacentHTML('beforeend', '<div class="why sm" style="margin-top:10px;line-height:1.7;border-top:1px solid var(--line);padding-top:8px"><b>Why this is correct</b><br>' + E(ex.why) + '</div>'); }); });
  // Attempts and solution tracking: wrong Check results are counted, retries are unlimited, the solution can be opened any time.
  [...exEl.children].forEach((card, i) => { const ex = lesson.ex[i]; const m = card.querySelector('.msg'); if (!m || !ex) return; const L = learnState(ctx); let busy = false;
    new MutationObserver(() => { if (busy) return; const er = m.querySelector('.err'); if (er && /^Not yet/.test(er.textContent) && !m.querySelector('.again')) { busy = true; L.tries = L.tries || {}; L.tries[ex.id] = (L.tries[ex.id] || 0) + 1; m.insertAdjacentHTML('beforeend', `<div class="again xs mu" style="margin-top:6px">Attempt ${L.tries[ex.id]}. Change your code and press Check again as many times as you like, or open the solution.</div>`); ctx.save(); paintProg(); busy = false; } }).observe(m, { childList: true });
    const sb = card.querySelector('.sol'); if (sb) sb.addEventListener('click', () => { L.seen = L.seen || {}; if (!L.seen[ex.id]) { L.seen[ex.id] = true; ctx.save(); } }); });
}



// ---------- MySQL (compatibility mode, SIMULATED) and PostgreSQL (PGlite, REAL) exercises ----------
// Each exercise has its own `setup` script in that dialect. The learner's SQL and the reference solution run on identical fresh databases and the results are compared.
let _myLib = null;
async function runDialect(engine, setup, sql, statusCb) {
  if (engine === 'my') {
    _myLib = _myLib || await window.initSqlJs({ locateFile: f => 'vendor/' + f });
    const db = new _myLib.Database(); myFuncs(db);
    try { if (setup) runMyOn(db, setup); const r = runMyOn(db, sql); const last = r.sets[r.sets.length - 1]; return { columns: last ? last.columns : [], values: last ? last.values : [], notes: r.notes }; } finally { db.close(); }
  }
  const pg = await getPg(statusCb);
  await pg.exec('DROP SCHEMA IF EXISTS ex CASCADE; CREATE SCHEMA ex; SET search_path TO ex;');
  try {
    if (setup) await pg.exec(setup);
    const rs = await pg.exec(sql); const last = rs[rs.length - 1];
    if (!last || !last.fields) return { columns: [], values: [] };
    const cols = last.fields.map(f => f.name);
    return { columns: cols, values: last.rows.map(r => cols.map(c => { const v = r[c]; return v instanceof Date ? v.toISOString().slice(0, 10) : typeof v === 'bigint' ? Number(v) : (v !== null && typeof v === 'object') ? JSON.stringify(v) : v; })) };
  } finally { try { await pg.exec('SET search_path TO public;'); } catch (e) { } }
}
export const __runDialect = runDialect;
const resTable = r => !r.columns.length ? '<div class="mu sm">OK (no rows returned)</div>' : `<div class="tblw"><table><thead><tr>${r.columns.map(c => `<th>${E(c)}</th>`).join('')}</tr></thead><tbody>${r.values.slice(0, 100).map(x => `<tr>${x.map(v => `<td>${v === null ? '<span class="mu">NULL</span>' : E(String(v).slice(0, 120))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
export function dbExercise(ctx, lesson, ex, i, paintProg) {
  const my = lesson.engine === 'my';
  const d = document.createElement('div'); d.className = 'card ex';
  d.innerHTML = `<div class="row"><span class="chip" style="--c:var(--sql)">Exercise ${i + 1}</span><span class="mu xs">${my ? 'MySQL syntax · simulated on SQLite' : 'PostgreSQL · real'}</span><span class="grow"></span><span class="pass chip okc" style="display:none;--c:var(--lx)">${ic('check')}passed</span></div>
  <div class="sm" style="margin:8px 0;line-height:1.6;user-select:text">${md(ex.task)}</div>${ex.setup ? `<details class="xs mu"><summary>Tables for this exercise</summary><pre class="pyout mono">${E(ex.setup.trim())}</pre></details>` : ''}<div class="edslot"></div>
  <div class="row" style="flex-wrap:wrap;margin-top:10px"><span class="btn sm run">${ic('run')}Run</span><span class="btn sm chk" style="--c:var(--lx)">${ic('check')}Check</span><span class="btn sm ghost hnt">${E(ctx.t('hint'))}</span><span class="btn sm ghost sol">${E(ctx.t('solution'))}</span></div>
  <div class="msg sm" style="margin-top:8px"></div><div class="out"></div>`;
  const S = sess[ex.id] = sess[ex.id] || { code: (ctx.state.learn && ctx.state.learn.code && ctx.state.learn.code[ex.id]) || '' };
  const ed = makeEditor(S.code, v => { S.code = v; const L = learnState(ctx); (L.code = L.code || {})[ex.id] = v; ctx.save(); }, { minh: 90, hl: Q.highlight });
  d.querySelector('.edslot').appendChild(ed);
  const msg = d.querySelector('.msg'), out = d.querySelector('.out'); watchMsg(msg); const up = () => { d.querySelector('.pass').style.display = exDone(ctx, ex.id) ? '' : 'none'; }; up();
  const go = async check => {
    msg.textContent = 'Running…'; out.innerHTML = '';
    try {
      const u = await runDialect(lesson.engine, ex.setup, ed.ta.value, s => { msg.textContent = s; });
      out.innerHTML = resTable(u);
      if (!check) { msg.innerHTML = 'Ran.' + (u.notes && u.notes.length ? ' <span class="mu xs">' + E(u.notes.join(' ')) + '</span>' : '') + ' Press Check to test your answer.'; return; }
      const a = await runDialect(lesson.engine, ex.setup, ex.solution);
      const ok = Q.sameResult({ columns: a.columns, values: a.values }, { columns: u.columns, values: u.values }, !!ex.ordered);
      if (ok) { msg.innerHTML = '<span class="okc">Correct. Well done.</span>'; markDone(ctx, lesson, ex); up(); paintProg(); } else msg.innerHTML = '<span class="err">Not yet.</span> The result differs from the expected one (columns, rows or order' + (ex.ordered ? '' : ' of columns') + ').';
    } catch (e) { const t = String(e && e.message || e); msg.innerHTML = `<span class="err">Error.</span> ${E(t)}`; }
  };
  d.querySelector('.run').onclick = () => go(false); d.querySelector('.chk').onclick = () => go(true);
  d.querySelector('.hnt').onclick = () => { msg.innerHTML = '<b>Hint:</b> ' + E(ex.hint || ''); };
  d.querySelector('.sol').onclick = () => { msg.innerHTML = '<b>Solution:</b><pre class="pyout mono">' + E(ex.solution) + '</pre><span class="btn sm ghost useit">Put it in the editor</span>'; msg.querySelector('.useit').onclick = () => { ed.setValue(ex.solution); S.code = ex.solution; }; };
  return d;
}
// ---------- Config exercise (structure checked by patterns, nothing executed) ----------
function cfgExercise(ctx, lesson, ex, i, paintProg) {
  const d = document.createElement('div'); d.className = 'card ex';
  d.innerHTML = `<div class="row"><span class="chip" style="--c:var(--nb)">Exercise ${i + 1}</span><span class="mu xs">${E(ex.lang || 'text')} · checked by pattern, not run</span><span class="grow"></span><span class="pass chip okc" style="display:none;--c:var(--lx)">${ic('check')}passed</span></div>
  <div class="sm" style="margin:8px 0;line-height:1.6;user-select:text">${arTask(lesson, i)}${md(ex.task)}</div><div class="edslot"></div>
  <div class="row" style="flex-wrap:wrap;margin-top:10px"><span class="btn sm chk" style="--c:var(--lx)">${ic('check')}Check</span><span class="btn sm ghost hnt">${E(ctx.t('hint'))}</span><span class="btn sm ghost sol">${E(ctx.t('solution'))}</span></div><div class="msg sm" style="margin-top:8px"></div>`;
  const S = sess[ex.id] = sess[ex.id] || { code: (ctx.state.learn && ctx.state.learn.code && ctx.state.learn.code[ex.id]) || ex.starter || '' };
  const ed = makeEditor(S.code, v => { S.code = v; const L = learnState(ctx); (L.code = L.code || {})[ex.id] = v; ctx.save(); }, { minh: 120, hl: x => E(x) });
  d.querySelector('.edslot').appendChild(ed);
  const msg = d.querySelector('.msg'); watchMsg(msg); const up = () => { d.querySelector('.pass').style.display = exDone(ctx, ex.id) ? '' : 'none'; }; up();
  d.querySelector('.chk').onclick = () => { const t = ed.ta.value; let e = null; try { e = ex.test(t); } catch (x) { e = 'Could not check this.'; }
    if (/\t/.test(t) && ex.lang === 'yaml') e = 'YAML cannot use tab characters. Use spaces.';
    if (e) msg.innerHTML = `<span class="err">Not yet.</span> ${E(e)}`; else { msg.innerHTML = '<span class="okc">Correct. Well done.</span>'; markDone(ctx, lesson, ex); up(); paintProg(); } };
  d.querySelector('.hnt').onclick = () => { msg.innerHTML = '<b>Hint:</b> <span class="mono" style="white-space:pre-wrap">' + E(ex.hint || '') + '</span>'; };
  d.querySelector('.sol').onclick = () => { msg.innerHTML = '<b>Solution:</b><pre class="pyout mono">' + E(ex.solution) + '</pre><span class="btn sm ghost useit">Put it in the editor</span>'; msg.querySelector('.useit').onclick = () => { ed.setValue(ex.solution); S.code = ex.solution; }; };
  return d;
}

// ---------- SQL exercise (real SQLite via sql.js) ----------
const dbCache = {}; let sqlLibP = null;
async function sqlDb(name) {
  sqlLibP = sqlLibP || window.initSqlJs({ locateFile: f => 'vendor/' + f });
  const lib = await sqlLibP;
  if (!dbCache[name]) dbCache[name] = new Uint8Array(await (await fetch('data/' + name)).arrayBuffer());
  return { lib, bytes: dbCache[name] };
}
function sqlTable(res) {
  if (!res) return '<div class="mu sm">(no rows)</div>';
  const rows = res.values.slice(0, 50);
  return `<div style="overflow:auto;max-height:240px;margin-top:8px"><table class="rt"><tr>${res.columns.map(c => `<th>${E(c)}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(v => `<td>${v === null ? '<i class="mu">NULL</i>' : E(String(v))}</td>`).join('')}</tr>`).join('')}</table></div><div class="mu xs">${res.values.length} row(s)${res.values.length > 50 ? ', showing 50' : ''}</div>`;
}
export function sqlExercise(ctx, lesson, ex, i, paintProg) {
  const d = document.createElement('div'); d.className = 'card ex';
  d.innerHTML = `<div class="row"><span class="chip" style="--c:var(--sql)">Exercise ${i + 1}</span><span class="mu xs">${E(ex.db.replace('_Training.db', ''))} database</span><span class="grow"></span><span class="pass chip okc" style="display:none;--c:var(--lx)">${ic('check')}passed</span></div>
  <div class="sm" style="margin:8px 0;line-height:1.6;user-select:text">${arTask(lesson, i)}${md(ex.task)}</div><div class="edslot"></div>
  <div class="row" style="flex-wrap:wrap;margin-top:10px"><span class="btn sm run">${ic('run')}Run</span><span class="btn sm chk" style="--c:var(--lx)">${ic('check')}Check</span><span class="btn sm ghost hnt">${E(ctx.t('hint'))}</span><span class="btn sm ghost sol">${E(ctx.t('solution'))}</span></div>
  <div class="msg sm" style="margin-top:8px"></div><div class="out"></div>`;
  const S = sess[ex.id] = sess[ex.id] || { code: (ctx.state.learn && ctx.state.learn.code && ctx.state.learn.code[ex.id]) || '' };
  const ed = makeEditor(S.code, v => { S.code = v; const L = learnState(ctx); (L.code = L.code || {})[ex.id] = v; ctx.save(); }, { minh: 90, hl: Q.highlight });
  d.querySelector('.edslot').appendChild(ed);
  const msg = d.querySelector('.msg'), out = d.querySelector('.out'); watchMsg(msg); const up = () => { d.querySelector('.pass').style.display = exDone(ctx, ex.id) ? '' : 'none'; }; up();
  const runIt = async check => {
    msg.textContent = 'Running…'; out.innerHTML = '';
    try {
      const { lib, bytes } = await sqlDb(ex.db); const sql = ed.ta.value.trim(); if (!sql) { msg.textContent = 'Write a query first.'; return; }
      const db = new lib.Database(new Uint8Array(new Uint8Array(bytes))); let r;
      try { const rs = db.exec(sql); r = rs[rs.length - 1]; } catch (e) { let schema = {}; try { db.exec("SELECT name FROM sqlite_master WHERE type='table'")[0].values.forEach(([t]) => { schema[t] = db.exec(`PRAGMA table_info("${t}")`)[0].values.map(x => ({ n: x[1], t: x[2] })); }); } catch (x) { }
        let ex2 = ''; try { ex2 = Q.explainError(e.message, { tables: Object.keys(schema).map(k => ({ name: k, cols: (schema[k] || []).map(c => c.n || c.name || c) })) }, sql); } catch (x) { } msg.innerHTML = errBox({ title: e.message, why: typeof ex2 === 'string' ? ex2 : (ex2 && (ex2.fix || ex2.why)) || '', raw: e.message, ar: arSql(e.message) }); db.close(); return; }
      db.close(); out.innerHTML = sqlTable(r);
      if (!check) { msg.textContent = 'Ran. Press Check to test your answer.'; return; }
      const c = Q.checkExercise(lib, bytes, { solution: ex.solution }, sql);
      if (c.ok) { msg.innerHTML = '<span class="okc">Correct. Well done.</span>'; markDone(ctx, lesson, ex); up(); paintProg(); } else msg.innerHTML = `<span class="err">Not yet.</span> ${E(c.msg || 'The result differs from the expected one.')}`;
    } catch (e) { msg.textContent = String(e && e.message || e); }
  };
  d.querySelector('.run').onclick = () => runIt(false); d.querySelector('.chk').onclick = () => runIt(true);
  d.querySelector('.hnt').onclick = () => { msg.innerHTML = '<b>Hint:</b> ' + E(ex.hint || ''); };
  d.querySelector('.sol').onclick = () => { msg.innerHTML = '<b>Solution:</b><pre class="pyout mono">' + E(ex.solution) + '</pre><span class="btn sm ghost useit">Put it in the editor</span>'; msg.querySelector('.useit').onclick = () => { ed.setValue(ex.solution); S.code = ex.solution; }; };
  return d;
}

// ---------- Python exercise ----------
export function pyExercise(ctx, lesson, ex, i, paintProg) {
  const d = document.createElement('div'); d.className = 'card ex'; const done = () => exDone(ctx, ex.id);
  d.innerHTML = `<div class="row"><span class="chip" style="--c:var(--nb)">Exercise ${i + 1}</span><span class="grow"></span><span class="pass chip okc" style="display:none;--c:var(--lx)">${ic('check')}passed</span></div>
  <div class="sm" style="margin:8px 0;line-height:1.6;user-select:text">${arTask(lesson, i)}${md(ex.task)}</div><div class="edslot"></div>
  <div class="row" style="flex-wrap:wrap;margin-top:10px"><span class="btn sm run">${ic('run')}Run</span><span class="btn sm chk" style="--c:var(--lx)">${ic('check')}Check</span><span class="btn sm ghost trc">${ic('debug')}Trace</span><span class="btn sm ghost hnt">${E(ctx.t('hint'))}</span><span class="btn sm ghost sol">${E(ctx.t('solution'))}</span></div>
  <div class="msg sm" style="margin-top:8px"></div><div class="out"></div><div class="trace"></div>`;
  const key = ex.id; const S = sess[key] = sess[key] || { code: (ctx.state.learn && ctx.state.learn.code && ctx.state.learn.code[key]) || ex.starter || '' };
  const ed = makeEditor(S.code, v => { S.code = v; const L = learnState(ctx); (L.code = L.code || {})[key] = v; ctx.save(); }, { minh: 110 });
  d.querySelector('.edslot').appendChild(ed);
  const msg = d.querySelector('.msg'), out = d.querySelector('.out'), tr = d.querySelector('.trace'); watchMsg(msg);
  const upPass = () => { d.querySelector('.pass').style.display = done() ? '' : 'none'; };
  upPass();
  const showExplain = (err) => { const x = explainPy(err); msg.innerHTML = errBox({ title: x.title, why: x.why, fix: x.fix, line: x.line, raw: String(err || '').trim().split('\n').slice(-6).join('\n'), ar: arPy(x.type) }); reveal(msg.firstChild); };
  const exec = async (check) => {
    msg.textContent = 'Running…'; out.innerHTML = ''; tr.innerHTML = '';
    const outs = []; const paint = () => renderOut(out, outs, { noExplain: true });
    let stdout = '', errTxt = null, figs = 0, fail = null;
    try {
      const r = await pyRun({ mode: 'cell', code: ed.ta.value, files: {}, bins: {}, reset: true, sync: false, stdin: '' }, { onOut: (s, e) => { pushText(outs, s, e); if (!e) stdout += s; paint(); } });
      if (r.err) { errTxt = r.err; outs.push({ k: 'err', s: r.err }); } else if (r.res) outs.push({ k: r.res[0] === 'html' ? 'html' : 'res', s: r.res[1] });
      for (const f of r.figs || []) { outs.push({ k: 'img', s: f }); figs++; } paint();
      if (errTxt) { showExplain(errTxt); return; }
      if (!check) { msg.textContent = 'Ran without errors. Press Check to test your answer.'; return; }
      if (ex.out && !new RegExp(ex.out, 'm').test(stdout)) fail = 'The output is not what the task asks for yet.';
      if (!fail && ex.checkFig && !figs) fail = 'No figure was drawn. Call a plot function, then run again.';
      if (!fail && ex.test) { const t = await pyRun({ mode: 'cell', code: ex.test, files: {}, bins: {}, sync: false, stdin: '' }, {}); if (t.err) { const last = t.err.trim().split('\n').pop(); fail = last.replace(/^AssertionError:?\s*/, '') || 'A check failed.'; if (/NameError/.test(last)) fail = 'A name the task asks for is missing: ' + last.replace('NameError: ', ''); } }
      if (fail) { msg.innerHTML = `<span class="err">Not yet.</span> ${E(fail)}`; }
      else { msg.innerHTML = '<span class="okc">Correct. Well done.</span>'; markDone(ctx, lesson, ex); upPass(); paintProg(); }
    } catch (e) { if (e && e.stopped) msg.textContent = 'Stopped.'; else msg.innerHTML = errPlain(String(e && e.message || e) + ' (the Python engine could not run. If this is the first Python run, the one-time Python pack may still need to download in Settings.)', { title: 'خطأ في تشغيل بايثون', why: 'المحرك مقدرش يشغّل الكود. لو ده أول تشغيل لبايثون ممكن تحتاج تنزّل حزمة بايثون مرة واحدة من الإعدادات.', fix: 'جرّب تاني، أو افتح الإعدادات وراجع حزمة بايثون.' }); }
  };
  d.querySelector('.run').onclick = () => exec(false); d.querySelector('.chk').onclick = () => exec(true);
  d.querySelector('.hnt').onclick = () => { msg.innerHTML = '<b>Hint:</b> ' + E(ex.hint); };
  d.querySelector('.sol').onclick = () => { msg.innerHTML = '<b>Solution:</b><pre class="pyout mono">' + E(ex.sol) + '</pre><span class="btn sm ghost useit">Put it in the editor</span>'; msg.querySelector('.useit').onclick = () => { ed.setValue(ex.sol); S.code = ex.sol; }; };
  d.querySelector('.trc').onclick = async () => {
    msg.textContent = 'Tracing…'; tr.innerHTML = ''; out.innerHTML = '';
    try {
      const r = await pyRun({ mode: 'trace', code: ed.ta.value, files: {}, bins: {}, reset: true, sync: false, stdin: '' }, {});
      const j = JSON.parse(r.res[1]); msg.textContent = '';
      if (!j.steps.length && j.err) return showExplain(j.err);
      traceUI(ctx, tr, ed.ta.value, j, showExplain);
    } catch (e) { msg.textContent = e && e.stopped ? 'Stopped.' : String(e && e.message || e); }
  };
  return d;
}

// ---------- Terminal exercise (shell / git / docker simulators) ----------
function termExercise(ctx, lesson, ex, i, paintProg) {
  const d = document.createElement('div'); d.className = 'card ex'; const mk = SIMS[lesson.engine];
  const S = sess[ex.id] = sess[ex.id] || { sim: null, out: '', hist: [] };
  const fresh = () => { S.sim = mk(); if (ex.setup) ex.setup(S.sim); S.out = `[${ENG[lesson.engine][1]} - SIMULATED. Type a command.]\n`; };
  if (!S.sim) fresh();
  d.innerHTML = `<div class="row"><span class="chip" style="--c:var(--lx)">Exercise ${i + 1}</span><span class="grow"></span><span class="pass chip" style="display:none;--c:var(--lx)">${ic('check')}passed</span></div>
  <div class="sm" style="margin:8px 0;line-height:1.6;user-select:text">${arTask(lesson, i)}${md(ex.task)}</div>
  <div class="termbox" style="height:200px"></div>
  <div class="row" style="margin-top:6px"><span class="mono mu xs pr"></span><input class="inp mono ln" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" style="flex:1"><span class="btn sm go">${ic('run')}</span></div>
  <div class="row" style="flex-wrap:wrap;margin-top:8px"><span class="btn sm ghost hnt">${E(ctx.t('hint'))}</span><span class="btn sm ghost sol">${E(ctx.t('solution'))}</span><span class="btn sm ghost danger rst">${ic('reset')}${E(ctx.t('reset'))}</span>${(lesson.engine === 'sh' || lesson.engine === 'git') ? '<span class="btn sm ghost rt">Try in real Linux</span>' : ''}</div><div class="msg sm" style="margin-top:8px"></div>`;
  const o = d.querySelector('.termbox'), inp = d.querySelector('.ln'), pr = d.querySelector('.pr'), msg = d.querySelector('.msg');
  const paint = () => { o.textContent = S.out; pr.textContent = S.sim.prompt ? S.sim.prompt() : '$'; o.scrollTop = o.scrollHeight; d.querySelector('.pass').style.display = exDone(ctx, ex.id) ? '' : 'none'; };
  paint();
  const run = () => {
    const line = inp.value; inp.value = ''; if (!line.trim()) return;
    S.out += (S.sim.prompt ? S.sim.prompt() : '$ ') + line + '\n'; S.hist.push(line);
    const r = S.sim.run(line); if (r.clear) S.out = ''; else { S.out += (r.out || '') + (r.err || ''); if (S.out.length > 20000) S.out = S.out.slice(-15000); }
    let ok = false; try { ok = ex.check(S.sim, line.trim(), r.out || '', r); } catch (e) { ok = false; }
    if (ok && (!exDone(ctx, ex.id) || (learnState(ctx).viaSol || {})[ex.id])) { markDone(ctx, lesson, ex, line.trim()); msg.innerHTML = '<span class="okc">Correct. Exercise passed.</span>'; paintProg(); }
    paint();
  };
  d.querySelector('.go').onclick = run; inp.addEventListener('keydown', e => { if (e.key === 'Enter') run(); else if (e.key === 'ArrowUp' && S.hist.length) inp.value = S.hist[S.hist.length - 1]; });
  d.querySelector('.hnt').onclick = () => { msg.innerHTML = '<b>Hint:</b> ' + E(ex.hint); };
  d.querySelector('.sol').onclick = () => { msg.innerHTML = '<b>Solution:</b><pre class="pyout mono">' + E(ex.sol) + '</pre>'; };
  d.querySelector('.rst').onclick = () => { fresh(); msg.textContent = 'Reset.'; paint(); };
  const rt = d.querySelector('.rt'); if (rt) rt.onclick = () => { openTerminalWith(String(ex.sol || '').split('\n').filter(Boolean).join(' && ')); msg.innerHTML = '<span class="mu">Opens the real terminal with the solution typed, not run. Real Linux may differ from the simulator (folders, files).</span>'; };
  return d;
}

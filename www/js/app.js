import * as C from './core.js';
import { TEMPLATES, ROTATION_DEFAULT } from './templates.js';
import { renderProjects } from './projects.js';
import { t, setLang, getLang } from './i18n.js';
import { esc, ic, $, $$, COLORS, toast, sheet, makeBridge, fmtDate, download } from './util.js';
import { renderSql } from './sqlstudio.js';
import { renderLinux } from './alpine.js';
import { renderData } from './datahub.js';
import { renderPython, setPySeg } from './py.js';
import { renderJupyter } from './jup.js';
import { openReview, allCards, openQuiz, quizDecks, bankCards } from './flash.js';
import { openGithub } from './gh.js';
import { acState } from './ac.js';
import { updateCard, bindUpdate, autoCheck, updateBanner, updateIcon } from './upd.js';
import { installGlobalErrors } from './errui.js';
import { PDFS } from './chapters_pdf.js';
import { renderLesson, hasLesson, lessonProgress, lessonCount, groupProgress, progText } from './learn.js';
import { readPackFile, applyPack } from './packs.js';
import { THEMES } from './themes.js';
import { planHeader, planModExtra, planOpenInitial, stepExtra, ensureBundled, bindPlan, autoCheck as planAutoCheck, checkRemote, planHomeCard } from './plan.js';
import { startHereHtml, backupReminderHtml, restoreTest, openDrill, openOffline, openSearch, offlineStatus } from './extras.js';
import { offlineCardHtml, mountOfflineCard } from './offpack.js';
import { terminalCardHtml, mountTerminalCard } from './term.js';
import { updateRowsHtml, mountUpdateRows } from './updall.js';
import { downloadsHtml, mountDownloads } from './downloads.js';
import { initKeyboard } from './kbd.js';

const B = makeBridge();
B.on('pdfget', v => { let d; try { d = JSON.parse(v); } catch (e) { return; } const k = d.id; if (!PDFS[k]) return; if (d.err) { PDFST[k] = { err: d.err }; shell(); } else if (d.done) { PDFST[k] = { done: true, uri: d.uri }; shell(); } });
const ctx = { B, esc, ic, t, toast, sheet, C, TEMPLATES, ui: { tab: 'home', area: null, open: {}, view: {} } };
window.__ctx = ctx;
let kv, state, saveTimer, backupTimer, lastBackupWrite = 0;

// ---------- persistence ----------
async function loadState() {
  const raw = await kv.get('state');
  if (!raw) return null;
  return raw;
}
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => { await kv.set('state', state); }, 150);
  clearTimeout(backupTimer);
  if (state.settings.autoBackup) backupTimer = setTimeout(() => autoBackup(), 20000);
}
ctx.save = save;
ctx.kv = () => kv;

async function collectExtra() {
  const extra = { datasets: {} };
  let total = 0; const CAP = 8 * 1024 * 1024;
  for (const d of state.datasets) {
    const v = await kv.get('ds:' + d.id); if (!v) continue;
    if (total + v.length > CAP) { d.skippedInBackup = true; continue; } d.skippedInBackup = false; total += v.length; extra.datasets[d.id] = v;
  }
  return extra;
}
async function writeBackupFile(kind) {
  const extra = await collectExtra();
  const text = C.makeBackup(state, extra); const name = C.backupName(new Date(), kind);
  const r = await B.write(name, text);
  if (r === 'ok') {
    state.meta.lastBackupAt = Date.now(); state.meta.lastBackupName = name; await kv.set('state', state);
    const names = (await B.list()).map(x => x.name); for (const n of C.pruneList(names, 10, 14)) await B.del(n);
  }
  return { r, name, text };
}
async function autoBackup() {
  if (!B.info().hasFolder) return; if (Date.now() - lastBackupWrite < 10 * 60 * 1000) return; lastBackupWrite = Date.now();
  try { await writeBackupFile('auto'); if ($('#bk-status')) renderSettingsStatus(); } catch (e) { }
}
ctx.backupNow = async () => {
  if (!B.info().hasFolder) { toast('Choose a backup folder first'); return null; }
  const x = await writeBackupFile('manual'); toast(x.r === 'ok' ? 'Backup saved: ' + x.name : 'Backup failed: ' + x.r); return x;
};
ctx.exportBackupFile = async () => { const extra = await collectExtra(); B.exportFile(C.backupName(new Date(), 'manual'), 'application/json', C.makeBackup(state, extra)); };
ctx.applyBackupText = async text => {
  const p = C.parseBackup(text);
  if (B.info().hasFolder) await writeBackupFile('manual');   // safety copy of current state
  state = C.mergeAll(p.state, TEMPLATES).state;
  for (const [id, v] of Object.entries(p.extra.datasets || {})) await kv.set('ds:' + id, v);
  ctx.state = state; setLang(state.settings.lang); applyTheme(); await kv.set('state', state); return p.meta;
};

// ---------- theme ----------
function applyTheme() {
  document.documentElement.dataset.theme = state.settings.theme || 'midnight';
  document.body.className = 'glow-' + state.settings.glow + '';
  document.documentElement.lang = getLang(); document.documentElement.dir = 'ltr';
}
ctx.applyTheme = applyTheme;

// ---------- shell ----------
const TABS = [['home', 'today', 'plan'], ['proj', 'cards', 'plan'], ['sql', 'sql', 'sql'], ['nb', 'notebook', 'nb'], ['jup', 'folder', 'plan'], ['lx', 'linux', 'lx'], ['data', 'data', 'data']];
const TABNAME = { proj: 'projects', home: 'home', sql: 'sql', nb: 'python', jup: 'jupTab', lx: 'linux', data: 'data' };
function shell() {
  const tab = ctx.ui.tab;
  $('#app').innerHTML = `<div class="app"><div id="main" style="flex:1;display:flex;flex-direction:column;min-height:0"></div>
  <div class="nav">${TABS.map(([k, i, c]) => `<a data-act="tab" data-v="${k}" class="${tab === k ? 'on' : ''}" style="--c:var(--${c})">${ic(i)}${esc(t(TABNAME[k]))}</a>`).join('')}</div></div>`;
  const main = $('#main'); ctx.main = main;
  if (ctx.ui.lesson && tab === 'home') renderLesson(ctx, main, ctx.ui.lesson);
  else if (tab === 'home') ctx.ui.area ? renderArea(main) : renderHome(main);
  else if (tab === 'proj') renderProjects(ctx, main);
  else if (tab === 'sql') renderSql(ctx, main);
  else if (tab === 'nb') renderPython(ctx, main);
  else if (tab === 'jup') renderJupyter(ctx, main);
  else if (tab === 'lx') renderLinux(ctx, main);
  else if (tab === 'data') renderData(ctx, main);
  else if (tab === 'settings') renderSettings(main);
}
// The GenAI lesson pack loads after first paint (learn.js gaiReady); refresh home so
// its practice chips and lesson counts appear. It can land before boot finishes
// (state still undefined), so wait for state, and skip if a lesson view opened meanwhile.
document.addEventListener('dl:gai', () => {
  const apply = () => { if (ctx.ui.tab === 'home' && !ctx.ui.lesson) shell(); };
  if (state) apply();
  else { const w = setInterval(() => { if (state) { clearInterval(w); apply(); } }, 120); }
});
ctx.shell = shell;
ctx.setState = async s => { state = s; ctx.state = s; await kv.set('state', s); };
ctx.backupFile = k => writeBackupFile(k);
ctx.hasFolder = () => !!(B.info() || {}).hasFolder;
ctx.go = (tab, extra = {}) => { Object.assign(ctx.ui, { tab }, extra); shell(); };

window.__back = () => {
  if (ctx.ui.lesson) { ctx.ui.lesson = null; if (ctx.ui.fromProj) { ctx.ui.fromProj = false; ctx.go('proj'); } else shell(); return true; }
  if (ctx.ui.tab === 'proj' && ctx.ui.ptopic) { ctx.ui.ptopic = null; shell(); return true; }
  if (document.querySelector('.sheetm')) { document.querySelector('.sheetm').remove(); return true; }
  if (ctx.ui.tab === 'settings') { ctx.go('home'); return true; }
  if (ctx.ui.tab === 'home' && ctx.ui.area) { ctx.ui.area = null; shell(); return true; }
  if (ctx.ui.tab !== 'home') { ctx.go('home'); return true; }
  return false;
};

// ---------- Home ----------
function top(title, right = '') { return `<div class="top"><h1>${esc(title)}</h1>${right}</div>`; }
function tabBar(areaIds) { return ''; }
function dueCards() { const st = state.fc || {}; const n = Date.now(); return allCards(ctx).filter(c => !st[c.id] || st[c.id].due <= n).length; }
const hiddenSet = () => new Set((state.settings.hiddenAreas || []).filter(id => state.areas[id]));
function themeIcon() {
  const dark = (THEMES.find(x => x[0] === (state.settings.theme || 'midnight')) || [0, 0, 1])[2] === 1;
  const l = dark ? 'Switch to light theme' : 'Switch to dark theme';
  return `<div class="iconbtn" data-act="themetog" title="${l}" aria-label="${l}">${ic(dark ? 'moon' : 'sun')}</div>`;
}
function focusBar(hid, total, armyOn) {
  const active = hid.size > 0;
  return `<div class="focusbar"><span class="fchip ${active ? 'on' : ''}" data-act="focus">${ic('focus')}<b>Focus</b>${active ? `<i>${total - hid.size}/${total}</i>` : ''}</span><span class="fchip ${armyOn ? 'on' : ''}" data-act="army" style="--c:var(--nb)">${esc(armyOn ? t('armyOn') : t('armyOff'))}</span>${active ? '<span class="fchip ghost" data-act="showall">Show all</span>' : ''}<span class="fchip" data-act="search">${ic('search')}<b>Search</b></span><span class="fchip ${offlineStatus(ctx).ready ? 'on' : ''}" data-act="offline" style="--c:var(--ok,#34d399)"><b>${offlineStatus(ctx).ready ? 'Offline ready' : 'Offline'}</b></span></div>`;
}
function hiddenCard(hid) {
  if (!hid.size) return '';
  return `<div class="card hidc"><div class="mu xs" style="margin-bottom:8px">Hidden courses (${hid.size}). Your progress is kept. Tap to bring one back.</div><div class="row" style="flex-wrap:wrap;gap:8px">${[...hid].map(id => { const a = state.areas[id]; return `<span class="fchip" data-act="unhide" data-v="${esc(id)}" style="--c:var(--${a.color})"><span style="color:var(--c);display:flex">${ic(a.icon)}</span><b>${esc(a.name)}</b>${ic('eye')}</span>`; }).join('')}</div></div>`;
}
function openFocus() {
  const ids = Object.keys(state.areas);
  const rows = () => { const hid = hiddenSet(); return ids.map(id => { const a = state.areas[id], p = C.areaProgress(a, state.settings.armyFilter), on = !hid.has(id);
    return `<div class="frow ${on ? '' : 'off'}" data-fz="${esc(id)}" style="--c:var(--${a.color},var(--plan))"><span class="fic" style="color:var(--c)">${ic(a.icon, 'glow')}</span><div class="grow"><b class="sm">${esc(a.name)}</b><div class="mu xs">${p.done}/${p.counted} done · ${p.left} ${esc(t('left'))}</div></div><span class="fsw ${on ? 'on' : ''}"><u></u></span></div>`; }).join(''); };
  sheet(`<div class="h2">Focus</div><div class="mu xs" style="line-height:1.5;margin-bottom:10px">Choose what to show on Home. Hidden courses keep all their progress and come back any time.</div><div id="fz-list">${rows()}</div><div class="row" style="margin-top:12px"><span class="btn ghost" id="fz-all">Show all</span><span class="btn grow" id="fz-ok">Done</span></div>`, (root, close) => {
    const done = () => { ctx.ui.anim = true; close(); shell(); };
    root.querySelector('#fz-list').onclick = e => { const r = e.target.closest('[data-fz]'); if (!r) return; const id = r.dataset.fz, hid = hiddenSet();
      if (hid.has(id)) hid.delete(id); else { if (hid.size >= ids.length - 1) return toast('Keep at least one course visible'); hid.add(id); }
      state.settings.hiddenAreas = [...hid]; save(); r.classList.toggle('off', hid.has(id)); r.querySelector('.fsw').classList.toggle('on', !hid.has(id)); };
    root.querySelector('#fz-all').onclick = () => { state.settings.hiddenAreas = []; save(); root.querySelector('#fz-list').innerHTML = rows(); };
    root.querySelector('#fz-ok').onclick = done; });
}
function renderHome(el) {
  const armyOn = state.settings.armyFilter;
  const hid = hiddenSet();
  const rank = id => id === 'mysql' ? 0 : id === 'pgsql' ? 1 : id === 'sql' ? 1000 : 100;
  const ids = Object.keys(state.areas).filter(id => !hid.has(id)).sort((x, y) => rank(x) - rank(y));
  const pop = ctx.ui.anim ? ' pop' : ''; ctx.ui.anim = false;
  const recent = (state.recent || []).slice(0, 4).map(r => { const a = state.areas[r.a]; const f = a && !hid.has(r.a) && C.findStep(a, r.s); return f ? { a, f } : null; }).filter(Boolean);
  const last = recent[0];
  el.innerHTML = `${top(t('overview'), `${updateIcon(ctx)}${themeIcon()}<div class="iconbtn" data-act="tab" data-v="settings" title="Settings" aria-label="Settings">${ic('settings')}</div>`)}
  <div class="content" style="--c:var(--plan)">
  <div class="card" style="border-color:color-mix(in srgb,var(--plan) 45%,var(--line))">
   ${last ? `<div class="mu xs">${esc(t('continue'))}</div><div style="font-size:16px;font-weight:700;margin:4px 0 10px">${esc(last.a.name)} · ${esc(last.f.s.title)}</div><span class="btn sm" data-act="area" data-v="${esc(last.a.id)}">${ic('chev')}${esc(last.a.name)}</span>` : `<div class="mu">${esc(t('nothing'))}</div>`}
  </div>
  ${updateBanner(ctx)}
  ${backupReminderHtml(ctx)}
  ${planHomeCard(ctx)}
  ${startHereHtml(ctx)}
  <div class="card" style="border-color:color-mix(in srgb,var(--lx) 50%,var(--line));background:linear-gradient(135deg,color-mix(in srgb,var(--lx) 14%,var(--s2)),var(--s1))"><div class="row" style="margin-bottom:4px"><span style="color:var(--lx)">${ic('bolt', 'glow')}</span><b class="grow" style="font-size:16px">Free mode</b><span class="chip" style="--c:var(--lx)">no lessons</span></div><div class="mu xs" style="line-height:1.6;margin-bottom:10px">Skip the lessons. Write and run your own Python, SQL and shell, with your own files and folders.</div><div class="row" style="flex-wrap:wrap"><span class="btn sm" data-act="free" data-v="files">${ic('notebook')}Python files</span><span class="btn sm" data-act="free" data-v="term">${ic('linux')}Terminal</span><span class="btn sm" data-act="free" data-v="nb">${ic('notebook')}Notebook</span><span class="btn sm" data-act="free" data-v="sql">${ic('sql')}SQL</span><span class="btn sm" data-act="free" data-v="lx">${ic('linux')}Alpine Linux</span></div></div>
  <div class="card row" data-act="review" style="padding:12px 14px;cursor:pointer;--c:var(--nb)"><span style="color:var(--nb)">${ic('cards', 'glow')}</span><div class="grow"><b class="sm">Flashcards</b><div class="mu xs">${dueCards()} due today · tap to review</div></div>${ic('chev')}</div>
  ${focusBar(hid, Object.keys(state.areas).length, armyOn)}
  <div class="agrid${pop}" style="display:grid;grid-template-columns:1fr 1fr;gap:12px">${ids.map(id => areaCard(state.areas[id], armyOn)).join('')}</div>
  ${hiddenCard(hid)}
  <div class="card" style="padding:12px"><div class="row"><b class="grow">${esc(t('recent'))}</b></div>
   ${recent.length ? recent.map(r => `<div class="task" data-act="area" data-v="${esc(r.a.id)}"><div class="cb ${r.f.s.state === 'done' ? 'd' : ''}" style="--c:var(--${r.a.color})">${r.f.s.state === 'done' ? ic('check') : ''}</div><div class="grow sm">${esc(r.a.name)} · ${esc(r.f.s.title)}</div></div>`).join('') : `<div class="mu sm">${esc(t('nothing'))}</div>`}</div>
  <div class="card sm mu" style="line-height:1.6">${esc(rotationLine())}</div>
  </div>`;
}
function rotationLine() {
  const r = state.rotation || ROTATION_DEFAULT;
  return `Home until ${r.homeUntil}. Army starts ${r.armyFrom}. Install, restore a test backup and run Termux setup before then. (Edit dates in Settings later.)`;
}
function areaCard(a, armyOn) {
  const p = C.areaProgress(a, armyOn);
  return `<div class="card" data-act="area" data-v="${esc(a.id)}" style="--c:var(--${a.color});padding:12px;cursor:pointer"><div class="row" style="margin-bottom:10px"><span style="color:var(--c)">${ic(a.icon, 'glow')}</span><b class="grow sm">${esc(a.name)}</b></div>
  <div class="row"><div class="ring" style="--p:${p.pct};--c:var(--${a.color})"><b>${p.done}/${p.counted}</b></div><div style="font-size:12px;line-height:1.5"><b style="font-size:15px">${p.left} ${esc(t('left'))}</b><br><span class="mu">${a.modules.length} ${esc(t('modules'))}</span>${courseEx(a)}</div></div></div>`;
}

// ---------- Area / roadmap ----------
function renderArea(el) {
  const a = state.areas[ctx.ui.area]; if (!a) { ctx.ui.area = null; return renderHome(el); }
  planOpenInitial(ctx, a);
  const armyOn = state.settings.armyFilter; const p = C.areaProgress(a, armyOn); const col = `var(--${a.color})`;
  const totSteps = a.modules.reduce((n, m) => n + m.steps.length, 0);
  const visSteps = a.modules.reduce((n, m) => n + m.steps.filter(s => !armyOn || s.army).length, 0);
  const armyEmpty = armyOn && totSteps > 0 && visSteps === 0;
  el.innerHTML = `<div class="top" style="--c:${col}"><div class="iconbtn" data-act="back">${ic('back')}</div><h1 style="font-size:18px">${esc(a.name)}</h1><div class="iconbtn" data-act="addmod" title="${esc(t('addModule'))}">${ic('plus')}</div></div>
  <div class="content" style="--c:${col}">
   <div class="card"><div class="row"><div class="ring" style="--p:${p.pct};--c:${col}"><b>${p.pct}%</b></div><div class="grow"><b style="font-size:17px">${p.left} ${esc(t('left'))}</b><div class="mu sm">${p.done}/${p.counted} ${esc(t('steps'))} ${p.skipped ? '· ' + p.skipped + ' ' + esc(t('skipped')) : ''}</div></div>
   <span class="chip" data-act="army" style="--c:${armyOn ? 'var(--nb)' : 'var(--mu)'};cursor:pointer">${ic('army', '')}${esc(t('armyOnly'))}</span></div></div>
   ${a.id === 'myplan' ? planHeader(ctx, a) : ''}
   ${a.id === 'myplan' ? '' : lessonCount(a.id) ? `<div class="card sm" style="padding:10px 14px;line-height:1.6"><span class="okc">${ic('run')}</span> <b>${lessonCount(a.id)} steps have hands-on practice</b> (tap the green badge). Other steps here are checklist only.</div>` : `<div class="card sm mu" style="padding:10px 14px;line-height:1.6">Checklist only for now: no hands-on lessons in this course yet.</div>`}
   ${armyEmpty ? `<div class="card sm" style="padding:14px;line-height:1.6;border-color:color-mix(in srgb,var(--nb) 55%,var(--line))"><b>${ic('army', '')} Army filter is on</b><div class="mu sm" style="margin:6px 0 10px">It is hiding all ${totSteps} steps in this course. Nothing was deleted; your progress is kept.</div><span class="btn sm" data-act="army">Turn off the army filter</span></div>` : ''}
   ${a.modules.map(m => modHtml(a, m, armyOn, col)).join('')}
  </div>`;
}
function modHtml(a, m, armyOn, col) {
  const mp = C.moduleProgress(m); const open = ctx.ui.open[m.id];
  const steps = m.steps.filter(s => !armyOn || s.army);
  if (armyOn && !steps.length) return '';
  return `<div class="mod"><div class="mh" data-act="togmod" data-v="${esc(m.id)}"><div class="ring" style="--p:${mp.pct};--c:${col};width:38px;height:38px;font-size:10px"><b>${mp.done}/${mp.counted}</b></div><div class="grow"><b class="sm">${esc(m.title)}</b><div class="mu xs">${mp.left} ${esc(t('left'))}</div>${chapEx(m)}${a.id === 'myplan' ? planModExtra(ctx, a, m) : ''}</div><span class="iconbtn" style="width:34px;height:34px" data-act="modmenu" data-v="${esc(m.id)}">${ic('edit')}</span>${ic(open ? 'up' : 'down')}</div>
  ${open ? `<div class="steps">${m.goal ? `<div class="sm" style="padding:4px 2px 8px;line-height:1.6">${esc(m.goal)}</div>` : ''}${m.deliverable ? `<div class="mu xs" style="padding:0 2px 8px;line-height:1.6">${esc(m.deliverable)}</div>` : ''}${pdfRow(m)}${steps.map(s => stepHtml(s, col)).join('')}<div class="step"><span class="btn sm ghost" data-act="addstep" data-v="${esc(m.id)}">${ic('plus')}${esc(t('addStep'))}</span></div></div>` : ''}</div>`;
}
function courseEx(a) { const ids = a.modules.flatMap(m => m.steps.map(s => s.id)).filter(hasLesson); if (!ids.length) return ''; const p = groupProgress(ctx, ids); return `<br><span class="okc">Exercises: ${esc(progText(p))}</span>`; }
const PDFST = {};
function pdfRow(m) {
  const info = PDFS[m.id]; if (!info) return '';
  const st = PDFST[m.id] || {}; const kb = Math.max(1, Math.round(info.b / 1000));
  let right;
  if (st.busy) right = `<span class="mu xs">Downloading…</span>`;
  else if (st.done) right = `<span class="btn sm" data-act="pdfopen" data-v="${esc(m.id)}">Open PDF</span>`;
  else right = `<span class="btn sm ghost" data-act="pdfget" data-v="${esc(m.id)}">${st.err ? 'Try again' : 'Download PDF'}</span>`;
  return `<div class="row" style="padding:6px 2px 10px;gap:8px;align-items:center"><div class="grow xs"><b>Chapter PDF</b> · ${kb} KB · English explanation with diagrams and an Arabic summary<div class="mu">Read it, then solve this chapter's exercises here in order.${st.done ? ' Saved in Downloads/DataLab.' : ''}</div>${st.err ? `<div class="err">${esc(st.err)}</div>` : ''}</div>${right}</div>`;
}
function chapEx(m) { const ids = m.steps.map(s => s.id).filter(hasLesson); if (!ids.length) return ''; const p = groupProgress(ctx, ids); return `<div class="xs" style="color:var(--lx)">Exercises: ${esc(progText(p))}</div>`; }
function practiceChip(id) { const p = lessonProgress(ctx, id); return `<span class="chip prac" data-act="lesson" data-v="${esc(id)}" style="--c:var(--lx);cursor:pointer;flex:none">${ic('run')}${p.done}/${p.total}</span>`; }
function stepHtml(s, col) {
  const cb = s.state === 'done' ? 'd' : s.state === 'doing' ? 'p' : '';
  return `<div class="step ${s.state}"><div class="cb ${cb}" data-act="tick" data-v="${esc(s.id)}" style="--c:${col}">${s.state === 'done' ? ic('check') : s.state === 'doing' ? '<span style="width:8px;height:8px;border-radius:50%;background:var(--nb)"></span>' : ''}</div>
  <div class="tt sm" data-act="stepsheet" data-v="${esc(s.id)}">${esc(s.title)}${s.army ? ` <span class="chip" style="--c:var(--nb);padding:1px 6px;font-size:10px">${esc(t('army'))}</span>` : ''}${stepExtra(state.areas[ctx.ui.area], s)}${s.note ? `<div class="mu xs">${esc(s.note.slice(0, 80))}</div>` : ''}${s.pending ? `<div class="chip" style="--c:var(--nb);margin-top:4px">${esc(t('pendingUpdate'))}</div>` : ''}</div>${hasLesson(s.id) ? practiceChip(s.id) : ''}</div>`;
}
function touch(a, id) { state.recent = [{ a: a.id, s: id, at: Date.now() }, ...(state.recent || []).filter(r => r.s !== id)].slice(0, 12); }
function stepSheet(aid, sid) {
  const a = state.areas[aid]; const f = C.findStep(a, sid); if (!f) return; const s = f.s;
  const mods = a.modules.map(m => `<option value="${esc(m.id)}" ${m.id === f.m.id ? 'selected' : ''}>${esc(m.title)}</option>`).join('');
  sheet(`<div class="h2">${esc(t('edit'))}</div>
   <input class="inp" id="e-title" value="${esc(s.title)}" placeholder="${esc(t('title'))}">
   <div class="seg" id="e-state">${['todo', 'doing', 'done', 'skipped'].map(k => `<span data-v="${k}" class="${s.state === k ? 'on' : ''}" style="--c:var(--sql)">${esc(t(k))}</span>`).join('')}</div>
   <textarea class="inp" id="e-note" rows="3" placeholder="${esc(t('note'))}">${esc(s.note)}</textarea>
   ${s.est != null || a.id === 'myplan' ? `<input class="inp" id="e-hours" type="number" min="0" step="0.5" inputmode="decimal" value="${s.hours ?? ''}" placeholder="Hours (${s.est != null ? 'plan says ' + s.est + ', ' : ''}your own estimate)">` : ''}
   <input class="inp" id="e-proof" value="${esc(s.proof)}" placeholder="${esc(t('proof'))}">
   <div class="row"><div class="grow sm">${esc(t('army'))}</div><div class="sw ${s.army ? 'on' : ''}" id="e-army"></div></div>
   <select class="inp" id="e-mod">${mods}</select>
   ${s.pending ? `<div class="pend"><div class="mu xs">${esc(t('pendingUpdate'))}</div><div class="sm" style="margin:4px 0">${esc(s.pending.title)}</div><span class="btn sm" id="e-acc">${esc(t('accept'))}</span> <span class="btn sm ghost" id="e-keep">${esc(t('keepMine'))}</span></div>` : ''}
   <textarea class="inp" id="e-split" rows="2" placeholder="${esc(t('split'))}: one new step per line"></textarea>
   <div class="row" style="flex-wrap:wrap"><span class="btn" id="e-save">${esc(t('save'))}</span><span class="btn sm ghost" id="e-splitb">${esc(t('split'))}</span><span class="btn sm ghost" id="e-dup">${esc(t('dup'))}</span><span class="btn sm ghost" id="e-up">${ic('up')}</span><span class="btn sm ghost" id="e-dn">${ic('down')}</span><span class="btn sm danger" id="e-del">${ic('trash')}${esc(t('del'))}</span></div>`,
    (root, close) => {
      let st = s.state;
      $$('#e-state span', root).forEach(x => x.onclick = () => { st = x.dataset.v; $$('#e-state span', root).forEach(y => y.classList.toggle('on', y === x)); });
      $('#e-army', root).onclick = e => e.currentTarget.classList.toggle('on');
      const done = () => { touch(a, sid); save(); close(); shell(); };
      $('#e-save', root).onclick = () => {
        const title = $('#e-title', root).value.trim() || s.title; const army = $('#e-army', root).classList.contains('on');
        C.editStep(a, sid, { title, state: st, note: $('#e-note', root).value, proof: $('#e-proof', root).value.trim(), army, ...($('#e-hours', root) ? { hours: $('#e-hours', root).value === '' ? null : Math.max(0, +$('#e-hours', root).value) } : {}) });
        const mid = $('#e-mod', root).value; if (mid !== f.m.id) C.moveStep(a, sid, mid);
        done();
      };
      $('#e-splitb', root).onclick = () => { const lines = $('#e-split', root).value.split('\n').map(x => x.trim()).filter(Boolean); if (lines.length < 2) return toast('Write at least 2 lines'); C.splitStep(a, sid, lines); done(); };
      $('#e-dup', root).onclick = () => { C.duplicateStep(a, sid); done(); };
      $('#e-up', root).onclick = () => { const ff = C.findStep(a, sid); C.moveStep(a, sid, ff.m.id, Math.max(0, ff.i - 1)); done(); };
      $('#e-dn', root).onclick = () => { const ff = C.findStep(a, sid); C.moveStep(a, sid, ff.m.id, ff.i + 1); done(); };
      $('#e-del', root).onclick = () => { if (confirm(t('del') + '?')) { C.deleteStep(a, sid); done(); } };
      if (s.pending) { $('#e-acc', root).onclick = () => { C.acceptPending(s); done(); }; $('#e-keep', root).onclick = () => { C.dismissPending(s); done(); }; }
    });
}
function promptSheet(title, value, cb, ph = '') {
  sheet(`<div class="h2">${esc(title)}</div><input class="inp" id="p-v" value="${esc(value)}" placeholder="${esc(ph)}"><div class="row"><span class="btn" id="p-ok">${esc(t('save'))}</span><span class="btn ghost" id="p-no">${esc(t('cancel'))}</span></div>`, (root, close) => {
    $('#p-ok', root).onclick = () => { const v = $('#p-v', root).value.trim(); if (v) { close(); cb(v); } }; $('#p-no', root).onclick = close; setTimeout(() => $('#p-v', root).focus(), 50);
  });
}
function modMenu(aid, mid) {
  const a = state.areas[aid]; const m = a.modules.find(x => x.id === mid);
  sheet(`<div class="h2">${esc(m.title)}</div><span class="btn" id="m-ren">${ic('edit')}${esc(t('edit'))}</span><div class="row"><span class="btn ghost" id="m-up">${ic('up')}${esc(t('moveUp'))}</span><span class="btn ghost" id="m-dn">${ic('down')}${esc(t('moveDown'))}</span></div><span class="btn danger" id="m-del">${ic('trash')}${esc(t('del'))}</span>`, (root, close) => {
    $('#m-ren', root).onclick = () => { close(); promptSheet(t('edit'), m.title, v => { m.title = v; m.edited = true; save(); shell(); }); };
    $('#m-up', root).onclick = () => { C.moveModule(a, mid, -1); save(); close(); shell(); };
    $('#m-dn', root).onclick = () => { C.moveModule(a, mid, 1); save(); close(); shell(); };
    $('#m-del', root).onclick = () => { if (confirm(t('del') + '?')) { C.deleteModule(a, mid); save(); close(); shell(); } };
  });
}

// ---------- Settings ----------
function renderSettings(el) {
  const s = state.settings; const info = B.info();
  el.innerHTML = `${top(t('settings'), `<div class="iconbtn" data-act="back">${ic('close')}</div>`)}<div class="content" style="--c:var(--sql)">
  ${updateRowsHtml()}
  <div class="card sec">
   <div class="lbl">${esc(t('glow'))}</div><div class="seg" id="s-glow">${['off', 'soft', 'strong'].map(k => `<span data-v="${k}" class="${s.glow === k ? 'on' : ''}" style="--c:var(--sql)">${esc(t(k))}</span>`).join('')}</div></div>
  ${downloadsHtml()}
  <div class="card sec"><div class="lbl">Theme</div><div id="s-theme" style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">${THEMES.map(([k, n, d, bg, s3]) => `<div data-th="${k}" style="border:2px solid ${(s.theme || 'midnight') === k ? 'var(--sql)' : 'var(--line)'};border-radius:14px;padding:8px;background:${bg};cursor:pointer"><div style="height:26px;border-radius:8px;background:${s3};margin-bottom:6px"></div><div class="xs" style="color:${d ? '#E8EEFB' : '#0F172A'}">${n}</div></div>`).join('')}</div></div>
  <div class="card sec"><div class="lbl">${esc(t('backup'))}</div><div id="bk-status" class="sm"></div>
   <div class="row" style="flex-wrap:wrap"><span class="btn sm" data-act="pickfolder">${esc(t('pickFolder'))}</span><span class="btn sm" data-act="backupnow">${esc(t('backupNow'))}</span><span class="btn sm ghost" data-act="restorelist">${esc(t('restore'))}</span><span class="btn sm ghost" data-act="exportbk">${esc(t('exportBackup'))}</span><span class="btn sm ghost" data-act="importbk">${esc(t('importBackup'))}</span></div>
   <div class="row"><div class="grow sm">Code suggestions while typing (Python cells)</div><div class="sw ${s.autocomplete !== false ? 'on' : ''}" id="s-ac"></div></div>
   <div class="row"><div class="grow sm">Automatic backup after changes</div><div class="sw ${s.autoBackup ? 'on' : ''}" id="s-auto"></div></div>
   <div class="mu xs" style="line-height:1.6">Backups are saved as JSON in Documents/DataLab/backup inside the folder you choose. If you uninstall the app, this folder survives: reinstall, choose the same folder, press Restore.</div></div>
  <div class="card sec"><div class="lbl">Content packs</div><div class="mu xs" style="line-height:1.6">Import a signed pack file to add or extend courses, lessons, cheat sheets and flashcards. Your progress and edits are kept. No app update needed.</div>
   <div id="pk-list" class="sm"></div>
   <div class="row" style="flex-wrap:wrap"><span class="btn sm" data-act="importpack">${ic('import')}Import pack</span><span class="btn sm ghost" data-act="library">${ic('cards')}Library</span></div>
   <div class="row"><div class="grow sm">Allow unsigned packs (not recommended)</div><div class="sw ${s.allowUnsigned ? 'on' : ''}" id="s-unsigned"></div></div></div>
  <div class="card sec"><div class="lbl">${esc(t('github'))}</div><div class="row"><div class="grow sm">${esc(t('account'))}</div><code>${esc(s.github.account)}</code></div>
   <div id="tok-status" class="sm"></div><input class="inp" id="s-token" type="password" autocomplete="off" placeholder="${esc(t('token'))}">
   <div class="row" style="flex-wrap:wrap"><span class="btn sm" data-act="savetoken">${ic('lock')}${esc(t('saveToken'))}</span><span class="btn sm danger" data-act="rmtoken">${esc(t('removeToken'))}</span><span class="btn sm" data-act="ghtools">${ic('link')}GitHub tools</span></div>
   <div class="mu xs" style="line-height:1.6">The token is stored encrypted with the Android Keystore. It is never shown again, never backed up and sent only to api.github.com by the Android side, and only when you use GitHub tools.</div></div>
  <div class="card sec" id="ai-card"><div class="lbl">AI providers (optional, free keys)</div>
   <div class="mu xs" style="line-height:1.6">Projects that use a language model run on the built-in offline SIMULATED model with no key. If you add a free key, they can call a real model instead. You can add several keys. Order: Gemini 3.5 Flash-Lite (free tier) keys first, then Groq keys, then the offline model. Real calls are NOT RUN until you add a key and have internet. The key stays on this phone, is never backed up, never shown again, and is sent only to the provider you add it for.</div>
   <div id="ai-status" class="sm"></div>
   <input class="inp" id="ai-gemini" type="password" autocomplete="off" placeholder="Gemini key (Google AI Studio)">
   <div class="row" style="flex-wrap:wrap"><span class="btn sm" data-act="aisave" data-v="gemini">${ic('lock')}Add Gemini key</span></div>
   <input class="inp" id="ai-groq" type="password" autocomplete="off" placeholder="Groq key (console.groq.com)">
   <div class="row" style="flex-wrap:wrap"><span class="btn sm" data-act="aisave" data-v="groq">${ic('lock')}Add Groq key</span></div></div>
  ${terminalCardHtml()}
  ${offlineCardHtml()}
  <div class="card sec"><div class="lbl">Offline and safety</div><div class="row" style="flex-wrap:wrap;gap:8px"><span class="btn sm" data-act="offline">Get ready for offline</span><span class="btn sm ghost" data-act="drill">Offline drill</span><span class="btn sm ghost" data-act="restoretest">Restore test</span></div><div class="row" style="margin-top:10px;align-items:center"><div class="grow sm">Start here card on Home<div class="mu xs">A suggestion of the next 3 steps. Off by default.</div></div><span class="sw ${state.settings.startHere ? 'on' : ''}" data-act="starthere"></span></div></div>
  ${updateCard(s)}
  <div class="card sec"><div class="lbl">${esc(t('about'))}</div><div class="sm">DataLab ${C.APP_VERSION} · data format ${C.SCHEMA_VERSION}<br>${esc(info.package || '')} ${esc(info.versionName || '')} ${info.model ? '· ' + esc(info.model) : ''}</div>
   <div class="mu xs" style="line-height:1.6">Open-source parts: sql.js (MIT, SQLite compiled to WebAssembly), SheetJS community edition (Apache-2.0). Your 6 practice databases come from your DataLab-SQL-Portable zip.</div></div>
  </div>`;
  renderSettingsStatus(); bindUpdate(ctx); mountDownloads(el, ctx); mountTerminalCard(el, ctx); mountUpdateRows(el, ctx); mountOfflineCard(el, ctx);
}
function aiKeys() { let k = {}; try { k = JSON.parse(localStorage.getItem('dl_ai_keys') || '{}'); } catch (e) { } for (const p of ['gemini', 'groq']) k[p] = Array.isArray(k[p]) ? k[p].filter(Boolean) : (k[p] ? [k[p]] : []); return k; }
function saveAi(k) { localStorage.setItem('dl_ai_keys', JSON.stringify(k)); }
function paintAi() {
  const k = aiKeys(), el = $('#ai-status'); if (!el) return; const nm = { gemini: 'Gemini', groq: 'Groq' };
  const rows = ['gemini', 'groq'].flatMap(p => k[p].map((_, i) => `<div class="row" style="margin:4px 0"><div class="grow sm">${nm[p]} key ${i + 1} saved</div><span class="btn sm danger" data-act="aiclear" data-v="${p}:${i}">Remove</span></div>`));
  el.innerHTML = rows.length ? rows.join('') + '<div class="mu xs" style="line-height:1.6">Order used: all Gemini keys, then all Groq keys. If a key fails or runs out of quota, the next one is tried. The offline SIMULATED model answers last.</div>' : 'No key saved. Projects use the offline SIMULATED model.';
}
function renderSettingsStatus() {
  paintAi();
  const info = B.info(); const bs = $('#bk-status'); if (bs) bs.innerHTML = `Folder: <b class="${info.hasFolder ? 'okc' : 'err'}">${info.hasFolder ? 'chosen' : 'not chosen'}</b><br>${esc(t('lastBackup'))}: ${state.meta.lastBackupAt ? esc(fmtDate(state.meta.lastBackupAt)) : esc(t('never'))}`;
  const pl = $('#pk-list'); if (pl) { const ps = Object.entries(state.packs || {}); pl.innerHTML = ps.length ? ps.map(([id, p]) => `<div>${esc(p.title)} <span class="mu xs">v${p.version}</span></div>`).join('') : '<span class="mu">No packs installed</span>'; }
  const ts = $('#tok-status'); if (ts) ts.innerHTML = B.secretHas('github') ? `<span class="okc">${esc(t('tokenSet'))}</span>` : `<span class="mu">${esc(t('tokenNone'))}</span>`;
}
async function restoreList() {
  const files = (await B.list()).sort((a, b) => b.modified - a.modified);
  if (!files.length) return toast('No backups in the folder');
  sheet(`<div class="h2">${esc(t('restore'))}</div>${files.slice(0, 15).map(f => `<div class="card row" style="padding:10px"><div class="grow sm">${esc(f.name)}<div class="mu xs">${esc(fmtDate(f.modified))}</div></div><span class="btn sm" data-rf="${esc(f.name)}">${esc(t('restore'))}</span></div>`).join('')}`, (root, close) => {
    $$('[data-rf]', root).forEach(b => b.onclick = async () => {
      try { const txt = await B.read(b.dataset.rf); const meta = await ctx.applyBackupText(txt); close(); toast('Restored ' + (meta.summary ? meta.summary.stepsDone + '/' + meta.summary.stepsTotal + ' steps' : '')); shell(); } catch (e) { toast(e.message); }
    });
  });
}
function pickFileText(cb, accept = '.json,application/json') {
  const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.onchange = async () => { const f = i.files[0]; if (f) cb(await f.text()); }; i.click();
}

// ---------- events ----------
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-act]'); if (!el) return; const v = el.dataset.v; const act = el.dataset.act;
  const a = ctx.ui.area && state.areas[ctx.ui.area];
  if (act === 'tab') { ctx.ui.area = v === 'home' ? null : ctx.ui.area; ctx.go(v); }
  else if (act === 'area') { ctx.ui.area = v; ctx.ui.tab = 'home'; shell(); }
  else if (act === 'back') { window.__back(); }
  else if (act === 'lesson') { e.stopPropagation(); ctx.ui.tab = 'home'; ctx.ui.lesson = v; shell(); }
  else if (act === 'quiz') { document.querySelectorAll('.sheetm').forEach(x => x.remove()); openQuiz(ctx, v || null); }
  else if (act === 'free') { if (v === 'sql' || v === 'lx') ctx.go(v); else { setPySeg(v); ctx.go('nb'); } }
  else if (act === 'review') { document.querySelectorAll('.sheetm').forEach(x => x.remove()); openReview(ctx); }
  else if (act === 'lessonback') { ctx.ui.lesson = null; if (ctx.ui.fromProj) { ctx.ui.fromProj = false; ctx.go('proj'); } else shell(); }
  else if (act === 'ptopic') { ctx.ui.ptopic = v; shell(); }
  else if (act === 'ptopicback') { ctx.ui.ptopic = null; shell(); }
  else if (act === 'plesson') { e.stopPropagation(); ctx.ui.fromProj = true; ctx.ui.tab = 'home'; ctx.ui.lesson = v; shell(); }
  else if (act === 'focus') { openFocus(); }
  else if (act === 'plancheck') { checkRemote(ctx, { manual: true }); }
  else if (act === 'search') { openSearch(ctx); }
  else if (act === 'offline') { openOffline(ctx); }
  else if (act === 'drill') { openDrill(ctx); }
  else if (act === 'restoretest') { restoreTest(ctx); }
  else if (act === 'starthere') { state.settings.startHere = !state.settings.startHere; save(); shell(); }
  else if (act === 'showall') { state.settings.hiddenAreas = []; save(); ctx.ui.anim = true; shell(); }
  else if (act === 'unhide') { state.settings.hiddenAreas = (state.settings.hiddenAreas || []).filter(x => x !== v); save(); ctx.ui.anim = true; shell(); }
  else if (act === 'themetog') { const cur = state.settings.theme || 'midnight'; const dark = (THEMES.find(x => x[0] === cur) || [0, 0, 1])[2] === 1;
    if (dark) { state.settings.lastDark = cur; state.settings.theme = state.settings.lastLight || 'light'; } else { state.settings.lastLight = cur; state.settings.theme = state.settings.lastDark || 'midnight'; }
    applyTheme(); save(); shell(); toast(dark ? 'Light theme' : 'Dark theme'); }
  else if (act === 'army') { state.settings.armyFilter = !state.settings.armyFilter; save(); shell(); }
  else if (act === 'pdfget') { const info = PDFS[v]; if (!info) return; if (!B.pdfGet) { PDFST[v] = { err: 'Downloading works in the Android app.' }; shell(); return; } PDFST[v] = { busy: true }; B.pdfGet(v, info.id, info.sha, info.f); shell(); }
  else if (act === 'pdfopen') { const st = PDFST[v]; if (st && st.uri && !B.pdfOpen(st.uri)) { PDFST[v] = { ...st, err: 'No PDF app found. The file is in Downloads/DataLab.' }; shell(); } }
  else if (act === 'togmod') { if (e.target.closest('[data-act="modmenu"]')) return; ctx.ui.open[v] = !ctx.ui.open[v]; shell(); }
  else if (act === 'modmenu') { e.stopPropagation(); modMenu(a.id, v); }
  else if (act === 'tick') { const f = C.findStep(a, v); f.s.state = f.s.state === 'done' ? 'todo' : 'done'; if (f.s.state === 'done') f.s.at = Date.now(); else delete f.s.at; touch(a, v); save(); shell(); }
  else if (act === 'stepsheet') stepSheet(a.id, v);
  else if (act === 'addstep') promptSheet(t('addStep'), '', title => { const s = C.addStep(a, v, title); touch(a, s.id); ctx.ui.open[v] = true; save(); shell(); });
  else if (act === 'addmod') promptSheet(t('addModule'), '', title => { const m = C.addModule(a, title); ctx.ui.open[m.id] = true; save(); shell(); });
  else if (act === 'importpack') pickFileText(async txt => {
    try {
      const r = await readPackFile(txt, { allowUnsigned: !!state.settings.allowUnsigned, appVersion: C.APP_VERSION });
      if (B.info().hasFolder) await writeBackupFile('manual');
      const out = applyPack(state, r.pack); state = out.state; ctx.state = state; await kv.set('state', state);
      const rp = out.report; toast(`Imported "${r.pack.title}": ${rp.newModules} modules, ${rp.newSteps} steps, ${(rp.content.cheatsheets || 0)} cheat sheets, ${(rp.content.flashcards || 0)} cards${r.signed ? '' : ' (UNSIGNED)'}`); shell();
    } catch (er) { toast(er.message); }
  }, '*/*');
  else if (act === 'library') {
    const c = state.content || {}; const cs = c.cheatsheets || [], fc = c.flashcards || [];
    sheet(`<div class="h2">Library</div><div class="card row" style="padding:12px"><div class="grow sm"><b>Flashcard review</b><div class="mu xs">${allCards(ctx).length} cards, spaced repetition</div></div><span class="btn sm" data-act="review">${ic('cards')}Start</span></div><div class="card sec" style="padding:12px"><div class="row"><div class="grow sm"><b>Interview quiz</b><div class="mu xs">${bankCards().length} multiple-choice questions. Wrong answers come back first. Concept questions are CHECKED BY READING. "Predict the output" answers are REAL: computed by running the code.</div></div><span class="btn sm" data-act="quiz" data-v="">${ic('check')}All</span></div><div class="chips" style="margin-top:8px">${quizDecks().map(d => `<span class="chip" data-act="quiz" data-v="${d}">${d}</span>`).join('')}</div></div>${cs.length ? cs.map((x, i) => `<details class="card" style="padding:12px"><summary><b class="sm">${esc(x.title)}</b></summary><div class="mono xs" style="white-space:pre-wrap;margin-top:8px;line-height:1.6;user-select:text">${esc(x.body)}</div></details>`).join('') : '<div class="mu sm">No cheat sheets yet. Import a pack.</div>'}<div class="h2">Flashcards (${fc.length})</div>${fc.map(x => `<details class="card" style="padding:12px"><summary class="sm">${esc(x.q)}</summary><div class="sm okc" style="margin-top:8px;line-height:1.6">${esc(x.a)}</div></details>`).join('')}`);
  }
  else if (act === 'pickfolder') B.pickFolder();
  else if (act === 'backupnow') { await ctx.backupNow(); renderSettingsStatus(); }
  else if (act === 'restorelist') restoreList();
  else if (act === 'exportbk') ctx.exportBackupFile();
  else if (act === 'importbk') pickFileText(async txt => { try { const meta = await ctx.applyBackupText(txt); toast('Restored ' + (meta.summary ? meta.summary.stepsDone + ' steps done' : '')); shell(); } catch (er) { toast(er.message); } });
  else if (act === 'aisave') { const inp = $('#ai-' + v); const val = inp.value.trim(); if (!val) return toast('Paste your key first'); const k = aiKeys(); if (k[v].includes(val)) { inp.value = ''; return toast('That key is already saved'); } k[v].push(val); saveAi(k); inp.value = ''; paintAi(); toast('Key added on this phone'); }
  else if (act === 'aiclear') { const [p, i] = v.split(':'); const k = aiKeys(); k[p].splice(+i, 1); saveAi(k); paintAi(); toast('Key removed'); }
  else if (act === 'savetoken') { const tk = $('#s-token').value.trim(); if (!tk) return toast('Paste your token first'); B.secretSet('github', tk); $('#s-token').value = ''; renderSettingsStatus(); toast('Token saved'); }
  else if (act === 'ghtools') openGithub();
  else if (act === 'rmtoken') { if (confirm(t('removeToken') + '?')) { B.secretSet('github', ''); renderSettingsStatus(); toast('Token removed'); } }
});
document.addEventListener('click', e => {
  const th = e.target.closest('#s-theme [data-th]'); if (th) { state.settings.theme = th.dataset.th; applyTheme(); save(); $$('#s-theme [data-th]').forEach(x => x.style.borderColor = x === th ? 'var(--sql)' : 'var(--line)'); }
  const g = e.target.closest('#s-glow span'); if (g) { state.settings.glow = g.dataset.v; applyTheme(); save(); $$('#s-glow span').forEach(x => x.classList.toggle('on', x === g)); }
  if (e.target.closest('#s-unsigned')) { state.settings.allowUnsigned = !state.settings.allowUnsigned; save(); $('#s-unsigned').classList.toggle('on', state.settings.allowUnsigned); }
  if (e.target.closest('#s-ac')) { state.settings.autocomplete = state.settings.autocomplete === false; acState.on = state.settings.autocomplete !== false; save(); $('#s-ac').classList.toggle('on', acState.on); }
  if (e.target.closest('#s-auto')) { state.settings.autoBackup = !state.settings.autoBackup; save(); $('#s-auto').classList.toggle('on', state.settings.autoBackup); }
});
B.on('folder', async v => { if (v) { toast('Backup folder chosen'); if (ctx.ui.tab === 'settings') renderSettingsStatus(); await ctx.backupNow(); } else toast('No folder chosen'); });

// ---------- boot ----------
async function boot() {
  initKeyboard();
  installGlobalErrors(toast);
  kv = await C.openKV(); ctx.kv = () => kv;
  let saved = await loadState();
  if (saved) {
    try {
      if ((saved.schemaVersion || 0) < C.SCHEMA_VERSION) { state = saved; if (B.info().hasFolder) await writeBackupFile('pre-migration'); }
      state = C.migrate(saved);
    } catch (e) {
      if (/newer app version/.test(e && e.message || '')) { document.body.innerHTML = '<div style="padding:48px 28px;line-height:1.7">This copy of DataLab is older than your saved progress. Update the app and everything will load as before. Nothing was changed.</div>'; return; }
      try { await kv.set('state_broken', { at: Date.now(), state: saved }); } catch (e2) { }
      saved = null; state = C.newState(); state.rotation = JSON.parse(JSON.stringify(ROTATION_DEFAULT));
      setTimeout(() => toast('Saved progress could not be read, so the app started fresh. Your backups are safe: Settings, Restore.'), 1200);
    }
  } else {
    state = C.newState(); state.rotation = JSON.parse(JSON.stringify(ROTATION_DEFAULT));
  }
  const m = C.mergeAll(state, TEMPLATES); state = m.state;
  if (!state.rotation) state.rotation = JSON.parse(JSON.stringify(ROTATION_DEFAULT));
  const added = Object.values(m.report).reduce((n, r) => n + r.newSteps.length, 0);
  ctx.state = state; setLang(state.settings.lang); applyTheme();
  await kv.set('state', state);
  acState.on = state.settings.autocomplete !== false;
  bindPlan(ctx); await ensureBundled(ctx); shell(); autoCheck(ctx); planAutoCheck(ctx);
  if (saved && added > 0 && saved.areas && Object.values(saved.areas).some(a => a.tver && a.tver < 99)) { if ((state.meta.lastTemplateSeen || 0) < 1) { } }
  state.meta.lastTemplateSeen = 1;
  if (!saved && B.info().hasFolder) {
    const files = await B.list();
    if (files.length) {
      const newest = files.sort((a, b) => b.modified - a.modified)[0];
      sheet(`<div class="h2">${esc(t('restoreOffer'))}</div><div class="mu sm">${esc(newest.name)}</div><div class="row"><span class="btn" id="r-yes">${esc(t('restoreNow'))}</span><span class="btn ghost" id="r-no">${esc(t('startFresh'))}</span></div>`, (root, close) => {
        $('#r-no', root).onclick = close;
        $('#r-yes', root).onclick = async () => { try { await ctx.applyBackupText(await B.read(newest.name)); close(); shell(); toast('Restored'); } catch (e) { toast(e.message); } };
      });
    }
  }
}
// Re-render helper used by modules
ctx.getState = () => state;
Object.defineProperty(ctx, 'state', { get: () => state, set: v => { state = v; } });
window.__datalabReady = boot().catch(e => { document.body.innerHTML = '<pre style="color:#fff;padding:20px;white-space:pre-wrap">Startup error: ' + e.message + '\n' + e.stack + '</pre>'; });

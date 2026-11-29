// 2.9.0 extras: Start here card, Search, Offline-ready screen, Offline drill, backup reminder and restore test, free-space guard.
import { esc, ic, sheet, toast, makeBridge } from './util.js';
import { PY_FILES } from './pymanifest.js';
import { ALPINE_FILES } from './alpine.js';
import { allCards } from './flash.js';
import { SNIPPETS } from './snippets.js';
const B = makeBridge();
const mb = n => n >= 1e8 ? (n / 1e6).toFixed(0) + ' MB' : (n / 1e6).toFixed(1) + ' MB';
const day = 86400000;

// ---- free space guard (native freeBytes when the APK has it, else the browser estimate) ----
export async function freeSpace() {
  try { if (B.freeBytes) { const v = +B.freeBytes(); if (v > 0) return v; } } catch (e) { }
  try { const e = await navigator.storage.estimate(); if (e && e.quota) return e.quota - (e.usage || 0); } catch (e) { }
  return -1;
}
export async function spaceOk(need) {
  const f = await freeSpace(); if (f < 0) return { ok: true, free: -1 };
  return { ok: f > need * 1.15 + 50e6, free: f };
}

// ---- Start here (suggestion only, off by default) ----
export function startHereHtml(ctx) {
  const st = ctx.state, hid = new Set(st.settings.hiddenAreas || []);
  if (!st.settings.startHere) return '';
  const out = [];
  for (const id of Object.keys(st.areas)) { if (hid.has(id)) continue; const a = st.areas[id];
    for (const m of a.modules) for (const s of m.steps) { if (s.state !== 'done' && !(st.settings.armyFilter && !s.army) && out.length < 3) out.push({ a, s }); } }
  const n = Date.now(), fc = st.fc || {}; const due = allCards(ctx).filter(c => !fc[c.id] || fc[c.id].due <= n).length;
  return `<div class="card" style="border-color:color-mix(in srgb,var(--plan) 45%,var(--line))"><div class="row" style="margin-bottom:6px"><b class="grow">Start here</b><span class="chip" style="--c:var(--plan)">about 10 min</span></div>
  ${out.map(x => `<div class="task" data-act="area" data-v="${esc(x.a.id)}"><div class="cb" style="--c:var(--${x.a.color})"></div><div class="grow sm">${esc(x.a.name)} · ${esc(x.s.title)}</div></div>`).join('') || '<div class="mu sm">Nothing left in the visible courses.</div>'}
  <div class="mu xs" style="margin-top:6px">${due} flashcards due. A suggestion only, hide it in Settings.</div></div>`;
}

// ---- backup reminder + restore test ----
export function backupReminderHtml(ctx) {
  const t = ctx.state.meta.lastBackupAt; if (t && Date.now() - t < 3 * day) return '';
  return `<div class="card row" style="padding:12px 14px;border-color:color-mix(in srgb,#fbbf24 45%,var(--line))"><div class="grow"><b class="sm">${t ? 'Back up your progress' : 'No backup yet'}</b><div class="mu xs">${t ? 'Last backup was over 3 days ago.' : 'Pick a backup folder so your progress survives a lost phone.'}</div></div><span class="btn sm" data-act="${ctx.hasFolder() ? 'backupnow' : 'tab'}" data-v="settings">${ctx.hasFolder() ? 'Back up now' : 'Set up'}</span></div>`;
}
export async function restoreTest(ctx) {
  const files = (await B.list()).sort((a, b) => b.modified - a.modified);
  if (!files.length) return sheet(`<div class="h2">Restore test</div><div class="sm err">No backup files found in your backup folder. Tap Back up now first.</div>`);
  const f = files[0]; let msg;
  try { const j = JSON.parse(await B.read(f.name)); if (j.format !== 'datalab-backup') throw new Error('not a DataLab backup'); const s = j.summary || {};
    msg = `<div class="sm okc"><b>Backup is readable.</b></div><div class="sm" style="line-height:1.7">${esc(f.name)}<br>${s.areas || 0} courses, ${s.stepsDone || 0} of ${s.stepsTotal || 0} steps done, ${s.notes || 0} notes, ${s.queries || 0} saved queries.<br>Saved ${esc(j.createdAt || '')}.</div><div class="mu xs" style="margin-top:6px">Nothing was changed. Use Restore to apply it.</div>`;
  } catch (e) { msg = `<div class="sm err">Could not read the newest backup (${esc(e.message)}). Make a fresh one.</div>`; }
  sheet(`<div class="h2">Restore test</div>${msg}`);
}

// ---- offline drill (self-ticking checklist, he runs it on the phone) ----
const DRILL = [
  ['Export your progress', 'Tap "Back up now" in Settings.', 'صدّر تقدمك: اضغط Back up now'],
  ['Turn on airplane mode', 'Wi-Fi and mobile data off.', 'شغّل وضع الطيران'],
  ['Force-close the app and open it again', 'Swipe it away from recent apps.', 'اقفل التطبيق بالكامل وافتحه تاني'],
  ['Run one Python cell', 'Python tab, run print(1+1) or a pandas line.', 'شغّل خلية Python واحدة'],
  ['Run one SQL query', 'SQL tab, run SELECT * FROM customers LIMIT 5 on a sample database.', 'شغّل استعلام SQL واحد'],
  ['Turn airplane mode off', 'Back to normal.', 'ارجع للوضع العادي'],
];
export function drillState(ctx) { return ctx.state.settings.drill || {}; }
export function openDrill(ctx) {
  const st = () => ctx.state.settings.drill = ctx.state.settings.drill || { done: [] };
  const render = () => { const d = st(); const all = d.done.length === DRILL.length;
    const s = offlineStatus(ctx);
    return `<div class="h2">Offline drill</div><div class="mu xs" style="line-height:1.5;margin-bottom:10px">Run this once at home, on your phone. Tick each step as you do it. The app cannot see airplane mode, so this is your own record.</div>
    <div class="mu xs" style="line-height:1.5;margin-bottom:10px;padding:8px 10px;border:1px solid var(--line);border-radius:10px">Checked by the app itself: Python pack <b>${s.core.length ? 'INCOMPLETE (' + s.core.length + ' files missing)' : 'complete'}</b> · Alpine Linux <b>${s.alp.length ? 'INCOMPLETE (' + s.alp.length + ' files missing)' : 'complete'}</b> · Backup <b>${s.bk ? 'saved' : 'never made'}</b>.${(s.core.length || s.alp.length || !s.bk) ? ' Fix these first from Get ready for offline.' : ''}</div>
    ${DRILL.map((r, i) => { const on = d.done.includes(i); return `<div class="frow ${on ? '' : 'off'}" data-dr="${i}" style="--c:var(--ok,#34d399)"><span class="fic" style="color:var(--c);font-weight:800">${i + 1}</span><div class="grow"><b class="sm">${esc(r[0])}</b><div class="mu xs">${esc(r[1])}</div></div><span class="fsw ${on ? 'on' : ''}"><u></u></span></div>`; }).join('')}
    ${all ? `<div class="sm okc" style="margin:6px 0">Drill done${d.at ? ' on ' + esc(new Date(d.at).toLocaleDateString()) : ''}.</div>` : ''}
    <div class="row" style="margin-top:8px"><span class="btn ghost" id="dr-reset">Reset</span><span class="btn grow" id="dr-ok">Close</span></div>`; };
  sheet(render(), (root, close) => {
    const redraw = () => { root.querySelector('.sheet, .sheetm > div, :scope > div')?.remove?.(); };
    root.addEventListener('click', e => { const r = e.target.closest('[data-dr]'); if (r) { const i = +r.dataset.dr, d = st(); const k = d.done.indexOf(i); k < 0 ? d.done.push(i) : d.done.splice(k, 1); d.at = d.done.length === DRILL.length ? Date.now() : null; ctx.save(); r.classList.toggle('off'); r.querySelector('.fsw').classList.toggle('on'); return; }
      if (e.target.closest('#dr-reset')) { ctx.state.settings.drill = { done: [] }; ctx.save(); close(); openDrill(ctx); } if (e.target.closest('#dr-ok')) close(); });
  });
}

// ---- offline-ready screen ----
function have() { const h = {}; (B.pyList ? B.pyList() : []).forEach(x => { const k = x.lastIndexOf(':'); h[x.slice(0, k)] = +x.slice(k + 1); }); return h; }
const missing = (fl, h) => fl.filter(f => h[f.name] !== f.size);
export function offlineStatus(ctx) {
  const h = have(), core = missing(PY_FILES, h), alp = missing(ALPINE_FILES, h);
  const bk = ctx.state.meta.lastBackupAt, drill = (ctx.state.settings.drill || {}).done || [];
  return { core, alp, bk, drill: drill.length === DRILL.length, ready: !core.length && !alp.length && !!bk };
}
export function openOffline(ctx) {
  let busy = false;
  const row = (ok, title, sub) => `<div class="row" style="padding:10px 2px;border-top:1px solid var(--line);align-items:center;gap:12px"><span style="width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:${ok ? 'color-mix(in srgb,var(--ok,#34d399) 22%,transparent)' : 'color-mix(in srgb,#fbbf24 22%,transparent)'};color:${ok ? 'var(--ok,#34d399)' : '#fbbf24'};font-weight:800">${ok ? '✓' : '!'}</span><div class="grow"><b class="sm">${esc(title)}</b><div class="mu xs">${esc(sub)}</div></div></div>`;
  const body = () => { const s = offlineStatus(ctx), need = [...s.core, ...s.alp];
    return `<div class="h2">Get ready for offline</div>
    <div class="card" style="margin:0 0 10px;border-color:${s.ready ? 'var(--ok,#34d399)' : 'var(--line)'}"><b>${s.ready ? 'Offline ready' : 'Not offline ready yet'}</b><div class="mu xs">${s.ready ? 'SQL, Postgres, Python and Alpine work with no internet.' : 'Finish the items below, then the drill.'}</div></div>
    ${row(true, 'SQLite, Postgres, MySQL mode', 'Built into the app. Nothing to download.')}
    ${row(!s.core.length, 'Python core', s.core.length ? `${mb(s.core.reduce((a, f) => a + f.size, 0))} to download. Needed for Python and notebooks.` : 'Installed.')}
    ${row(!s.alp.length, 'Alpine Linux', s.alp.length ? `${mb(s.alp.reduce((a, f) => a + f.size, 0))} to download. Needed for the Linux terminal.` : 'Installed.')}
    ${row(!!s.bk, 'Backup', s.bk ? 'Last backup ' + new Date(s.bk).toLocaleString() : 'No backup yet. Pick a folder in Settings and tap Back up now.')}
    ${row(s.drill, 'Offline drill', s.drill ? 'Done on this phone.' : 'Not done. Run it once at home.')}
    <div id="of-prog" style="display:none;margin-top:10px"><div class="ubar"><i id="of-bar" style="width:0%"></i></div><div class="sm mu" id="of-msg"></div></div>
    <div class="row" style="margin-top:12px;flex-wrap:wrap">${need.length ? '<span class="btn" id="of-dl">Download what is missing</span>' : ''}<span class="btn ghost" id="of-dr">Offline drill</span><span class="btn ghost" id="of-x">Close</span></div>
    ${need.length ? '<div class="mu xs" style="margin-top:8px;line-height:1.5">No internet here? You can install everything from files instead: Settings, Offline pack (the pack parts must be on the phone).</div>' : ''}`; };
  sheet(body(), (root, close) => {
    const q = s => root.querySelector(s), say = t => { q('#of-prog').style.display = ''; q('#of-msg').textContent = t; };
    B.on('pydl', v => { let d = v; try { if (typeof v === 'string') d = JSON.parse(v); } catch (e) { return; } if (!document.body.contains(root) || !busy) return;
      if (d.err) { busy = false; say('Stopped: ' + d.err + '. Tap again to continue.'); return; }
      if (d.done) { busy = false; toast('Downloads finished'); close(); openOffline(ctx); return; }
      q('#of-bar').style.width = (d.total ? Math.min(100, Math.round(100 * d.bytes / d.total)) : 0) + '%'; say(`${d.name || ''} ${mb(d.bytes)} of ${mb(d.total)}`); });
    root.addEventListener('click', async e => {
      if (e.target.closest('#of-x')) close();
      if (e.target.closest('#of-dr')) { close(); openDrill(ctx); }
      if (e.target.closest('#of-dl')) { if (busy) return; if (!B.native || !B.pyDownload) return say('Downloads work inside the Android app only.');
        const s = offlineStatus(ctx), files = [...s.core, ...s.alp], need = files.reduce((a, f) => a + f.size, 0), sp = await spaceOk(need);
        if (!sp.ok) return say(`Not enough free space: need about ${mb(need * 1.15 + 50e6)}, free ${mb(sp.free)}.`);
        busy = true; say(`Starting, ${files.length} files, ${mb(need)}`); q('#of-dl').style.display = 'none'; B.pyDownload(JSON.stringify(files)); }
    });
  });
}

// ---- search (steps, flashcards, snippets), all offline ----
export function openSearch(ctx) {
  sheet(`<div class="h2">Search</div><input class="inp" id="sr-q" placeholder="Search steps, flashcards, snippets" autocomplete="off" autocapitalize="off"><div id="sr-out" style="margin-top:8px;max-height:58vh;overflow:auto"></div>`, (root, close) => {
    const out = root.querySelector('#sr-out'), inp = root.querySelector('#sr-q'); setTimeout(() => inp.focus(), 60);
    const cards = allCards(ctx); const hits = [];
    const run = () => { const q = inp.value.trim().toLowerCase(); hits.length = 0; if (q.length < 2) { out.innerHTML = '<div class="mu sm">Type at least 2 letters.</div>'; return; }
      for (const id of Object.keys(ctx.state.areas)) { const a = ctx.state.areas[id]; for (const m of a.modules) for (const s of m.steps) if ((s.title + ' ' + m.title).toLowerCase().includes(q)) hits.push({ k: 'step', a, m, s }); }
      SNIPPETS.forEach((s, i) => { if ((s[0] + ' ' + s[1]).toLowerCase().includes(q)) hits.push({ k: 'snip', i, s }); });
      cards.forEach(c => { if ((c.q + ' ' + c.a).toLowerCase().includes(q)) hits.push({ k: 'card', c }); });
      const sh = hits.slice(0, 40);
      out.innerHTML = sh.length ? sh.map((h, i) => h.k === 'step' ? `<div class="task" data-h="${i}"><div class="cb ${h.s.state === 'done' ? 'd' : ''}" style="--c:var(--${h.a.color})">${h.s.state === 'done' ? ic('check') : ''}</div><div class="grow sm">${esc(h.s.title)}<div class="mu xs">${esc(h.a.name)} · ${esc(h.m.title)}</div></div></div>` : h.k === 'snip' ? `<div class="task" data-h="${i}"><div class="grow sm">${esc(h.s[0])}<div class="mu xs">Snippet</div></div></div>` : `<div class="task" data-h="${i}"><div class="grow sm">${esc(h.c.q.slice(0, 90))}<div class="mu xs">Flashcard · ${esc(h.c.deck)}</div></div></div>`).join('') + (hits.length > 40 ? `<div class="mu xs">Showing 40 of ${hits.length}. Type more.</div>` : '') : '<div class="mu sm">No matches.</div>';
      root._hits = sh; };
    inp.oninput = run; run();
    out.onclick = e => { const r = e.target.closest('[data-h]'); if (!r) return; const h = root._hits[+r.dataset.h];
      if (h.k === 'step') { close(); ctx.ui.tab = 'home'; ctx.ui.area = h.a.id; ctx.shell(); }
      else if (h.k === 'snip') { out.innerHTML = `<b class="sm">${esc(h.s[0])}</b><pre class="sm" style="white-space:pre-wrap;overflow:auto;background:var(--s1);padding:10px;border-radius:12px;margin-top:6px">${esc(h.s[1])}</pre><span class="btn sm" id="sr-cp">Copy</span> <span class="btn sm ghost" id="sr-bk">Back</span>`; out.querySelector('#sr-cp').onclick = () => { try { navigator.clipboard.writeText(h.s[1]); toast('Copied'); } catch (x) { toast('Copy not available'); } }; out.querySelector('#sr-bk').onclick = run; }
      else { out.innerHTML = `<div class="sm" style="line-height:1.6"><b>${esc(h.c.q)}</b><br>${esc(h.c.a)}</div><span class="btn sm ghost" id="sr-bk">Back</span>`; out.querySelector('#sr-bk').onclick = run; } };
  });
}

// My Plan: a normal area ("myplan") fed by a signed content pack. Bundled copy for day one, optional download of newer versions.
// Merge rules (see core.mergeArea): ticks, his edits and his notes always win; new tasks appear; changed text of an edited task waits for him.
import { esc as E, ic, sheet, toast, makeBridge } from './util.js';
import { readPackFile, applyPack } from './packs.js';
import { APP_VERSION } from './core.js';
const B = makeBridge();
export const PLAN_URL = 'https://github.com/BN-Nasser/datalab-releases/releases/download/plan-data/plan.datalabpack';
const DAY = 86400000;
const mkTime = s => s.at || null;

// ---- curve (cumulative % done over time, from tick dates) ----
export function curveSvg(steps, color, w = 320, h = 90, opt = {}) {
  const counted = steps.filter(s => s.state !== 'skipped'); const T = counted.length;
  if (!T) return '';
  const done = counted.filter(s => s.state === 'done').map(s => mkTime(s) || Date.now()).sort((a, b) => a - b);
  const now = Date.now(); const t0 = Math.min(done[0] ? done[0] - DAY : now - 7 * DAY, now - 7 * DAY), t1 = now + 3 * DAY;
  const X = t => 4 + (t - t0) / (t1 - t0) * (w - 8), Y = p => h - 6 - p / 100 * (h - 14);
  let pts = [[t0, 0]]; done.forEach((t, i) => { pts.push([t, i * 100 / T]); pts.push([t, (i + 1) * 100 / T]); }); pts.push([now, done.length * 100 / T]);
  const d = pts.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join(' ');
  const area = d + ` L${X(now).toFixed(1)} ${Y(0)} L${X(t0).toFixed(1)} ${Y(0)} Z`; const id = 'cg' + Math.random().toString(36).slice(2, 7);
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" class="plancurve" role="img" aria-label="progress curve"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".45"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
  <line x1="4" x2="${w - 4}" y1="${Y(100)}" y2="${Y(100)}" stroke="currentColor" stroke-opacity=".12" stroke-dasharray="3 4"/><line x1="4" x2="${w - 4}" y1="${Y(50)}" y2="${Y(50)}" stroke="currentColor" stroke-opacity=".08" stroke-dasharray="3 4"/>
  <path d="${area}" fill="url(#${id})"/><path d="${d}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${X(now).toFixed(1)}" cy="${Y(done.length * 100 / T).toFixed(1)}" r="3.5" fill="${color}"/></svg>`;
}
export const viewOf = a => ({ curve: true, desc: true, hours: true, dates: true, compact: false, startOpen: 'first', hideDone: false, ...(a && a.view || {}) });

export function planHeader(ctx, a) {
  const v = viewOf(a); const col = `var(--${v.accent || a.color})`; const all = a.modules.flatMap(m => m.steps);
  const est = all.reduce((n, s) => n + (s.state === 'done' ? 0 : (s.hours ?? s.est ?? 0)), 0);
  const pk = (ctx.state.packs || {}).myplan;
  return `${v.banner ? `<div class="card sm" style="padding:10px 14px;line-height:1.6;border-color:${col}">${E(v.banner)}</div>` : ''}
  ${v.curve ? `<div class="card" style="padding:12px 14px"><div class="row" style="align-items:center"><b class="grow sm">Overall progress</b><span class="mu xs">${all.filter(s => s.state === 'done').length}/${all.filter(s => s.state !== 'skipped').length} tasks${v.hours && est ? ' · about ' + (Math.round(est * 2) / 2) + ' h left' : ''}</span></div><div style="color:var(--mu)">${curveSvg(all, col)}</div></div>` : ''}
  <div class="row" style="gap:8px;flex-wrap:wrap;margin:0 0 10px"><span class="btn sm" data-act="plancheck">${ic('run')}Check for plan update</span><span class="mu xs grow" id="plan-st">${pk ? 'Plan version ' + pk.version + (ctx.state.meta && ctx.state.meta.planChecked ? ' · checked ' + new Date(ctx.state.meta.planChecked).toLocaleString() : '') : ''}</span></div>`;
}
export function planModExtra(ctx, a, m) {
  const v = viewOf(a); const col = `var(--${v.accent || a.color})`;
  return `${v.dates && m.dates ? `<div class="mu xs" style="margin-top:2px">${E(m.dates)}</div>` : ''}${v.curve && m.steps.length > 1 ? `<div style="color:var(--mu);margin-top:4px">${curveSvg(m.steps, col, 260, 36)}</div>` : ''}`;
}
export function planOpenInitial(ctx, a) {
  const v = viewOf(a); if (a.id !== 'myplan' || ctx.ui._planOpened) return; ctx.ui._planOpened = true;
  if (v.startOpen === 'all') a.modules.forEach(m => { ctx.ui.open[m.id] = true; });
  else if (v.startOpen === 'first') { const m = a.modules.find(x => x.steps.some(s => s.state !== 'done' && s.state !== 'skipped')) || a.modules[0]; if (m) ctx.ui.open[m.id] = true; }
}
export function stepExtra(a, s) {
  if (!a || !a.view && a.id !== 'myplan') return '';
  const v = viewOf(a); let h = '';
  if (v.desc && s.d) h += `<div class="mu xs" style="line-height:1.6;margin-top:3px">${E(s.d)}</div>`;
  const hrs = s.hours ?? s.est; if (v.hours && hrs != null) h += `<span class="chip" style="--c:var(--mu);padding:1px 7px;font-size:10px;margin-top:4px">${hrs} h${s.hours != null ? ' (yours)' : ''}</span> `;
  if (s.mode) h += `<span class="chip" style="--c:var(--mu);padding:1px 7px;font-size:10px;margin-top:4px">${E(s.mode)}</span> `;
  if (s.res && s.res.length) h += `<div class="xs" style="margin-top:4px">${s.res.map(r => `<a href="#" data-url="${E(r.u)}" onclick="event.stopPropagation();window.Android&&window.Android.openUrl?Android.openUrl(this.dataset.url):window.open(this.dataset.url);return false" style="margin-right:10px">${E(r.t)}</a>`).join('')}</div>`;
  return h ? `<div style="display:inline-block;width:100%;text-decoration:none">${h}</div>` : '';
}

// ---- install / update ----
const diffHtml = d => { const blk = (t, l, c) => l.length ? `<div class="lbl" style="margin-top:8px">${t} (${l.length})</div><ul class="sm" style="margin:4px 0 0 16px">${l.slice(0, 40).map(x => `<li>${E(x)}</li>`).join('')}</ul>` : ''; return blk('New', d.added, 'ok') + blk('Changed text', d.changed) + blk('Waiting for you (you edited these, your version is kept)', d.kept); };
export function showDiff(ctx, rep, version) {
  const d = rep.diff || { added: [], changed: [], kept: [] }; const n = d.added.length + d.changed.length + d.kept.length;
  sheet(`<div class="h2">Plan updated to version ${version}</div><div class="mu xs">Your ticks, notes and edits were not touched.</div>${n ? diffHtml(d) : '<div class="sm" style="margin-top:8px">No visible change in your tasks.</div>'}<div class="row" style="margin-top:12px"><span class="btn" data-close="1">OK</span></div>`, (root, close) => { root.querySelector('[data-close]').onclick = close; });
}
export async function installPack(ctx, text, { silent, source }) {
  const r = await readPackFile(text, { allowUnsigned: false, appVersion: APP_VERSION });
  const have = ((ctx.state.packs || {})[r.pack.id] || {}).version || 0;
  if (r.pack.version <= have) return { same: true, version: have };
  if (ctx.B.info().hasFolder && have) { try { await ctx.backupFile('pre-plan-update'); } catch (e) { } }
  const out = applyPack(ctx.state, r.pack);
  await ctx.setState(out.state);
  if (have && !silent !== false) { }
  return { version: r.pack.version, report: out.report, first: !have };
}
export async function ensureBundled(ctx) {
  try {
    const res = await fetch('data/plan.datalabpack'); if (!res.ok) return;
    const out = await installPack(ctx, await res.text(), { silent: true, source: 'bundled' });
    if (out.report && !out.first) { showDiff(ctx, out.report, out.version); }
    if (out.report) { ctx.shell(); }
  } catch (e) { console.warn('bundled plan', e); }
}
let pending = null;
export function checkRemote(ctx, { manual } = {}) {
  if (!B.native || !B.fetchText) { if (manual) toast('Checking needs the Android app and internet. You can also import the plan file.'); return; }
  if (pending) return; const id = 'plan' + Date.now();
  pending = id; ctx.ui._planManual = !!manual; if (manual) toast('Checking for plan update…');
  try { B.fetchText(id, PLAN_URL); } catch (e) { pending = null; if (manual) toast('Plan check is not available.'); }
  setTimeout(() => { if (pending === id) { pending = null; if (manual) toast('No answer. Check your internet.'); } }, 25000);
}
export function bindPlan(ctx) {
  B.on('fetchtxt', async v => {
    let d; try { d = JSON.parse(v); } catch (e) { return; } if (!pending || d.id !== pending) return; const manual = !!(ctx.ui._planManual); pending = null; ctx.ui._planManual = false;
    ctx.state.meta = ctx.state.meta || {}; ctx.state.meta.planChecked = Date.now(); ctx.save();
    if (!d.ok) { if (manual) toast('Plan check failed: ' + (d.err || 'no internet')); return; }
    try { const out = await installPack(ctx, d.body, { silent: !manual, source: 'download' }); if (out.same) { if (manual) toast('Plan is up to date (version ' + out.version + ')'); } else { showDiff(ctx, out.report, out.version); ctx.shell(); } }
    catch (e) { if (manual) toast(e.message || 'Plan file rejected'); else console.warn(e); }
  });
}
export function autoCheck(ctx) { const last = (ctx.state.meta || {}).planChecked || 0; if (Date.now() - last > 6 * 3600 * 1000) checkRemote(ctx, { manual: false }); }
export function planHomeCard(ctx) {
  const a = ctx.state.areas.myplan; if (!a) return '';
  const all = a.modules.flatMap(m => m.steps).filter(s => s.state !== 'skipped'); const done = all.filter(s => s.state === 'done').length; const pct = all.length ? Math.round(done * 100 / all.length) : 0;
  const next = a.modules.flatMap(m => m.steps).find(s => s.state !== 'done' && s.state !== 'skipped');
  return `<div class="card" data-act="area" data-v="myplan" style="cursor:pointer;--c:var(--plan)"><div class="row" style="align-items:center;gap:12px"><div class="ring" style="--p:${pct};--c:var(--plan);width:46px;height:46px"><b>${pct}%</b></div><div class="grow"><b>My Plan</b><div class="mu xs">${done}/${all.length} tasks${next ? ' · next: ' + E(next.title.slice(0, 50)) : ''}</div></div><span class="mu" style="display:inline-block;transform:rotate(180deg)">${ic('back')}</span></div></div>`;
}

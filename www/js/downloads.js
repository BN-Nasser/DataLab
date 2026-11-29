import { PY_FILES } from './pymanifest.js';
import { EXTRA_FILES } from './dlmanifest.js';
import { ALPINE_FILES } from './alpine.js';
import { DL_GROUPS } from './dlgroups.js';
import { makeBridge, esc } from './util.js';
import { spaceOk } from './extras.js';
const mb = n => n >= 1e9 ? (n / 1e9).toFixed(1) + ' GB' : n >= 1e7 ? (n / 1e6).toFixed(0) + ' MB' : n >= 1e5 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB';
const BYNAME = {}; [...PY_FILES, ...EXTRA_FILES, ...ALPINE_FILES].forEach(f => { BYNAME[f.name] = f; });
const GROUPS = DL_GROUPS.map(g => ({ ...g, items: g.items.map(i => ({ ...i, fl: i.files.map(n => BYNAME[n]).filter(Boolean) })) }));
function have() { const B = makeBridge(); const h = {}; (B.pyList ? B.pyList() : []).forEach(x => { const k = x.lastIndexOf(':'); h[x.slice(0, k)] = +x.slice(k + 1); }); return h; }
const miss = (it, h) => it.fl.filter(f => h[f.name] !== f.size);
const bytes = fl => fl.reduce((s, f) => s + f.size, 0);
const uniq = fl => { const m = new Map(); fl.forEach(f => m.set(f.name, f)); return [...m.values()]; };
export function downloadsHtml() {
  return `<div class="card sec" id="dl-card"><div class="row"><b class="grow">Downloads</b><span class="chip" id="dl-chip"></span></div>
  <div class="sm mu" style="line-height:1.5;margin-top:4px">Get Python libraries and Alpine inside the app from the official servers (jsDelivr, Alpine). Every file is checked with SHA-256. If it stops, tap again: it continues where it stopped. Needs Wi-Fi.</div>
  <div id="dl-prog" style="display:none;margin:10px 0 2px"><div class="bar" style="--c:var(--ok,#34d399)"><i id="dl-bar" style="width:0%"></i></div><div class="sm mu" id="dl-msg" style="margin-top:5px"></div></div>
  <div id="dl-list" style="margin-top:8px"></div>
  <div class="row" style="flex-wrap:wrap;margin-top:10px"><span class="btn" id="dl-all">Download everything</span></div></div>`;
}
export function mountDownloads(el, ctx) {
  const B = makeBridge(); const q = s => el.querySelector(s); if (!q('#dl-list')) return;
  let busy = false, cur = new Set(), open = new Set(), sel = new Set();
  const itemById = id => { for (const g of GROUPS) for (const i of g.items) if (g.id + '/' + i.id === id) return i; };
  const paint = () => {
    const h = have(); let allMiss = 0, allTot = 0;
    q('#dl-list').innerHTML = GROUPS.map(g => {
      const miss0 = uniq(g.items.flatMap(i => miss(i, h))); const tot = uniq(g.items.flatMap(i => i.fl));
      allMiss += bytes(miss0); allTot += bytes(tot);
      const doneN = g.items.filter(i => !miss(i, h).length).length; const complete = !miss0.length; const isOpen = open.has(g.id);
      const selIn = g.items.filter(i => sel.has(g.id + '/' + i.id) && miss(i, h).length);
      const selBytes = bytes(uniq(selIn.flatMap(i => miss(i, h))));
      const rows = isOpen ? g.items.map(i => {
        const id = g.id + '/' + i.id, m = miss(i, h), ok = !m.length, part = !ok && m.length < i.fl.length, run = busy && i.fl.some(f => cur.has(f.name));
        const chip = ok ? '<span class="chip" style="--c:var(--ok,#34d399)">Installed</span>' : run ? '<span class="chip" style="--c:var(--accent,#22d3ee)">Downloading</span>' : '';
        return `<div class="row" style="padding:9px 4px;border-top:1px solid var(--line);align-items:center;gap:10px">
          ${ok ? '<span style="width:20px"></span>' : `<input type="checkbox" data-sel="${id}" ${sel.has(id) ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--accent,#22d3ee)">`}
          <div class="grow" style="min-width:0"><div class="sm"><b>${esc(i.name)}</b></div><div class="mu xs">${esc(i.desc)} · ${ok ? mb(bytes(i.fl)) : mb(bytes(m)) + (part ? ' left' : '')}</div></div>
          ${chip}${ok ? '' : `<span class="btn sm ghost" data-dli="${id}">Get</span>`}</div>`;
      }).join('') + (selIn.length ? `<div class="row" style="padding-top:10px"><span class="btn sm" data-dls="${g.id}">Download selected (${selIn.length} · ${mb(selBytes)})</span></div>` : '') : '';
      return `<div style="border:1px solid var(--line);border-radius:16px;margin-top:8px;overflow:hidden;background:color-mix(in srgb,var(--s2) 70%,transparent)">
        <div class="row" data-fold="${g.id}" style="padding:12px;cursor:pointer;align-items:center;gap:10px">
          <span style="display:inline-block;transition:transform .2s;transform:rotate(${isOpen ? 90 : 0}deg);color:var(--mu)">›</span>
          <div class="grow" style="min-width:0"><b>${esc(g.name)}</b><div class="mu xs" style="line-height:1.35">${esc(g.desc)}</div><div class="mu xs">${doneN} of ${g.items.length} installed · ${complete ? mb(bytes(tot)) : mb(bytes(miss0)) + ' to download'}</div></div>
          ${complete ? '<span class="chip" style="--c:var(--ok,#34d399)">Installed</span>' : `<span class="btn sm" data-dlf="${g.id}">Download all</span>`}</div>
        ${isOpen ? `<div style="padding:0 12px 12px">${rows}</div>` : ''}</div>`;
    }).join('') + `<div style="border:1px solid var(--line);border-radius:16px;margin-top:8px;padding:12px" class="row"><div class="grow"><b>Datasets</b><div class="mu xs">6 sample databases (Retail, Northwind, Chinook, HR, School, Library) are built into the app. Nothing to download.</div></div><span class="chip" style="--c:var(--ok,#34d399)">Built in</span></div>`;
    const c = q('#dl-chip'); c.textContent = allMiss ? mb(allMiss) + ' not installed' : 'All installed'; c.style.setProperty('--c', allMiss ? 'var(--mu)' : 'var(--ok,#34d399)');
    const all = q('#dl-all'); if (all) all.style.display = allMiss ? '' : 'none';
  };
  const say = (t, err) => { q('#dl-prog').style.display = ''; q('#dl-msg').innerHTML = err ? `<span class="err">${esc(t)}</span>` : esc(t); };
  const start = async items => {
    if (!B.native || !B.pyDownload) { say('Downloads work inside the Android app only.', true); return; }
    if (busy) { say('A download is running. Wait for it to finish.'); return; }
    const h = have(); const files = uniq(items.flatMap(i => miss(i, h)));
    if (!files.length) { say('Nothing to download.'); return; }
    const sp = await spaceOk(bytes(files)); if (!sp.ok) { say(`Not enough free space: need about ${mb(bytes(files) * 1.15 + 50e6)}, free ${mb(sp.free)}. Free some space and try again.`, true); return; }
    busy = true; cur = new Set(files.map(f => f.name)); q('#dl-bar').style.width = '0%'; say(`Starting · ${files.length} files · ${mb(bytes(files))}`); paint(); B.pyDownload(JSON.stringify(files));
  };
  B.on('pydl', v => { let d = v; try { if (typeof v === 'string') d = JSON.parse(v); } catch (e) { return; } const m = q('#dl-msg'); if (!m || !document.body.contains(m)) return;
    if (d.err) { busy = false; cur = new Set(); say(`Stopped: ${d.err}. Tap Download again to continue.`, true); paint(); return; }
    if (d.done) { busy = false; cur = new Set(); q('#dl-bar').style.width = '100%'; q('#dl-msg').innerHTML = '<span class="okc">Done. All files checked with SHA-256.</span>'; sel.clear(); paint(); return; }
    q('#dl-bar').style.width = (d.total ? Math.min(100, Math.round(100 * d.bytes / d.total)) : 0) + '%'; say(`${d.name || ''} · ${mb(d.bytes)} of ${mb(d.total)}`); });
  el.addEventListener('click', e => {
    const dlf = e.target.closest('[data-dlf]'); if (dlf) { start(GROUPS.find(g => g.id === dlf.dataset.dlf).items); return; }
    const dli = e.target.closest('[data-dli]'); if (dli) { start([itemById(dli.dataset.dli)]); return; }
    const dls = e.target.closest('[data-dls]'); if (dls) { const g = GROUPS.find(x => x.id === dls.dataset.dls); start(g.items.filter(i => sel.has(g.id + '/' + i.id))); return; }
    if (e.target.closest('#dl-all')) { start(GROUPS.flatMap(g => g.items)); return; }
    const sc = e.target.closest('[data-sel]'); if (sc) { const id = sc.dataset.sel; sel.has(id) ? sel.delete(id) : sel.add(id); paint(); return; }
    const fd = e.target.closest('[data-fold]'); if (fd) { const id = fd.dataset.fold; open.has(id) ? open.delete(id) : open.add(id); paint(); }
  });
  paint();
}

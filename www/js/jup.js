// Jupyter tab: a folder browser for notebooks plus the existing notebook engine (js/py.js viewNb).
// Storage: the same notebook objects as the Python tab (state.py.nbs). Each notebook carries
// fid (folder id, '' = top level) and mt (last change, ms). Folders live in state.jup.folders.
import { askText } from './util.js';
import { uid } from './core.js';
import { viewNb, toIpynb, fromIpynb, pyS, PYSTAT_HTML, wirePyStat, keysIdle } from './py.js';

const ui = { open: null, q: '' };
const MAX_FILE = 25 * 1024 * 1024;

function J(ctx) {
  const st = ctx.state, p = pyS(ctx);
  if (!st.jup) {
    st.jup = { folders: [], cwd: '', sort: 'recent' };
    const now = Date.now();
    if (p.nbs.length) { const f = { id: uid('fd'), name: 'Python tab', parent: '' }; st.jup.folders.push(f); p.nbs.forEach(n => { n.fid = f.id; n.mt = n.mt || now; }); }
    ctx.save();
  }
  const j = st.jup;
  if (j.cwd && !j.folders.some(f => f.id === j.cwd)) j.cwd = '';
  return j;
}
const nbsIn = (ctx, fid) => pyS(ctx).nbs.filter(n => (n.fid || '') === fid);
const subs = (j, fid) => j.folders.filter(f => f.parent === fid);
const pathOf = (j, fid) => { const a = []; let c = j.folders.find(f => f.id === fid), g = 0; while (c && g++ < 50) { a.unshift(c); c = j.folders.find(f => f.id === c.parent); } return a; };
const descendants = (j, fid) => { const out = [fid]; for (let i = 0; i < out.length; i++) subs(j, out[i]).forEach(f => out.push(f.id)); return out; };
const countIn = (ctx, j, fid) => { const ids = descendants(j, fid); return pyS(ctx).nbs.filter(n => ids.includes(n.fid || '')).length; };

export function ago(ts, now = Date.now()) {
  if (!ts) return 'not saved yet';
  const s = Math.max(0, Math.round((now - ts) / 1000));
  if (s < 45) return 'just now';
  const m = Math.round(s / 60); if (m < 60) return m + ' min ago';
  const h = Math.round(m / 60); if (h < 24) return h + ' h ago';
  const d = Math.round(h / 24); if (d === 1) return 'yesterday'; if (d < 14) return d + ' days ago';
  const w = Math.round(d / 7); if (w < 9) return w + ' weeks ago';
  const mo = Math.round(d / 30); if (mo < 24) return mo + ' months ago';
  return Math.round(d / 365) + ' years ago';
}
const cleanName = (s, max = 60) => String(s || '').replace(/[\\/\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
function uniqueNb(ctx, fid, name, skip) {
  const taken = new Set(pyS(ctx).nbs.filter(n => (n.fid || '') === fid && n !== skip).map(n => n.name.toLowerCase()));
  if (!taken.has(name.toLowerCase())) return name;
  for (let i = 2; i < 999; i++) { const c = name + ' (' + i + ')'; if (!taken.has(c.toLowerCase())) return c; }
  return name + ' ' + uid('x');
}

export function renderJupyter(ctx, el) {
  const j = J(ctx); keysIdle();
  if (ui.open && !pyS(ctx).nbs.some(n => n.id === ui.open)) ui.open = null;
  if (ui.open) return editor(ctx, el, j);
  browser(ctx, el, j);
}

// ---------- shared dialogs ----------
function confirmBox(ctx, title, text, okLabel, danger) {
  return new Promise(res => {
    const { esc } = ctx;
    ctx.sheet(`<div class="h2">${esc(title)}</div><div class="sm" style="line-height:1.6;margin-bottom:12px">${esc(text)}</div><div class="row"><span class="btn" id="cf-ok" style="${danger ? '--c:var(--bad)' : ''}">${esc(okLabel)}</span><span class="btn ghost" id="cf-no">Cancel</span></div>`, (root, cl) => {
      root.querySelector('#cf-ok').onclick = () => { cl(); res(true); };
      root.querySelector('#cf-no').onclick = () => { cl(); res(false); };
    });
  });
}
function moveSheet(ctx, j, title, exclude, current) {
  return new Promise(res => {
    const { esc, ic } = ctx;
    const rows = []; const walk = (parent, depth) => subs(j, parent).sort((a, b) => a.name.localeCompare(b.name)).forEach(f => { if (exclude.includes(f.id)) return; rows.push([f.id, f.name, depth]); walk(f.id, depth + 1); });
    walk('', 1);
    ctx.sheet(`<div class="h2">${esc(title)}</div><div class="jmv">${[['', 'Top level', 0], ...rows].map(([id, n, d]) => `<div class="jr jmr ${id === current ? 'cur' : ''}" data-f="${esc(id)}" style="padding-left:${12 + d * 18}px"><span class="jtile fd">${ic('folder')}</span><div class="grow sm"><b>${esc(n)}</b></div>${id === current ? '<span class="chip">here</span>' : ''}</div>`).join('')}</div><div class="row"><span class="btn ghost" id="mv-no">Cancel</span></div>`, (root, cl) => {
      root.querySelectorAll('[data-f]').forEach(r => r.onclick = () => { cl(); res(r.dataset.f); });
      root.querySelector('#mv-no').onclick = () => { cl(); res(null); };
    });
  });
}

// ---------- notebook / folder actions ----------
async function newFolder(ctx, j) {
  const n = cleanName(await askText('New folder name', 'My notebooks')); if (!n) return false;
  if (subs(j, j.cwd).some(f => f.name.toLowerCase() === n.toLowerCase())) { ctx.toast('A folder with that name already exists here'); return false; }
  j.folders.push({ id: uid('fd'), name: n, parent: j.cwd }); ctx.save(); return true;
}
async function newNotebook(ctx, j) {
  const n0 = cleanName(await askText('Notebook name', 'Untitled'), 80); if (!n0) return null;
  const p = pyS(ctx);
  const nb = { id: uid('nb'), name: uniqueNb(ctx, j.cwd, n0), fid: j.cwd, mt: Date.now(), cells: [{ id: uid('c'), k: 'code', src: '', out: [] }] };
  p.nbs.push(nb); p.nb = nb.id; ctx.save(); return nb;
}
function upload(ctx, j, done) {
  const i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.accept = '.ipynb,.json,application/json';
  i.onchange = async () => {
    const fs = [...i.files]; if (!fs.length) return;
    const p = pyS(ctx); let ok = 0, last = null; const bad = [], notes = [];
    for (const f of fs) {
      try {
        if (f.size > MAX_FILE) throw new Error('over 25 MB');
        const nb = fromIpynb(await f.text(), cleanName(f.name.replace(/\.(ipynb|json)$/i, ''), 80) || 'Imported');
        nb.name = uniqueNb(ctx, j.cwd, nb.name); nb.fid = j.cwd; nb.mt = Date.now();
        if (nb._dropped) notes.push(nb.name + ': first 500 cells kept, ' + nb._dropped + ' left out'); delete nb._dropped;
        p.nbs.push(nb); last = nb; ok++;
      } catch (e) { bad.push(f.name + ' (' + (e && e.message || 'unreadable') + ')'); }
    }
    ctx.save(); done(last, ok === 1);
    ctx.toast((ok ? ok + ' notebook' + (ok > 1 ? 's' : '') + ' uploaded' : 'Nothing uploaded') + (bad.length ? '. Could not read: ' + bad.join(', ') : '') + (notes.length ? '. ' + notes.join('; ') : ''));
  };
  i.click();
}
function nbActions(ctx, j, nb) {
  const { esc, ic } = ctx;
  return () => {
    ctx.sheet(`<div class="h2">${esc(nb.name)}</div><div class="mu xs" style="margin:-6px 0 10px">${nb.cells.length} cells · ${esc(ago(nb.mt))}</div><div class="jact">
    <div class="jr" data-a="open"><span class="jtile">${ic('edit')}</span><div class="grow sm"><b>Open</b></div></div>
    <div class="jr" data-a="ren"><span class="jtile">${ic('edit')}</span><div class="grow sm"><b>Rename</b></div></div>
    <div class="jr" data-a="dup"><span class="jtile">${ic('file')}</span><div class="grow sm"><b>Duplicate</b></div></div>
    <div class="jr" data-a="mv"><span class="jtile fd">${ic('folder')}</span><div class="grow sm"><b>Move to folder</b></div></div>
    <div class="jr" data-a="exp"><span class="jtile">${ic('download')}</span><div class="grow sm"><b>Export .ipynb</b></div></div>
    <div class="jr" data-a="del"><span class="jtile bad">${ic('trash')}</span><div class="grow sm" style="color:var(--bad)"><b>Delete</b></div></div></div>`, (root, cl) => {
      const on = (a, f) => { root.querySelector('[data-a=' + a + ']').onclick = f; };
      on('open', () => { cl(); ui.open = nb.id; pyS(ctx).nb = nb.id; ctx.save(); ctx.shell(); });
      on('ren', async () => { const n = cleanName(await askText('Notebook name', nb.name), 80); if (!n) return; nb.name = uniqueNb(ctx, nb.fid || '', n, nb); nb.mt = Date.now(); ctx.save(); cl(); ctx.shell(); });
      on('dup', () => { const c = JSON.parse(JSON.stringify(nb)); c.id = uid('nb'); c.cells.forEach(x => { x.id = uid('c'); }); c.name = uniqueNb(ctx, nb.fid || '', nb.name + ' copy'); c.mt = Date.now(); pyS(ctx).nbs.push(c); ctx.save(); cl(); ctx.toast('Duplicated as "' + c.name + '"'); ctx.shell(); });
      on('mv', async () => { cl(); const to = await moveSheet(ctx, j, 'Move "' + nb.name + '" to', [], nb.fid || ''); if (to === null || to === (nb.fid || '')) return; nb.name = uniqueNb(ctx, to, nb.name, nb); nb.fid = to; nb.mt = Date.now(); ctx.save(); ctx.toast('Moved'); ctx.shell(); });
      on('exp', () => { cl(); ctx.B.exportFile(nb.name.replace(/[^\w.-]+/g, '_') + '.ipynb', 'application/json', toIpynb(nb)); });
      on('del', async () => { cl(); if (!await confirmBox(ctx, 'Delete notebook?', '"' + nb.name + '" and its cells will be deleted from this phone. This cannot be undone.', 'Delete', true)) return; delNb(ctx, nb); ui.open = null; ctx.toast('Deleted'); ctx.shell(); });
    });
  };
}
function delNb(ctx, nb) { const p = pyS(ctx); p.nbs = p.nbs.filter(x => x !== nb); if (p.nb === nb.id) p.nb = p.nbs[0] ? p.nbs[0].id : ''; ctx.save(); }
function folderSheet(ctx, j, f) {
  const { esc, ic } = ctx, n = countIn(ctx, j, f.id), sf = descendants(j, f.id).length - 1;
  ctx.sheet(`<div class="h2">${esc(f.name)}</div><div class="mu xs" style="margin:-6px 0 10px">${n} notebook${n === 1 ? '' : 's'}${sf ? ' · ' + sf + ' subfolder' + (sf === 1 ? '' : 's') : ''}</div><div class="jact">
    <div class="jr" data-a="ren"><span class="jtile">${ic('edit')}</span><div class="grow sm"><b>Rename</b></div></div>
    <div class="jr" data-a="mv"><span class="jtile fd">${ic('folder')}</span><div class="grow sm"><b>Move to folder</b></div></div>
    <div class="jr" data-a="del"><span class="jtile bad">${ic('trash')}</span><div class="grow sm" style="color:var(--bad)"><b>Delete folder</b></div></div></div>`, (root, cl) => {
    const on = (a, fn) => { root.querySelector('[data-a=' + a + ']').onclick = fn; };
    on('ren', async () => { const nn = cleanName(await askText('Folder name', f.name)); if (!nn) return; if (subs(j, f.parent).some(x => x !== f && x.name.toLowerCase() === nn.toLowerCase())) return ctx.toast('A folder with that name already exists here'); f.name = nn; ctx.save(); cl(); ctx.shell(); });
    on('mv', async () => { cl(); const to = await moveSheet(ctx, j, 'Move "' + f.name + '" to', descendants(j, f.id), f.parent); if (to === null || to === f.parent) return; if (subs(j, to).some(x => x.name.toLowerCase() === f.name.toLowerCase())) return ctx.toast('The target already has a folder with that name'); f.parent = to; ctx.save(); ctx.toast('Moved'); ctx.shell(); });
    on('del', async () => {
      cl();
      const msg = n ? 'Folder "' + f.name + '" and the ' + n + ' notebook' + (n === 1 ? '' : 's') + ' inside it' + (sf ? ' (and ' + sf + ' subfolder' + (sf === 1 ? '' : 's') + ')' : '') + ' will be deleted from this phone. This cannot be undone.' : 'Delete the empty folder "' + f.name + '"?';
      if (!await confirmBox(ctx, 'Delete folder?', msg, 'Delete', true)) return;
      const ids = descendants(j, f.id), p = pyS(ctx);
      p.nbs = p.nbs.filter(x => !ids.includes(x.fid || '')); if (!p.nbs.some(x => x.id === p.nb)) p.nb = p.nbs[0] ? p.nbs[0].id : '';
      j.folders = j.folders.filter(x => !ids.includes(x.id)); if (ids.includes(j.cwd)) j.cwd = f.parent;
      ctx.save(); ctx.toast('Deleted'); ctx.shell();
    });
  });
}

// ---------- folder browser ----------
function browser(ctx, el, j) {
  const { esc, ic } = ctx, p = pyS(ctx);
  const crumbs = pathOf(j, j.cwd);
  const byRecent = (a, b) => (b.mt || 0) - (a.mt || 0), byName = (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
  el.innerHTML = `<div class="top" style="--c:var(--plan)"><h1>Jupyter</h1><span class="chip badge-real">${esc(ctx.t('real'))} · Python 3.12</span></div>
  <div class="content" id="j-body" style="--c:var(--plan)">
   <div class="jcr"><span class="jc ${crumbs.length ? '' : 'on'}" data-c="">${ic('folder')}All notebooks</span>${crumbs.map((f, i) => `<span class="jsep">${ic('chev')}</span><span class="jc ${i === crumbs.length - 1 ? 'on' : ''}" data-c="${esc(f.id)}">${esc(f.name)}</span>`).join('')}</div>
   <div class="row jbar"><span class="btn sm" id="j-nf">${ic('folder')}New folder</span><span class="btn sm" id="j-nn">${ic('plus')}Notebook</span><span class="btn sm ghost" id="j-up">${ic('import')}Upload</span></div>
   <div class="jsearch">${ic('search')}<input id="j-q" class="inp" placeholder="Search notebooks and folders" value="${esc(ui.q)}" autocapitalize="off" autocorrect="off" spellcheck="false"><span class="jclr" id="j-clr" style="display:${ui.q ? '' : 'none'}">${ic('close')}</span></div>
   <div class="row" style="justify-content:space-between"><div class="mu xs" id="j-cnt"></div><div class="seg jseg" id="j-sort">${[['recent', 'Recent'], ['name', 'Name']].map(([k, n]) => `<span data-v="${k}" class="${j.sort === k ? 'on' : ''}" style="--c:var(--plan)">${n}</span>`).join('')}</div></div>
   <div class="jlist" id="j-list"></div>
   <div class="mu xs" style="line-height:1.6;padding:2px 2px 8px">Notebooks are kept on this phone and work offline. They are part of the app backup. Upload reads .ipynb files; text output comes along, charts and images do not. Export saves a standard .ipynb that Jupyter opens.</div>
  </div>`;
  const $ = s => el.querySelector(s);
  const openNb = n => { ui.open = n.id; p.nb = n.id; ctx.save(); ctx.shell(); };
  const paintList = () => {
    const q = ui.q.trim().toLowerCase(), cmp = j.sort === 'name' ? byName : byRecent;
    let fds, nbs;
    if (q) { fds = j.folders.filter(f => f.name.toLowerCase().includes(q)).sort(byName); nbs = p.nbs.filter(n => n.name.toLowerCase().includes(q)).sort(cmp); }
    else { fds = subs(j, j.cwd).sort(byName); nbs = nbsIn(ctx, j.cwd).sort(cmp); }
    const where = n => { const a = pathOf(j, n.fid || '').map(f => f.name); return a.length ? a.join(' / ') : 'Top level'; };
    const fdRow = f => { const c = countIn(ctx, j, f.id), sf = subs(j, f.id).length; return `<div class="jr" data-fd="${esc(f.id)}"><span class="jtile fd">${ic('folder')}</span><div class="grow jm"><div class="jn">${esc(f.name)}</div><div class="js">${q ? esc(pathOf(j, f.parent).map(x => x.name).join(' / ') || 'Top level') + ' · ' : ''}${c} notebook${c === 1 ? '' : 's'}${sf ? ' · ' + sf + ' folder' + (sf === 1 ? '' : 's') : ''}</div></div><span class="jmore" data-fm="${esc(f.id)}" aria-label="Folder options">${ic('more')}</span></div>`; };
    const nbRow = n => `<div class="jr" data-nb="${esc(n.id)}"><span class="jtile">${ic('notebook')}</span><div class="grow jm"><div class="jn">${esc(n.name)}</div><div class="js">${q ? esc(where(n)) + ' · ' : ''}${n.cells.length} cell${n.cells.length === 1 ? '' : 's'} · ${esc(ago(n.mt))}</div></div><span class="jmore" data-nm="${esc(n.id)}" aria-label="Notebook options">${ic('more')}</span></div>`;
    const empty = !fds.length && !nbs.length;
    $('#j-cnt').textContent = (q ? 'Search results' : (crumbs.length ? crumbs[crumbs.length - 1].name : 'All notebooks')) + ' · ' + nbs.length + ' notebook' + (nbs.length === 1 ? '' : 's');
    $('#j-list').innerHTML = fds.map(fdRow).join('') + nbs.map(nbRow).join('') + (empty ? `<div class="card jempty"><div class="jtile big">${ic('notebook')}</div><div class="sm" style="margin-top:8px"><b>${q ? 'No match' : 'Nothing here yet'}</b></div><div class="mu xs" style="line-height:1.6;margin-top:4px">${q ? 'Try a different word.' : 'Create a notebook, make a folder, or upload .ipynb files from this phone.'}</div></div>` : '');
    $('#j-clr').style.display = ui.q ? '' : 'none';
    el.querySelectorAll('[data-fd]').forEach(r => r.onclick = ev => { if (ev.target.closest('[data-fm]')) return; j.cwd = r.dataset.fd; ui.q = ''; ctx.save(); ctx.shell(); });
    el.querySelectorAll('[data-fm]').forEach(b => b.onclick = ev => { ev.stopPropagation(); const f = j.folders.find(x => x.id === b.dataset.fm); if (f) folderSheet(ctx, j, f); });
    el.querySelectorAll('[data-nb]').forEach(r => r.onclick = ev => { if (ev.target.closest('[data-nm]')) return; const n = p.nbs.find(x => x.id === r.dataset.nb); if (n) openNb(n); });
    el.querySelectorAll('[data-nm]').forEach(b => b.onclick = ev => { ev.stopPropagation(); const n = p.nbs.find(x => x.id === b.dataset.nm); if (n) nbActions(ctx, j, n)(); });
  };
  paintList();
  el.querySelectorAll('[data-c]').forEach(c => c.onclick = () => { j.cwd = c.dataset.c; ui.q = ''; ctx.save(); ctx.shell(); });
  $('#j-nf').onclick = async () => { if (await newFolder(ctx, j)) ctx.shell(); };
  $('#j-nn').onclick = async () => { const n = await newNotebook(ctx, j); if (n) { ui.open = n.id; ctx.shell(); } };
  $('#j-up').onclick = () => upload(ctx, j, (last, one) => { if (last && one) { ui.open = last.id; p.nb = last.id; } ctx.shell(); });
  $('#j-sort').querySelectorAll('span').forEach(s => s.onclick = () => { j.sort = s.dataset.v; ctx.save(); ctx.shell(); });
  const qi = $('#j-q'); qi.oninput = () => { ui.q = qi.value; paintList(); };
  $('#j-clr').onclick = () => { ui.q = ''; qi.value = ''; paintList(); };
}

// ---------- notebook editor (existing engine) ----------
function editor(ctx, el, j) {
  const { esc, ic } = ctx, p = pyS(ctx), nb = p.nbs.find(n => n.id === ui.open);
  const trail = pathOf(j, nb.fid || '').map(f => f.name).join(' / ') || 'All notebooks';
  el.innerHTML = `<div class="top" style="--c:var(--plan)"><span class="iconbtn" id="j-back" aria-label="Back to folder" style="width:40px;height:40px">${ic('back')}</span><div class="grow" style="min-width:0"><h1 style="font-size:18px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(nb.name)}</h1><div class="mu xs" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(trail)}</div></div><span class="chip badge-real">${esc(ctx.t('real'))}</span></div>
  ${PYSTAT_HTML}
  <div class="content" id="j-ed" style="--c:var(--plan)"></div>`;
  wirePyStat(ctx, el);
  p.nb = nb.id;
  // edits made in the editor update the notebook's last-modified time
  const w = Object.create(ctx); w.save = () => { nb.mt = Date.now(); ctx.save(); };
  const back = () => { ui.open = null; if ((nb.fid || '') !== j.cwd && !ui.q) j.cwd = nb.fid || ''; ctx.save(); ctx.shell(); };
  el.querySelector('#j-back').onclick = back;
  const menu = nbActions(ctx, j, nb);
  viewNb(w, el.querySelector('#j-ed'), { nb, menu: () => menu() });
}

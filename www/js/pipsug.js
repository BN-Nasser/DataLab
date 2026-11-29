// Autocomplete for the package name field (Packages tab).
// Local index (js/pkgidx.js): about 4000 popular PyPI names plus every Pyodide package, each flagged
// installable here or not. When online, a name that is not in the index (or a typed exact name) is checked live
// against PyPI (pypi.org/pypi/NAME/json: version, summary, pure-Python wheel or not). Offline falls back to the index.
import { PKG } from './pkgidx.js';
import { esc as E } from './util.js';
let IDX = null;
const norm = n => n.toLowerCase().replace(/[-_.]+/g, '-');
function idx() {
  if (IDX) return IDX;
  IDX = PKG.split('\n').map((l, i) => { const [n, f, s] = l.split('|'); return { n, f, s: s || '', i }; });
  return IDX;
}
export const BADGE = {
  p: ['Built for Pyodide', 'ok'], b: ['Built in, offline', 'ok'], w: ['Pure Python, installs', 'ok'],
  c: ['Needs compiled code', 'bad'], u: ['Not checked yet', 'mu'], x: ['Not on PyPI', 'bad'],
};
const RANK = { b: 0, p: 1, w: 2, u: 3, c: 4 };
export function matches(q, max = 40) {
  const k = norm(q); if (!k) return [];
  const a = idx(), pre = [], sub = [];
  for (const e of a) { if (e.n.startsWith(k)) pre.push(e); else if (k.length >= 2 && e.n.includes(k)) sub.push(e); }
  // prefix matches: exact first, then installable ones by popularity, compiled ones last
  pre.sort((x, y) => (x.n === k ? -1 : y.n === k ? 1 : 0) || (RANK[x.f] > 3 ? 1 : 0) - (RANK[y.f] > 3 ? 1 : 0) || x.i - y.i);
  return pre.concat(sub).slice(0, max);
}
const live = new Map();
async function pypi(n) {
  if (live.has(n)) return live.get(n);
  let r;
  try {
    const res = await fetch('https://pypi.org/pypi/' + encodeURIComponent(n) + '/json');
    if (res.status === 404) r = { f: 'x', s: '' };
    else if (!res.ok) r = null;
    else {
      const d = await res.json();
      const ok = (d.urls || []).some(u => u.packagetype === 'bdist_wheel' && /-(py3|py2\.py3)-none-any\.whl$/.test(u.filename));
      r = { f: ok ? 'w' : 'c', s: ((d.info && d.info.summary) || '').slice(0, 64), v: d.info && d.info.version };
    }
  } catch (e) { r = null; }
  if (r) live.set(n, r);
  return r;
}
export function attach(input, host, onPick) {
  host.innerHTML = '<div class="psug" hidden><div class="psug-l" role="listbox"></div><div class="psug-f"></div></div>';
  const box = host.firstChild, list = box.querySelector('.psug-l'), foot = box.querySelector('.psug-f');
  let tok = '', seq = 0, tm = 0;
  const lastTok = () => { const m = input.value.match(/[^\s,]*$/); return m ? m[0] : ''; };
  const row = (e, live1) => {
    const f = e.f, b = BADGE[f] || BADGE.u, q = norm(tok);
    const nm = e.n.startsWith(q) ? '<b>' + E(e.n.slice(0, q.length)) + '</b>' + E(e.n.slice(q.length)) : E(e.n);
    return `<div class="psug-r" role="option" data-n="${E(e.n)}"><div class="psug-m"><div class="psug-n">${nm}${live1 ? '<span class="psug-lv">PyPI</span>' : ''}${e.v ? '<span class="psug-v">' + E(e.v) + '</span>' : ''}</div><div class="psug-s">${E(e.s || (f === 'p' ? 'Pyodide package' : ''))}</div></div><span class="psug-b ${b[1]}">${E(b[0])}</span></div>`;
  };
  const paint = (extra) => {
    const m = matches(tok), has = m.some(e => e.n === norm(tok));
    const rows = [];
    if (extra && !has) rows.push(row({ n: norm(tok), ...extra }, true));
    else if (extra && has) { const e = m.find(x => x.n === norm(tok)); if (e.f === 'u' || e.f === 'c' || e.f === 'w') { e.f = extra.f; if (extra.s) e.s = extra.s; e.v = extra.v; } }
    m.forEach(e => rows.push(row(e, false)));
    list.innerHTML = rows.join('');
    box.hidden = !rows.length && !tok;
    if (!rows.length) list.innerHTML = '<div class="psug-e">No match in the local list.</div>';
    foot.textContent = navigator.onLine === false ? 'Offline: showing the local list (' + idx().length + ' names). Names are checked live when online.' : (extra === null ? 'Could not reach PyPI, showing the local list (' + idx().length + ' names).' : 'Local list of ' + idx().length + ' names, plus live PyPI check for the exact name.');
  };
  const run = () => {
    tok = lastTok(); const my = ++seq; clearTimeout(tm);
    if (!tok) { box.hidden = true; return; }
    box.hidden = false; paint(undefined);
    const k = norm(tok);
    if (k.length >= 2 && navigator.onLine !== false && /^[a-z0-9][a-z0-9-]*$/.test(k)) {
      tm = setTimeout(async () => { const r = await pypi(k); if (my !== seq) return; paint(r); }, 350);
    }
  };
  input.addEventListener('input', run);
  input.addEventListener('focus', () => { run(); setTimeout(() => { try { input.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) { } }, 250); });
  list.addEventListener('pointerdown', ev => ev.preventDefault());
  list.addEventListener('click', ev => {
    const r = ev.target.closest('.psug-r'); if (!r) return;
    const n = r.dataset.n; input.value = input.value.replace(/[^\s,]*$/, '') + n + ' '; box.hidden = true; input.focus(); if (onPick) onPick(n);
  });
  input.addEventListener('keydown', ev => { if (ev.key === 'Escape') box.hidden = true; });
  document.addEventListener('click', ev => { if (!host.contains(ev.target) && ev.target !== input) box.hidden = true; });
  return { hide: () => { box.hidden = true; } };
}

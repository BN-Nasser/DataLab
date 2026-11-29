// Packages (pip) section. REAL: Pyodide packages and micropip run in the real Pyodide on the phone.
import { pyRun } from './pyrun.js';
import { esc as E } from './util.js';
import { errBox } from './errui.js';
import { attach as pipSug } from './pipsug.js';
const SUGGEST = ['sympy', 'networkx', 'statsmodels', 'beautifulsoup4', 'pyyaml', 'requests', 'regex', 'nltk', 'scikit-image', 'duckdb', 'shapely', 'lxml', 'xlrd', 'pydantic', 'polars', 'tabulate', 'rich', 'openpyxl'];
export function viewPip(ctx, body) {
  const st = ctx.state.pipSaved = ctx.state.pipSaved || [];
  body.innerHTML = `<div class="card sec"><div class="row" style="flex-wrap:wrap;gap:6px"><span class="chip badge-real">REAL · Pyodide + micropip</span><span class="chip">needs internet to install</span></div>
  <div class="mu xs" style="margin-top:6px"><b>What works.</b> (1) Packages built for Pyodide (NumPy, pandas, SciPy, scikit-learn, statsmodels, SymPy, NetworkX, lxml, shapely, duckdb, PyYAML, beautifulsoup4 and about 340 more). (2) Pure-Python packages from PyPI through micropip (tabulate, rich, and so on).<br><b>What does not.</b> Packages that need compiling for a PC (psycopg2, TensorFlow, torch, most packages with C code that Pyodide does not ship), and anything that opens sockets or starts a server. These fail with an error here.<br><b>Offline.</b> Installing needs internet. Installed packages are kept in memory only: after the app restarts the Python engine you must install them again (use "Reinstall my packages"). Saved Pyodide wheels may be cached by the phone but this is not guaranteed.</div>
  <div class="row" style="margin-top:10px;gap:8px"><input id="pip-in" class="inp" style="flex:1" placeholder="Type a package name, e.g. plotly" autocapitalize="off" autocorrect="off" spellcheck="false"><span class="btn sm" id="pip-go">Install</span></div>
  <div id="pip-sug"></div>
  <div class="chips" style="margin-top:8px">${SUGGEST.map(n => `<span class="chip" data-s="${n}">${n}</span>`).join('')}</div>
  <div id="pip-msg" class="sm"></div><pre class="mono xs" id="pip-log" style="white-space:pre-wrap;max-height:160px;overflow:auto;margin:8px 0 0"></pre></div>
  <div class="card sec"><div class="row"><b class="grow">My packages</b><span class="btn sm ghost" id="pip-re">Reinstall my packages</span><span class="btn sm ghost" id="pip-ls">Show installed</span></div><div id="pip-my" class="mu xs" style="margin-top:6px"></div><div id="pip-list" class="mono xs" style="white-space:pre-wrap;margin-top:6px"></div></div>`;
  const $ = s => body.querySelector(s), msg = $('#pip-msg'), lg = $('#pip-log');
  const paintMy = () => { $('#pip-my').textContent = st.length ? st.join(', ') : 'Nothing installed through this screen yet.'; };
  paintMy();
  const sug = pipSug($('#pip-in'), $('#pip-sug'));
  const install = async names => {
    msg.innerHTML = ''; lg.textContent = 'Starting Python (first start can take a while)…\n'; $('#pip-go').style.opacity = .5;
    try {
      const r = await pyRun({ mode: 'pip', action: 'install', names, code: '', files: {} }, { onOut: s => { lg.textContent += s; lg.scrollTop = 1e9; } });
      $('#pip-go').style.opacity = 1;
      if (r.err) throw new Error(r.err);
      const j = JSON.parse(r.res);
      j.done.forEach(([n]) => { if (!st.includes(n)) st.push(n); }); ctx.save(); paintMy();
      msg.innerHTML = j.done.map(([n, w]) => `<div class="okc">✓ ${E(n)}: ${E(w)}</div>`).join('') + j.failed.map(([n, e, k]) => errBox({ title: 'Could not install ' + n, why: e, ar: 'مقدرناش نركّب الحزمة ' + n + '. ' + (k === 'net' ? 'التطبيق ماقدرش يوصّل لموقع الحزم (PyPI). اتأكد إن النت شغال وجرّب تاني.' : k === 'notfound' ? 'مفيش حزمة بالاسم ده على PyPI. راجع الإملاء.' : k === 'c' ? 'الحزمة دي محتاجة كود C متجمّع، ومش بتشتغل على الموبايل.' : 'السبب مكتوب فوق بالإنجليزي.') })).join('');
    } catch (e) { $('#pip-go').style.opacity = 1; msg.innerHTML = errBox({ title: 'Install failed', why: String(e.message || e), ar: 'التركيب فشل. اتأكد من النت وحاول تاني.' }); }
  };
  $('#pip-go').onclick = () => { sug.hide(); const v = $('#pip-in').value.split(/[\s,]+/).filter(Boolean); if (v.length) install(v); };
  $('#pip-in').addEventListener('keydown', ev => { if (ev.key === 'Enter') $('#pip-go').click(); });
  body.querySelectorAll('[data-s]').forEach(c => c.onclick = () => { $('#pip-in').value = c.dataset.s; sug.hide(); });
  $('#pip-re').onclick = () => { if (st.length) install([...st]); else ctx.toast('Nothing saved yet'); };
  $('#pip-ls').onclick = async () => { $('#pip-list').textContent = 'Reading…'; try { const r = await pyRun({ mode: 'pip', action: 'list', code: '', files: {} }, {}); if (r.err) throw new Error(r.err); const j = JSON.parse(r.res); $('#pip-list').textContent = 'Pyodide packages loaded: ' + j.loaded.join(', ') + '\n\nAll installed distributions:\n' + j.micropip.join('\n'); } catch (e) { $('#pip-list').textContent = 'Failed: ' + e.message; } };
}

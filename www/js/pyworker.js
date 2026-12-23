// Python runs here (Pyodide 0.27.7 = CPython 3.12, WebAssembly, fully offline). Normally a Web Worker (UI stays smooth, Stop = terminate).
// Fallback: if the WebView blocks workers, pyrun.js loads this same file on the main thread (compatibility mode, no Stop).
(function () {
const IS_W = typeof importScripts === 'function';
const HOST = IS_W ? self : window.__pyShim;
const BASE = new URL('../vendor/pyodide/', IS_W ? self.location.href : (document.currentScript ? document.currentScript.src : location.href)).href;
let py = null, ready = null, LP = {};
const post = (m, tr) => HOST.postMessage(m);
let curId = 0;
const loadScript = u => IS_W ? Promise.resolve(importScripts(u)) : new Promise((ok, no) => { const e = document.createElement('script'); e.src = u; e.onload = ok; e.onerror = () => no(new Error('could not load ' + u)); document.head.appendChild(e); });
const PRE = `
import sys, io, os, base64, json, ast, builtins, traceback, types
os.makedirs('/home/pyodide/work', exist_ok=True)
os.environ['MPLBACKEND'] = 'agg'
os.environ['MPLCONFIGDIR'] = '/tmp/mpl'
_NS = {'__name__': '__main__'}
_STDIN = []
def _set_stdin(txt):
    _STDIN[:] = txt.split('\\n') if txt else []
def _input(prompt=''):
    print(prompt, end='')
    if _STDIN:
        v = _STDIN.pop(0); print(v); return v
    raise EOFError('input() has no data. Type the answers in the Input box (one line per input() call) and run again.')
builtins.input = _input
def _figs():
    out = []
    try:
        import matplotlib
        matplotlib.use('agg')
        import matplotlib.pyplot as plt
        for n in plt.get_fignums():
            f = plt.figure(n); b = io.BytesIO(); f.savefig(b, format='png', dpi=110, bbox_inches='tight', facecolor='white')
            out.append(base64.b64encode(b.getvalue()).decode())
        plt.close('all')
    except ImportError:
        pass
    return out
def _run_cell(src):
    tree = ast.parse(src, '<cell>', 'exec')
    last = None
    if tree.body and isinstance(tree.body[-1], ast.Expr):
        last = ast.Expression(tree.body.pop().value)
    exec(compile(tree, '<cell>', 'exec'), _NS)
    if last is not None:
        v = eval(compile(last, '<cell>', 'eval'), _NS)
        if v is not None:
            _NS['_'] = v
            h = getattr(v, '_repr_html_', None)
            if h is not None:
                try:
                    html = h()
                    if html: return ('html', html)
                except Exception:
                    pass
            return ('text', repr(v))
    return None
def _run_file(path):
    import runpy
    d = os.path.dirname(path)
    if d not in sys.path: sys.path.insert(0, d)
    for m in [k for k, v in list(sys.modules.items()) if getattr(v, '__file__', None) and str(v.__file__).startswith('/home/pyodide/work')]:
        del sys.modules[m]
    import json as _j
    sys.argv = [path] + list(_j.loads(globals().get('_ARGV_J') or '[]')[1:])
    runpy.run_path(path, run_name='__main__')
def _go(mode, src):
    try:
        if mode == 'file':
            _run_file(src); return ('ok', None)
        return ('ok', _run_cell(src))
    except BaseException:
        return ('err', _tb())
def _trace(src):
    import json, types
    steps = []; buf = io.StringIO(); old = sys.stdout; res = {'err': None}
    g = {'__name__': '__main__'}
    def fmt(v):
        try: r = repr(v)
        except Exception: r = '<?>'
        return r if len(r) < 70 else r[:67] + '...'
    def tr(frame, ev, arg):
        if frame.f_code.co_filename != '<trace>': return None
        if ev not in ('line', 'return'): return tr
        if len(steps) >= 300: raise RuntimeError('Trace stopped after 300 steps')
        loc = frame.f_globals if frame.f_code.co_name == '<module>' else frame.f_locals
        vs = {k: fmt(v) for k, v in list(loc.items()) if not k.startswith('__') and not isinstance(v, (types.ModuleType, types.FunctionType, type, types.BuiltinFunctionType))}
        steps.append({'line': frame.f_lineno, 'fn': frame.f_code.co_name, 'ev': ev, 'vars': vs, 'out': buf.getvalue()[-400:]})
        return tr
    try:
        code = compile(src, '<trace>', 'exec')
        sys.stdout = buf; sys.settrace(tr)
        try: exec(code, g)
        finally: sys.settrace(None); sys.stdout = old
    except BaseException:
        res['err'] = _tb()
    res['steps'] = steps; res['out'] = buf.getvalue()
    return json.dumps(res)
def _tb():
    et, ev, tb = sys.exc_info()
    lines = traceback.format_exception(et, ev, tb)
    keep = [l for l in lines if 'pyodide' not in l.split('\\n')[0] or '<cell>' in l]
    return ''.join(lines[:1] + [l for l in lines[1:] if '/lib/python3' not in l.split('\\n')[0] and '_pyodide' not in l.split('\\n')[0] and 'File "<exec>"' not in l.split('\\n')[0] and '<frozen' not in l.split('\\n')[0]])
`;

const DLOG = []; const dl = m => { DLOG.push(m); if (DLOG.length > 80) DLOG.shift(); };
async function probe() {
  const out = [];
  for (const n of ['pyodide.js', 'pyodide.asm.js', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']) {
    try { const r = await fetch(BASE + n); const b = await r.arrayBuffer(); const h = new Uint8Array(b.slice(0, 4)); out.push(n + ': HTTP ' + r.status + ', ' + b.byteLength + ' bytes, type ' + (r.headers.get('content-type') || '?') + ', head ' + Array.from(h).map(x => x.toString(16).padStart(2, '0')).join('')); }
    catch (e) { out.push(n + ': fetch failed ' + (e && e.message || e)); }
  }
  return out;
}
async function init() {
  dl('start ' + new Date().toISOString());
  try {
    await loadScript(BASE + 'pyodide.js');
    py = await loadPyodide({ indexURL: BASE, stdout: s => dl('out: ' + s), stderr: s => dl('err: ' + s) });
  } catch (e) {
    dl('init error: ' + String(e && e.stack || e));
    let pr = []; try { pr = await probe(); } catch (x) { }
    post({ t: 'diag', s: DLOG.join('\n') + '\n--- files as the worker sees them ---\n' + pr.join('\n') });
    const missing = pr.filter(x => /HTTP (404|0)|failed/.test(x) || /type text\/html/.test(x)).length;
    throw new Error((String(e && e.message || e)) + (missing ? ' (some Python files are missing or unreadable)' : ''));
  }
  LP = { messageCallback: () => { }, errorCallback: () => { } };
  py.setStdout({ batched: s => post({ t: 'out', id: curId, s: s + '\n' }) });
  py.setStderr({ batched: s => post({ t: 'err', id: curId, s: s + '\n' }) });
  py.runPython(PRE);
  post({ t: 'ready', version: py.version, python: py.runPython('import sys;sys.version.split()[0]') });
}
ready = init().catch(e => post({ t: 'fatal', s: String(e && e.message || e) }));

function syncIn(files, bins) {
  const FS = py.FS, root = '/home/pyodide/work';
  // clear
  const rm = p => { for (const n of FS.readdir(p)) { if (n === '.' || n === '..') continue; const f = p + '/' + n; const st = FS.stat(f); if (FS.isDir(st.mode)) { rm(f); FS.rmdir(f); } else FS.unlink(f); } };
  rm(root);
  const mk = path => { const parts = path.split('/'); parts.pop(); let cur = root; for (const p of parts) { cur += '/' + p; try { FS.mkdir(cur); } catch (e) { } } };
  for (const [n, txt] of Object.entries(files || {})) { mk(n); FS.writeFile(root + '/' + n, txt); }
  for (const [n, b64] of Object.entries(bins || {})) { mk(n); const bin = atob(b64); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); FS.writeFile(root + '/' + n, u); }
  FS.chdir(root);
}
function syncOut() {
  const FS = py.FS, root = '/home/pyodide/work', text = {}, bins = {}; const dec = new TextDecoder('utf-8', { fatal: true });
  const walk = (p, rel) => { for (const n of FS.readdir(p)) { if (n === '.' || n === '..' || n === '__pycache__') continue; const f = p + '/' + n, r = rel ? rel + '/' + n : n; const st = FS.stat(f); if (FS.isDir(st.mode)) walk(f, r); else { const u = FS.readFile(f); if (u.length > 3e6) { bins[r] = null; continue; } try { if (u.length > 400000) throw 0; text[r] = dec.decode(u); } catch (e) { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); bins[r] = btoa(s); } } } };
  walk(root, '');
  return { text, bins };
}

async function loadFor(code) {
  const need = new Set();
  if (/\bseaborn\b/.test(code)) { need.add('seaborn'); }
  await py.loadPackagesFromImports(code.replace(/^\s*(import|from)\s+seaborn.*$/gm, ''), LP);
  if (need.has('seaborn') && !py.runPython("'seaborn' in sys.modules or __import__('importlib.util').util.find_spec('seaborn') is not None")) {
    await py.loadPackage(['numpy', 'pandas', 'matplotlib', 'scipy'], LP);
    await py.loadPackage(BASE + 'seaborn-0.13.2-py3-none-any.whl', LP);
  }
}


// ---- pip section: Pyodide packages (offline once downloaded) + micropip (PyPI pure-Python wheels, needs internet) ----
const CDN = 'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/';
let merged = false;
async function mergeFullLock(log) {
  if (merged) return;
  const full = await (await fetch(CDN + 'pyodide-lock.json')).json();
  let n = 0; for (const [k, e] of Object.entries(full.packages)) { if (!py._api.lockfile_packages[k]) { py._api.lockfile_packages[k] = { ...e, file_name: CDN + e.file_name }; n++; } }
  merged = true; log('Online package list loaded (' + n + ' more Pyodide packages available)\n');
}
async function pipJob(m) {
  const log = s => post({ t: 'out', id: m.id, s });
  const cb = { messageCallback: s => log(s + '\n'), errorCallback: s => log(s + '\n') };
  if (m.action === 'list') {
    return JSON.stringify({ loaded: Object.keys(py.loadedPackages).sort(), micropip: py.runPython("import importlib.metadata as md\nsorted(d.metadata['Name']+' '+d.version for d in md.distributions())").toJs() });
  }
  if (m.action === 'install') {
    const done = [], failed = [];
    for (const raw of m.names) {
      const name = String(raw).trim(); if (!name) continue;
      if (!/^[A-Za-z0-9][A-Za-z0-9._\-\[\]<>=!~, ]*$/.test(name)) { failed.push([name, 'Not a valid package name']); continue; }
      try {
        log('> ' + name + '\n');
        const base = name.toLowerCase().replace(/_/g, '-');
        if (py._api.lockfile_packages[base] && !/[<>=!~\[]/.test(name)) { await py.loadPackage(base, cb); done.push([name, 'Pyodide package (works offline after this download)']); continue; }
        await mergeFullLock(log);
        if (py._api.lockfile_packages[base] && !/[<>=!~\[]/.test(name)) { await py.loadPackage(base, cb); done.push([name, 'Pyodide package (downloaded from the Pyodide CDN)']); continue; }
        await py.loadPackage('micropip', cb);
        await py.runPythonAsync('import micropip\nawait micropip.install(' + JSON.stringify(name) + ')');
        done.push([name, 'Installed from PyPI with micropip (pure-Python wheel)']);
      } catch (e) {
        let msg = String(e && e.message || e).split('\n').filter(x => x.trim()).pop() || 'failed';
        failed.push([name, msg]);
      }
    }
    return JSON.stringify({ done, failed });
  }
  throw new Error('unknown pip action');
}

HOST.onmessage = async ev => {
  const m = ev.data; await ready; if (!py) return;
  if (m.t === 'run' && m.mode === 'pip') {
    curId = m.id;
    try { const r = await pipJob(m); post({ t: 'done', id: m.id, res: r, figs: [], err: null }); }
    catch (e) { post({ t: 'done', id: m.id, err: String(e && e.message || e), figs: [] }); }
    return;
  }
  if (m.t === 'run') {
    curId = m.id;
    try {
      post({ t: 'status', id: m.id, s: 'loading' });
      py.globals.get('_set_stdin')(m.stdin || '');
      if (m.files) syncIn(m.files, m.bins);
      let src = m.code;
      if (m.mode === 'file') src = (m.files[m.path] != null ? m.files[m.path] : '') ;
      await loadFor(src + '\n' + Object.values(m.files || {}).join('\n').slice(0, 200000));
      post({ t: 'status', id: m.id, s: 'running' });
      py.globals.set('_SRC', m.mode === 'file' ? '/home/pyodide/work/' + m.path : m.code);
      let res = null, err = null;
      if (m.reset) py.runPython("_NS.clear(); _NS['__name__']='__main__'");
      py.globals.set('_ARGV_J', JSON.stringify(m.argv || []));
      py.globals.set('_MODE', m.mode === 'file' ? 'file' : 'cell');
      if (m.mode === 'trace') { const tj = py.runPython('_trace(_SRC)'); post({ t: 'done', id: m.id, res: ['trace', tj], figs: [], err: null }); return; }
      const r0 = py.runPython('_go(_MODE, _SRC)').toJs();
      if (r0[0] === 'err') err = r0[1] || 'Error'; else res = r0[1];
      let figs = py.runPython('_figs()').toJs();
      const out = m.sync ? syncOut() : null;
      post({ t: 'done', id: m.id, res, err, figs, out });
    } catch (e) { post({ t: 'done', id: m.id, err: String(e && e.message || e), figs: [] }); }
  } else if (m.t === 'reset') {
    py.runPython("_NS.clear(); _NS['__name__']='__main__'"); post({ t: 'reset', id: m.id });
  }
};
})();

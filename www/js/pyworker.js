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
def _pd_setup():
    pd = sys.modules.get('pandas')
    if pd is None or getattr(pd, '_dl_set', False): return
    try:
        pd.set_option('display.max_rows', 1000); pd.set_option('display.max_columns', 500)
        pd.set_option('display.max_colwidth', 300); pd.set_option('display.expand_frame_repr', False)
        pd.set_option('display.width', 250); pd._dl_set = True
    except Exception:
        pass
def _df_html(v):
    pd = sys.modules.get('pandas')
    if pd is None: return None
    if isinstance(v, pd.Series): v = v.to_frame()
    if not isinstance(v, pd.DataFrame): return None
    n, c = v.shape
    cap = max(200, min(3000, 30000 // max(c, 1)))
    with pd.option_context('display.max_colwidth', 300):
        h = v.iloc[:cap].to_html(max_rows=None, max_cols=None, border=0, show_dimensions=False)
    note = '%d rows x %d columns' % (n, c)
    if n > cap:
        note += ' | showing rows 1 to %d. The other %d rows are not shown here: use .iloc[%d:%d] to see the next ones, or filter first.' % (cap, n - cap, cap, cap * 2)
    return '<div class="dfn">' + note + '</div>' + h
def _run_cell(src):
    tree = ast.parse(src, '<cell>', 'exec')
    last = None
    if tree.body and isinstance(tree.body[-1], ast.Expr):
        last = ast.Expression(tree.body.pop().value)
    exec(compile(tree, '<cell>', 'exec'), _NS)
    _pd_setup()
    if last is not None:
        v = eval(compile(last, '<cell>', 'eval'), _NS)
        if v is not None:
            _NS['_'] = v
            try:
                dh = _df_html(v)
                if dh: return ('html', dh)
            except Exception:
                pass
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
    // Pyodide swallows a failed standard-library install (console.error only) and then dies with exit(1).
    // Read python_stdlib.zip ourselves, check it, hand it over as a blob and also write it into the virtual
    // file system, and record any console.error in the log.
    const ce = console.error; console.error = (...a) => { dl('console.error: ' + a.map(x => String((x && x.stack) || x)).join(' ')); try { ce.apply(console, a); } catch (e) { } };
    // Root cause of "Program terminated with exit(1)" on Arabic phones: Emscripten reads the time zone name with
    // toLocaleTimeString(undefined, {timeZoneName}), which returns an Arabic name; it is cut to 16 bytes in the
    // middle of a character, Python then fails to decode it and cannot start. Ask for the English name.
    try { const o = Date.prototype.toLocaleTimeString; if (!o.__dl) { const f = function (l, x) { return x && x.timeZoneName ? o.call(this, 'en-US', x) : o.apply(this, arguments); }; f.__dl = 1; Date.prototype.toLocaleTimeString = f; } } catch (e) { dl('tz name override failed: ' + e); }
    let sz = null, sURL;
    for (let k = 0; k < 3 && !sz; k++) try {
      if (k) await new Promise(o => setTimeout(o, 500 * k));
      const r = await fetch(BASE + 'python_stdlib.zip'); const b = new Uint8Array(await r.arrayBuffer());
      if (!r.ok || b.length < 1000000 || b[0] !== 0x50 || b[1] !== 0x4b) throw new Error('HTTP ' + r.status + ', ' + b.length + ' bytes, not a zip');
      sz = b; sURL = URL.createObjectURL(new Blob([b], { type: 'application/zip' })); dl('stdlib read ok, ' + b.length + ' bytes');
    } catch (e) { dl('stdlib read failed (try ' + (k + 1) + '): ' + String(e && e.message || e)); }
    py = await loadPyodide({ indexURL: BASE, stdLibURL: sURL, stdout: s => dl('out: ' + s), stderr: s => dl('err: ' + s),
      fsInit: sz ? async FS => { try { FS.mkdirTree('/lib'); FS.writeFile('/lib/python312.zip', sz); dl('stdlib written to /lib/python312.zip'); } catch (e) { dl('stdlib write failed: ' + e); } } : undefined });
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

const LANG_PKGS = {"h11":{"name":"h11","version":"0.14.0","sha256":"179511e1878e1e4fb6739c944b7c653403cee7334041c6870f790a9f8029991a","package_type":"package","imports":["h11"],"depends":[],"install_dir":"site","unvendored_tests":true,"file_name":"h11-0.14.0-py3-none-any.whl"},"httpcore":{"name":"httpcore","version":"1.0.7","sha256":"2409f092fbd9ae88a1e31899e1e2e97c5955fa3fac22a5f1765c2b546b1a581e","package_type":"package","imports":["httpcore"],"depends":["certifi","h11","ssl"],"install_dir":"site","unvendored_tests":false,"file_name":"httpcore-1.0.7-py3-none-any.whl"},"ssl":{"name":"ssl","version":"1.0.0","sha256":"1af0b011a3043331a8a2a358832dcee736deff73a55ad0393222ea533942094a","package_type":"cpython_module","imports":["ssl","_ssl"],"depends":["openssl"],"install_dir":"site","unvendored_tests":false,"file_name":"ssl-1.0.0-cp312-cp312-pyodide_2024_0_wasm32.whl"},"openssl":{"name":"openssl","version":"1.1.1w","sha256":"20b92cd9b9adb1a739af9f93772b60c084203aacf63ae1b2353951bd80c97f08","package_type":"shared_library","imports":[],"depends":[],"install_dir":"dynlib","unvendored_tests":false,"file_name":"openssl-1.1.1w.zip"},"certifi":{"name":"certifi","version":"2024.12.14","sha256":"a5f31d8fbcd66632ba9fe6face6471c4d4df2e85cd6c46bd0c5ff58eb903a4ad","package_type":"package","imports":["certifi"],"depends":[],"install_dir":"site","unvendored_tests":false,"file_name":"certifi-2024.12.14-py3-none-any.whl"},"idna":{"name":"idna","version":"3.7","sha256":"9d4685891e3e37434e09b1becda7e96a284e660c7aea9222564d88b6c3527c09","package_type":"package","imports":["idna"],"depends":[],"install_dir":"site","unvendored_tests":false,"file_name":"idna-3.7-py3-none-any.whl"},"msgpack":{"name":"msgpack","version":"1.1.0","sha256":"5eef122129d4f45f81a766989b0b7e93717188d04c3d8207cc0aa51f40942e7e","package_type":"package","imports":["msgpack"],"depends":[],"install_dir":"site","unvendored_tests":false,"file_name":"msgpack-1.1.0-cp312-cp312-pyodide_2024_0_wasm32.whl"},"sniffio":{"name":"sniffio","version":"1.3.1","sha256":"9215f9917b34fc73152b134a3fc0a2eb0e4a49b0b956100cad75e84943412bb9","package_type":"package","imports":["sniffio"],"depends":[],"install_dir":"site","unvendored_tests":true,"file_name":"sniffio-1.3.1-py3-none-any.whl"},"anyio":{"name":"anyio","version":"4.9.0","sha256":"e1d9180d4361fd71d1bc4a7007fea6cae1d18792dba9d07eaad89f2a8562f71c","package_type":"package","imports":["anyio"],"depends":["ssl","sniffio","typing-extensions"],"install_dir":"site","unvendored_tests":false,"file_name":"anyio-4.9.0-py3-none-any.whl"},"httpx":{"name":"httpx","version":"0.28.1","sha256":"4ca06d11b8dc47f96ec55f5ad601ea95a22d34cde012af826d2ba7640f051a7c","package_type":"package","imports":["httpx"],"depends":[],"install_dir":"site","unvendored_tests":false,"file_name":"httpx-0.28.1-py3-none-any.whl"},"pyyaml":{"name":"pyyaml","version":"6.0.2","sha256":"444d034ede13ca0a2961a1215838fb7d4cf6fa98ba7fe5e2a09e5063180af2bf","package_type":"package","imports":["_yaml","yaml"],"depends":[],"install_dir":"site","unvendored_tests":false,"file_name":"pyyaml-6.0.2-cp312-cp312-pyodide_2024_0_wasm32.whl"},"requests":{"name":"requests","version":"2.31.0","sha256":"aa9e565a1522a7b700e0801c429f7139c5e5c56d22c1b20e2987351a5e0cc48b","package_type":"package","imports":["requests"],"depends":["charset-normalizer","idna","urllib3","certifi"],"install_dir":"site","unvendored_tests":false,"file_name":"requests-2.31.0-py3-none-any.whl"},"urllib3":{"name":"urllib3","version":"2.2.3","sha256":"902ea205c74f46402ea539ac68a7095117d20734c7ee6b7a6de1ca88224604f9","package_type":"package","imports":["urllib3"],"depends":[],"install_dir":"site","unvendored_tests":false,"file_name":"urllib3-2.2.3-py3-none-any.whl"},"charset-normalizer":{"name":"charset-normalizer","version":"3.3.2","sha256":"b83440eee4a1398f9a71186169cdc17b84cdb93a63e61f3c6347dd1463a11fca","package_type":"package","imports":["charset_normalizer"],"depends":[],"install_dir":"site","unvendored_tests":false,"file_name":"charset_normalizer-3.3.2-py3-none-any.whl"},"zstandard":{"name":"zstandard","version":"0.22.0","sha256":"8c83038208fd422dd2f1adaed69afabf7b3d6e72c7669fbb07a98dc3c8b8a049","package_type":"package","imports":["zstandard"],"depends":["cffi"],"install_dir":"site","unvendored_tests":false,"file_name":"zstandard-0.22.0-cp312-cp312-pyodide_2024_0_wasm32.whl"},"cffi":{"name":"cffi","version":"1.17.1","sha256":"3844b091b8da880622d16c428a545d6a2753dfc148240f1328019375e6f70868","package_type":"package","imports":["cffi"],"depends":["pycparser"],"install_dir":"site","unvendored_tests":false,"file_name":"cffi-1.17.1-cp312-cp312-pyodide_2024_0_wasm32.whl"},"pycparser":{"name":"pycparser","version":"2.22","sha256":"9c907f3feea2a7cfdfcf6e2d95cf4de123ac41a9afc1a724fd72377385000385","package_type":"package","imports":["pycparser"],"depends":[],"install_dir":"site","unvendored_tests":false,"file_name":"pycparser-2.22-py3-none-any.whl"},"xxhash":{"name":"xxhash","version":"3.4.1","sha256":"256f1841d90a000f0b2bee76850a9d68975aed446c4449777710a7398591dfd8","package_type":"package","imports":["xxhash"],"depends":[],"install_dir":"site","unvendored_tests":false,"file_name":"xxhash-3.4.1-cp312-cp312-pyodide_2024_0_wasm32.whl"},"orjson":{"name":"orjson","version":"3.10.1","sha256":"d492fd640b39620ec1ffb89441d74119b35baf77f672226aa9ee05ebdb29ca9b","package_type":"package","imports":["orjson"],"depends":[],"install_dir":"site","unvendored_tests":false,"file_name":"orjson-3.10.1-cp312-cp312-pyodide_2024_0_wasm32.whl"},"pydantic":{"name":"pydantic","version":"2.10.5","sha256":"dd344e353e3c3a2d972c1198744a4f4ba1e2ce586e903187cca9fdaafb46c63d","package_type":"package","imports":["pydantic"],"depends":["typing-extensions","pydantic_core","annotated-types"],"install_dir":"site","unvendored_tests":false,"file_name":"pydantic-2.10.5-py3-none-any.whl"},"annotated-types":{"name":"annotated-types","version":"0.6.0","sha256":"9733de5d59580defb40ad7bd8a5d53a0fac03de7a13028d95cacc4e81945c97c","package_type":"package","imports":["annotated_types"],"depends":[],"install_dir":"site","unvendored_tests":true,"file_name":"annotated_types-0.6.0-py3-none-any.whl"},"pydantic-core":{"name":"pydantic_core","version":"2.27.2","sha256":"eefd735db79e36e3425e4a821fc9df6cb172d2845f0d4a2a1038eb5f4d5c1d0c","package_type":"package","imports":["pydantic_core"],"depends":[],"install_dir":"site","unvendored_tests":false,"file_name":"pydantic_core-2.27.2-cp312-cp312-pyodide_2024_0_wasm32.whl"},"typing-extensions":{"name":"typing-extensions","version":"4.16.0","sha256":"481caa481374e813c1b176ada14e97f1f67a4539ce9cfeb3f350d78d6370c2e8","package_type":"package","imports":["typing_extensions"],"depends":[],"install_dir":"site","shared_library":false,"unvendored_tests":false,"file_name":"typing_extensions-4.16.0-py3-none-any.whl"},"tenacity":{"name":"tenacity","version":"9.2.1","sha256":"9e56f17539296baab7beabb08b92f6ee3d7be92d8be72d763360677c2ad6580e","package_type":"package","imports":["tenacity"],"depends":[],"install_dir":"site","shared_library":false,"unvendored_tests":false,"file_name":"tenacity-9.2.1-py3-none-any.whl"},"jsonpointer":{"name":"jsonpointer","version":"3.12","sha256":"89f391335ee2719ae72149e1bf30a4d4c7c5d92f15a3f53faa8d20cc7c6c7f19","package_type":"package","imports":["jsonpointer"],"depends":[],"install_dir":"site","shared_library":false,"unvendored_tests":false,"file_name":"jsonpointer-3.12-py3-none-any.whl"},"jsonpatch":{"name":"jsonpatch","version":"1.48","sha256":"389f25f006940b7bc939c33ca0f6cf8875527dc70599520652a269040ce40b63","package_type":"package","imports":["jsonpatch"],"depends":["jsonpointer"],"install_dir":"site","shared_library":false,"unvendored_tests":false,"file_name":"jsonpatch-1.48-py3-none-any.whl"},"requests-toolbelt":{"name":"requests-toolbelt","version":"1.0.0","sha256":"cccfdd665f0a24fcf4726e690f65639d272bb0637b9b92dfd91a5568ccf6bd06","package_type":"package","imports":["requests_toolbelt"],"depends":["requests"],"install_dir":"site","shared_library":false,"unvendored_tests":false,"file_name":"requests_toolbelt-1.0.0-py2.py3-none-any.whl"},"langchain-core":{"name":"langchain-core","version":"0.3.45","sha256":"fe560d644c102c3f5dcfb44eb5295e26d22deab259fdd084f6b1b55a0350b77c","package_type":"package","imports":["langchain_core"],"depends":["pydantic","pyyaml","packaging","typing-extensions","tenacity","jsonpatch","langsmith"],"install_dir":"site","shared_library":false,"unvendored_tests":false,"file_name":"langchain_core-0.3.45-py3-none-any.whl"},"langsmith":{"name":"langsmith","version":"0.3.45","sha256":"5b55f0518601fa65f3bb6b1a3100379a96aa7b3ed5e9380581615ba9c65ed8ed","package_type":"package","imports":["langsmith"],"depends":["httpx","orjson","requests","requests-toolbelt","zstandard","pydantic","packaging"],"install_dir":"site","shared_library":false,"unvendored_tests":false,"file_name":"langsmith-0.3.45-py3-none-any.whl"},"langgraph-checkpoint":{"name":"langgraph-checkpoint","version":"2.0.20","sha256":"e211c396fafa3c62d2ca4f9fe1537b5a1e04e0b61482a261b85065c0efeb2e2e","package_type":"package","imports":["langgraph_checkpoint"],"depends":["langchain-core","msgpack"],"install_dir":"site","shared_library":false,"unvendored_tests":false,"file_name":"langgraph_checkpoint-2.0.20-py3-none-any.whl"},"langgraph-prebuilt":{"name":"langgraph-prebuilt","version":"0.1.8","sha256":"ae97b828ae00be2cefec503423aa782e1bff165e9b94592e224da132f2526968","package_type":"package","imports":["langgraph_prebuilt"],"depends":["langchain-core","langgraph-checkpoint"],"install_dir":"site","shared_library":false,"unvendored_tests":false,"file_name":"langgraph_prebuilt-0.1.8-py3-none-any.whl"},"langgraph-sdk":{"name":"langgraph-sdk","version":"0.1.74","sha256":"3a265c3757fe0048adad4391d10486db63ef7aa5a2cbd22da22d4503554cb890","package_type":"package","imports":["langgraph_sdk"],"depends":["httpx","orjson"],"install_dir":"site","shared_library":false,"unvendored_tests":false,"file_name":"langgraph_sdk-0.1.74-py3-none-any.whl"},"langgraph":{"name":"langgraph","version":"0.3.34","sha256":"4bf8af313ce7686e8a7597ca5441341ec89f9a9fe73ba1b07c116755efa3117d","package_type":"package","imports":["langgraph"],"depends":["langchain-core","langgraph-checkpoint","langgraph-prebuilt","langgraph-sdk","xxhash","pydantic"],"install_dir":"site","shared_library":false,"unvendored_tests":false,"file_name":"langgraph-0.3.34-py3-none-any.whl"}};

// LangChain / LangGraph / LangSmith: real libraries, shipped inside the app (www/vendor/lang), every file SHA-256 checked by Pyodide.
let langOK = false;
async function ensureLang() {
  if (langOK) return;
  const lp = py._api.lockfile_packages;
  for (const [k, e] of Object.entries(LANG_PKGS)) lp[k] = { ...e, file_name: new URL('../lang/' + e.file_name, BASE).href };
  await py.loadPackage(['packaging'], LP);
  await py.loadPackage(['langgraph', 'langchain-core', 'langsmith'], LP);
  // The phone's Python has no threads. LangGraph and LangChain hand work to a thread pool; run that work inline, one task after another.
  py.runPython(`
import concurrent.futures as _cf
def _inline_submit(self, fn, /, *a, **k):
    f = _cf.Future()
    try: f.set_result(fn(*a, **k))
    except BaseException as e: f.set_exception(e)
    return f
_cf.ThreadPoolExecutor.submit = _inline_submit
`);
  langOK = true;
}
// dl_llm: DataLab's offline SIMULATED LLM (OpenAI-style interface). Source ships in www/vendor/lang/dl_llm.py.
let simSrc = null;
async function ensureSim() {
  if (!simSrc) simSrc = await (await fetch(new URL('../lang/dl_llm.py', BASE).href)).text();
  py.globals.set('_SIMSRC', simSrc);
  py.runPython("import sys, types\n_m = sys.modules.get('dl_llm')\nif _m is None or (not hasattr(_m, 'SimChatModel') and 'langchain_core' in sys.modules or True and _m is None):\n    _m = types.ModuleType('dl_llm'); sys.modules['dl_llm'] = _m; exec(compile(_SIMSRC, 'dl_llm.py', 'exec'), _m.__dict__)");
}
async function loadFor(code) {
  const need = new Set();
  if (/\b(langchain\w*|langgraph\w*|langsmith)\b/.test(code)) await ensureLang();
  if (/vectorstore|InMemoryVectorStore/i.test(code) && /langchain/.test(code)) await py.loadPackage(['numpy'], LP);
  if (/\bdl_llm\b/.test(code)) await ensureSim();
  if (/\bseaborn\b/.test(code)) { need.add('seaborn'); }
  await py.loadPackagesFromImports(code.replace(/^\s*(import|from)\s+seaborn.*$/gm, ''), LP);
  if (need.has('seaborn') && !py.runPython("'seaborn' in sys.modules or __import__('importlib.util').util.find_spec('seaborn') is not None")) {
    await py.loadPackage(['numpy', 'pandas', 'matplotlib', 'scipy'], LP);
    await py.loadPackage(BASE + 'seaborn-0.13.2-py3-none-any.whl', LP);
  }
}


// ---- pip section: Pyodide packages (offline once downloaded) + micropip (PyPI pure-Python wheels, needs internet) ----
const CDN = 'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/';
// a failed CDN fetch offline surfaces as a bare "Failed to fetch"; translate it into
// something the user can act on. Exposed for tests (the worker itself needs Pyodide).
const netErr = e => /failed to fetch|network ?error|load failed|network request failed|fetch failed/i.test(String(e && e.message || e));
const OFFLINE_MSG = 'No internet connection. Connect once to download this; the bundled libraries (numpy, pandas, matplotlib, scipy, scikit-learn, seaborn) work fully offline.';
if (typeof self !== 'undefined') self.__pywTest = { netErr };
let merged = false;
async function mergeFullLock(log) {
  if (merged) return;
  let full;
  try { full = await (await fetch(CDN + 'pyodide-lock.json')).json(); }
  catch (e) { throw new Error(OFFLINE_MSG); }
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
      let kind = 'other';
      try {
        log('> ' + name + '\n');
        const base = name.toLowerCase().replace(/_/g, '-');
        if (py._api.lockfile_packages[base] && !/[<>=!~\[]/.test(name)) { await py.loadPackage(base, cb); done.push([name, 'Pyodide package (works offline after this download)']); continue; }
        await mergeFullLock(log);
        if (py._api.lockfile_packages[base] && !/[<>=!~\[]/.test(name)) { await py.loadPackage(base, cb); done.push([name, 'Pyodide package (downloaded from the Pyodide CDN)']); continue; }
        if (base === 'seaborn') {
          await py.loadPackage(['numpy', 'pandas', 'matplotlib', 'scipy'], cb);
          await py.loadPackage(BASE + 'seaborn-0.13.2-py3-none-any.whl', cb);
          done.push([name, 'Built into the app (works offline)']); continue;
        }
        await py.loadPackage('micropip', cb);
        let target = name;
        if (/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name)) {
          let meta;
          try {
            const r = await fetch('https://pypi.org/pypi/' + encodeURIComponent(name) + '/json');
            if (r.status === 404) { kind = 'notfound'; throw new Error('PyPI has no package named "' + name + '". Check the spelling.'); }
            if (!r.ok) throw new Error('PyPI answered HTTP ' + r.status);
            meta = await r.json();
          } catch (e) {
            if (kind === 'notfound') throw e;
            kind = 'net'; throw new Error('Could not reach PyPI (pypi.org) from the app: ' + String(e && e.message || e) + '. Check the connection and try again.');
          }
          const w = (meta.urls || []).find(u => u.packagetype === 'bdist_wheel' && /-(py3|py2\.py3)-none-any\.whl$/.test(u.filename));
          if (!w) { kind = 'c'; throw new Error('PyPI has no pure-Python wheel for ' + name + ' (it needs compiled code, which Pyodide cannot build on the phone).'); }
          target = w.url;
        }
        await py.runPythonAsync('import micropip\nawait micropip.install(' + JSON.stringify(target) + ')');
        done.push([name, 'Installed from PyPI with micropip (pure-Python wheel)']);
      } catch (e) {
        let msg = netErr(e) ? OFFLINE_MSG : (String(e && e.message || e).split('\n').filter(x => x.trim()).pop() || 'failed');
        if (kind === 'other' && /loading micropip|load micropip|failed to load/i.test(String(e && e.message || e))) { kind = 'net'; msg = 'Could not download the installer (micropip) from the Pyodide CDN. Check the connection and try again.'; }
        if (netErr(e) && kind === 'other') kind = 'net';
        if (kind === 'other' && /Can't fetch metadata|find a pure Python 3 wheel/i.test(String(e && e.message || e))) kind = /wheel/i.test(String(e && e.message)) ? 'c' : 'net';
        failed.push([name, msg, kind]);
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
      if (m.keys) self.DL_KEYS = m.keys;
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
    } catch (e) { post({ t: 'done', id: m.id, err: netErr(e) ? OFFLINE_MSG : String(e && e.message || e), figs: [] }); }
  } else if (m.t === 'reset') {
    py.runPython("_NS.clear(); _NS['__name__']='__main__'"); post({ t: 'reset', id: m.id });
  }
};
})();

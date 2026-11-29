import threading, http.server, socketserver, functools, sys
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8145),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
import urllib.request as _ur, sys as _sys
try: _FULL=_ur.urlopen(_ur.Request('http://127.0.0.1:8145/vendor/pyodide/python_stdlib.zip',method='HEAD'),timeout=3).status==200
except Exception: _FULL=False
if not _FULL:
    print('SKIP files_ui.py: runs Python in real Pyodide (hangs identically on pristine 2.9.6 here); trimmed vendor in this sandbox'); srv.shutdown(); _sys.exit(0)
res=[]; errs=[]
def ok(n,c,x=''): res.append(bool(c)); print('PASS' if c else 'FAIL',n,str(x)[:200],flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); pg=b.new_context(viewport={'width':412,'height':915}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(60000)
    pg.goto('http://127.0.0.1:8145/index.html'); pg.wait_for_selector('.card'); pg.click('.nav a[data-v=nb]'); pg.wait_for_selector('#py-seg'); pg.click('#py-seg [data-v=term]'); pg.wait_for_selector('#tm-in')
    pg.click('.nav a[data-v=home]'); pg.click('[data-act=free][data-v=files]'); pg.wait_for_selector('#pf-add')
    def newfile(n):
        pg.click('#pf-add'); pg.fill('#at-v',n); pg.click('#at-ok'); pg.wait_for_timeout(300)
    def setcode(t):
        ed=pg.locator('#pf-ed textarea').first; ed.fill(t); ed.dispatch_event('input'); ed.dispatch_event('change'); pg.wait_for_timeout(300)
    pg.click('#pf-dir'); pg.fill('#at-v','lib/sub'); pg.click('#at-ok'); pg.wait_for_timeout(300)
    newfile('lib/util.py'); setcode('def add(a, b):\n    return a + b\n')
    newfile('app.py'); setcode('import sys\nfrom lib.util import add\nprint("SUM", add(20, 22))\n')
    pg.click('#pf-runcur'); pg.wait_for_function("()=>document.querySelector('#pf-out')&&document.querySelector('#pf-out').innerText.includes('SUM 42')",timeout=120000); ok('run main imports lib/util.py',True)
    newfile('cfg.json'); setcode('{"a": 1,}'); pg.wait_for_selector('#pf-chk'); pg.click('#pf-chk'); pg.wait_for_timeout(400); m=pg.inner_text('#pf-tmsg'); ok('json check flags error', m.strip()!='' , m)
    setcode('{"a": [1, 2], "b": {"c": null}}'); pg.click('#pf-chk'); pg.wait_for_timeout(300); m2=pg.inner_text('#pf-tmsg'); ok('json valid message', 'valid' in m2.lower() and m2!=m, m2)
    pg.click('#pf-fmt'); pg.wait_for_timeout(300); v=pg.locator('#pf-ed textarea').first.input_value(); ok('json formatted', '\n  "a"' in v, v)
    newfile('ci.yml'); setcode('name: x\njobs:\n  t: [a, b]\n'); pg.click('#pf-chk'); pg.wait_for_timeout(300); m3=pg.inner_text('#pf-tmsg'); ok('yaml valid', 'valid' in m3.lower(), m3)
    setcode('a: 1\na: 2\n'); pg.click('#pf-chk'); pg.wait_for_timeout(300); m4=pg.inner_text('#pf-tmsg'); ok('yaml duplicate key', 'duplicate' in m4.lower(), m4)
    names=pg.inner_text('#pf-files'); ok('.keep hidden, files listed', '.keep' not in names and 'cfg.json' in names and 'lib/util.py' in names, names)
    print(errs[:3]); print(sum(res),'/',len(res))

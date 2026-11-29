import threading, http.server, socketserver, functools, sys
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8144),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
import urllib.request
FULL=False
try:
    r=urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:8144/vendor/pyodide/python_stdlib.zip',method='HEAD'),timeout=3)
    FULL=r.status==200
except Exception: pass
if not FULL:
    print('SKIP full_ui: pip-install/import checks need real Pyodide; trimmed vendor in this sandbox (auto-runs where full Pyodide is staged)')
    srv.shutdown(); sys.exit(0)
res=[]; errs=[]
def ok(n,c,x=''): res.append(bool(c)); print('PASS' if c else 'FAIL',n,str(x)[:200],flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); pg=b.new_context(viewport={'width':412,'height':915}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(60000)
    pg.goto('http://127.0.0.1:8144/index.html'); pg.wait_for_selector('.card'); pg.click('.nav a[data-v=nb]'); pg.wait_for_selector('#py-seg'); pg.click('#py-seg [data-v=term]'); pg.wait_for_selector('#tm-in')
    def cmd(c, wait=None, t=60000):
        pg.fill('#tm-in',c); pg.click('#tm-go')
        if wait: pg.wait_for_function("(w)=>document.querySelector('#tm-out').innerText.includes(w)", arg=wait, timeout=t)
        else: pg.wait_for_timeout(250)
        return pg.inner_text('#tm-out')
    o=cmd("pip install pyyaml networkx sympy","Pyodide package",240000)
    ok('pip install offline', 'pyyaml' in o.lower(), o[-400:])
    for mods in ["yaml","networkx","sympy","bs4","openpyxl","duckdb","statsmodels.api"]:
        try:
            o=cmd("python -c \"import %s; print('IMP-OK')\""%mods,"IMP-OK",150000); ok('import '+mods, True)
        except Exception as e:
            ok('import '+mods, False, pg.inner_text('#tm-out')[-500:])
    print(errs[:3]); print(sum(res),'/',len(res))

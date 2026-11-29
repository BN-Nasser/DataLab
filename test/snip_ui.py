import threading, http.server, socketserver, functools, sys
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8146),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
import urllib.request as _ur, sys as _sys
try: _FULL=_ur.urlopen(_ur.Request('http://127.0.0.1:8146/vendor/pyodide/python_stdlib.zip',method='HEAD'),timeout=3).status==200
except Exception: _FULL=False
if not _FULL:
    print('SKIP snip_ui: runs Python in real Pyodide; trimmed vendor in this sandbox'); srv.shutdown(); _sys.exit(0)
res=[]; errs=[]
def ok(n,c,x=''): res.append(bool(c)); print('PASS' if c else 'FAIL',n,str(x)[:200],flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); pg=b.new_context(viewport={'width':412,'height':915}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(60000)
    pg.goto('http://127.0.0.1:8146/index.html'); pg.wait_for_selector('.card'); pg.click('.nav a[data-v=nb]'); pg.wait_for_selector('#py-seg'); pg.click('#py-seg [data-v=term]'); pg.wait_for_selector('#tm-in')
    pg.click('.nav a[data-v=home]'); pg.click('[data-act=free][data-v=files]'); pg.wait_for_selector('#pf-add')
    def newfile(n):
        pg.click('#pf-add'); pg.fill('#at-v',n); pg.click('#at-ok'); pg.wait_for_timeout(300)
    def setcode(t):
        ed=pg.locator('#pf-ed textarea').first; ed.fill(t); ed.dispatch_event('input'); ed.dispatch_event('change'); pg.wait_for_timeout(300)
    newfile('snip.py'); pg.click('#pf-snip'); pg.wait_for_selector('[data-sn]'); pg.click('[data-sn="11"]'); pg.wait_for_selector('#pf-runcur'); pg.click('#pf-runcur')
    pg.wait_for_function("()=>document.querySelector('#pf-out')&&document.querySelector('#pf-out').innerText.includes('all tests passed')",timeout=120000); ok('snippet inserts and runs',True)
    print(errs[:3]); print(sum(res),'/',len(res))

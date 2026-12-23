# Offline acceptance (headless Chrome): all non-localhost requests are blocked and counted.
import threading, http.server, socketserver, functools, json
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8148),functools.partial(Q,directory='/tmp/fw')); threading.Thread(target=srv.serve_forever,daemon=True).start()
res=[]; ext=[]; errs=[]
def ok(n,c,x=''): res.append(bool(c)); print('PASS' if c else 'FAIL',n,str(x)[:300],flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); ctx=b.new_context(viewport={'width':412,'height':915})
    def gate(route):
        u=route.request.url
        if u.startswith('http://127.0.0.1') or u.startswith('data:') or u.startswith('blob:'): route.continue_()
        else: ext.append(u); route.abort()
    ctx.route('**/*',gate)
    pg=ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(150000)
    pg.goto('http://127.0.0.1:8148/index.html'); pg.wait_for_selector('.card')
    pg.click('.nav a[data-v=nb]'); pg.wait_for_selector('#nb-cells .cell')
    ta=pg.locator('#nb-cells .cell').first; 
    pg.click('#nb-addc'); n=pg.locator('#nb-cells .cell').count()-1; c=pg.locator('#nb-cells .cell').nth(n)
    c.locator('textarea').fill('import pandas as pd, numpy as np\nprint("NB", pd.DataFrame({"a":[1,2,3]}).a.sum(), np.arange(4).sum())'); c.locator('textarea').dispatch_event('input'); c.locator('.cplay').click()
    pg.wait_for_function("()=>[...document.querySelectorAll('#nb-cells .cout')].some(e=>e.innerText.includes('NB 6 6'))")
    ok('python cell with pandas/numpy offline', True)
    pg.click('.nav a[data-v=sql]'); pg.wait_for_selector('#sq-run'); pg.click('#sq-run'); pg.wait_for_selector('#sq-out table'); ok('sql query on bundled data', pg.locator('#sq-out tbody tr').count()>0)
    ok('zero external requests', len(ext)==0, ext[:5]); print(errs[:3]); print(sum(res),'/',len(res))

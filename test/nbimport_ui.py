import threading, http.server, socketserver, functools, sys
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8176),functools.partial(Q,directory='/downloads/app/www'))
threading.Thread(target=srv.serve_forever,daemon=True).start()
res=[]; errs=[]
def ok(n,c,x=''): res.append(bool(c)); print(('PASS ' if c else 'FAIL ')+n,'' if c else str(x)[:200],flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':412,'height':915}).new_page()
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(60000)
    def imp(path):
        pg.click('.nav a[data-v=nb]'); pg.wait_for_selector('#nb-menu'); pg.click('#nb-menu')
        pg.wait_for_selector('[data-a=imp]')
        with pg.expect_file_chooser() as fci: pg.click('[data-a=imp]')
        fci.value.set_files(path); pg.wait_for_timeout(400)
    pg.goto('http://127.0.0.1:8176/index.html'); pg.wait_for_selector('.card')
    imp('/tmp/big.ipynb')
    pg.wait_for_selector('#nb-cells .cell', timeout=60000)
    n=pg.evaluate("()=>document.querySelectorAll('#nb-cells .cell').length")
    ok('600-cell import capped at 500', n==500, n)
    # empty notebook gets one starter cell
    imp('/tmp/empty.ipynb')
    pg.wait_for_selector('#nb-cells .cell')
    n2=pg.evaluate("()=>document.querySelectorAll('#nb-cells .cell').length")
    ok('empty notebook gets a starter cell', n2==1, n2)
    # corrupt file -> toast, no crash
    imp('/tmp/bad.ipynb')
    pg.wait_for_timeout(600)
    t=pg.evaluate("()=>document.body.innerText")
    ok('corrupt file shows Import failed', 'Import failed' in t)
    ok('app still alive', pg.evaluate("()=>!!document.querySelector('.nav')"))
    ok('no page errors', not errs, str(errs[:2]))
    print(sum(res),'/',len(res))
    b.close()
srv.shutdown()
sys.exit(0 if all(res) else 1)

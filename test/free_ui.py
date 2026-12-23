import threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8142),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
errs=[];res=[]
def ok(n,c): res.append(bool(c)); print('PASS' if c else 'FAIL',n,flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); pg=b.new_context(viewport={'width':412,'height':915}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://127.0.0.1:8142/index.html'); pg.wait_for_selector('.card')
    pg.screenshot(path='/downloads/app/shots/free.png')
    pg.click('[data-act=free][data-v=term]'); pg.wait_for_selector('#tm-in'); ok('free->terminal',True)
    pg.click('.nav a[data-v=home]'); pg.click('[data-act=free][data-v=files]'); pg.wait_for_selector('#pf-run, #pf-files', timeout=10000); ok('free->files',True)
    pg.click('.nav a[data-v=home]'); pg.click('[data-act=free][data-v=sql]'); pg.wait_for_timeout(800); ok('free->sql', pg.locator('.nav a.on[data-v=sql]').count()==1)
    pg.click('.nav a[data-v=home]'); pg.click('[data-act=free][data-v=lx]'); pg.wait_for_timeout(800); ok('free->linux', pg.locator('.nav a.on[data-v=lx]').count()==1)
    pg.click('.nav a[data-v=home]'); pg.click('.iconbtn[data-v=settings]'); pg.wait_for_selector('#s-theme'); pg.click('[data-th=light]'); pg.wait_for_timeout(200)
    ok('theme applies', pg.evaluate("document.documentElement.dataset.theme")=='light')
    pg.reload(); pg.wait_for_selector('.card'); ok('theme persists', pg.evaluate("document.documentElement.dataset.theme")=='light')
    print(errs[:3], sum(res),'/',len(res))

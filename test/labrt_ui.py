import threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8156),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
bad=[]; errs=[]
def ok(name,cond,extra=''):
    print(('PASS ' if cond else 'FAIL ')+name,extra)
    if not cond: bad.append(name)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':412,'height':915}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(15000)
    pg.goto('http://127.0.0.1:8156/index.html'); pg.wait_for_selector('.card')
    pg.click('.nav a[data-v=lx]'); pg.wait_for_selector('#lx-seg'); pg.click('#lx-seg [data-v=lab]'); pg.wait_for_selector('#lx-kind'); pg.wait_for_selector('#lx-in')
    # shell lab: button present
    ok('shell lab has Try-in-real-terminal', pg.locator('#lx-rt').count()==1)
    pg.click('#lx-rt'); pg.wait_for_timeout(300)
    hv=pg.locator('#lx-hv').inner_text()
    ok('shell note says typed not run', 'typed, not run' in hv, hv[:60])
    # git lab: present
    pg.click('#lx-kind [data-v=git]'); pg.wait_for_timeout(400)
    ok('git lab has Try-in-real-terminal', pg.locator('#lx-rt').count()==1)
    # docker lab: absent
    pg.click('#lx-kind [data-v=dk]'); pg.wait_for_timeout(300)
    ok('docker lab hides it', pg.locator('#lx-rt').count()==0)
    # k8s lab: absent
    pg.click('#lx-kind [data-v=k8s]'); pg.wait_for_timeout(300)
    ok('k8s lab hides it', pg.locator('#lx-rt').count()==0)
    ok('no page errors', not errs, str(errs[:2]))
    b.close()
print('bad',bad,'pageerrors',errs[:3])

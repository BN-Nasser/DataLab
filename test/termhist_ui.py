import threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8159),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
bad=[]; errs=[]
def ok(name,cond,extra=''):
    print(('PASS ' if cond else 'FAIL ')+name,extra)
    if not cond: bad.append(name)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':412,'height':915}); pg=ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(15000)
    pg.goto('http://127.0.0.1:8159/index.html'); pg.wait_for_selector('.card')
    pg.click('.nav a[data-v=nb]'); pg.wait_for_selector('#py-seg'); pg.click('#py-seg [data-v=term]'); pg.wait_for_selector('#tm-in')
    pg.fill('#tm-in','pwd'); pg.press('#tm-in','Enter'); pg.wait_for_timeout(400)
    ok('command ran', '/home/user/project' in pg.locator('#tm-out').inner_text())
    pg.fill('#tm-in','ls -la'); pg.press('#tm-in','Enter'); pg.wait_for_timeout(300)
    # reload the whole app; history must survive via localStorage
    pg.reload(); pg.wait_for_selector('.card')
    pg.click('.nav a[data-v=nb]'); pg.wait_for_selector('#py-seg'); pg.click('#py-seg [data-v=term]'); pg.wait_for_selector('#tm-in')
    pg.press('#tm-in','ArrowUp'); pg.wait_for_timeout(150)
    v1=pg.input_value('#tm-in')
    ok('history survives reload (latest first)', v1=='ls -la', v1)
    pg.press('#tm-in','ArrowUp'); pg.wait_for_timeout(150)
    v2=pg.input_value('#tm-in')
    ok('older entry next', v2=='pwd', v2)
    ok('no page errors', not errs, str(errs[:2]))
    b.close()
print('bad',bad,'pageerrors',errs[:3])

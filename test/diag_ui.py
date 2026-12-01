import threading, http.server, socketserver, functools, sys
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8196),functools.partial(Q,directory='/tmp/fp3')); threading.Thread(target=srv.serve_forever,daemon=True).start()
bad=[]
def ok(n,c,x=''):
    print(('PASS ' if c else 'FAIL ')+n,'' if c else x,flush=True)
    if not c: bad.append(n)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':360,'height':780},device_scale_factor=2,is_mobile=True,has_touch=True).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://127.0.0.1:8196/index.html'); pg.wait_for_selector('.card')
    pg.locator('[data-act=area][data-v=sql]').first.click(); pg.wait_for_selector('.mod')
    mods=pg.locator('.mod .mh'); mods.nth(2).click(); pg.wait_for_timeout(400)
    pg.locator('.prac').first.click(); pg.wait_for_selector('.ex')
    ok('diagram shown in lesson', pg.locator('.dgm svg').count()>=1)
    w=pg.evaluate("document.querySelector('.dgm svg').getBoundingClientRect().width"); ok('diagram fits 360px', w<=345, w)
    pg.locator('.dgm').first.scroll_into_view_if_needed(); pg.wait_for_timeout(1200); pg.screenshot(path='/downloads/app/shots/diag_lesson.png')
    ok('no page errors', not errs, errs[:2]); b.close()
print('FAILED' if bad else 'ALL PASS',bad)

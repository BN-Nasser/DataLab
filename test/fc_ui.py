import threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8094),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); errs=[]
    pg=b.new_context(viewport={'width':412,'height':915},device_scale_factor=2,is_mobile=True,has_touch=True).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://127.0.0.1:8094/index.html'); pg.wait_for_selector('.card'); print(pg.inner_text('[data-act=review]'))
    pg.click('[data-act=review]'); pg.wait_for_selector('#fc-card'); pg.click('#fc-card'); pg.wait_for_selector('#fc-ok'); pg.screenshot(path='/downloads/app/shots/fc.png'); pg.click('#fc-ok'); pg.wait_for_selector('#fc-card')
    pg.click('#fc-card'); pg.click('#fc-no'); pg.wait_for_selector('#fc-card')
    print('state', pg.evaluate("Object.keys(window.__ctx.state.fc).length"), errs); b.close()

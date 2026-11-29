import threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8141),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); pg=b.new_context(viewport={'width':412,'height':915}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://127.0.0.1:8141/index.html'); pg.wait_for_selector('.card')
    for th in ['light','paper','dracula','amoled']:
        pg.evaluate("t=>{document.documentElement.dataset.theme=t}",th); pg.wait_for_timeout(300); pg.screenshot(path=f'/downloads/app/shots/th_{th}.png')
    pg.click('.nav a[data-v=nb]'); pg.wait_for_timeout(800); pg.evaluate("t=>{document.documentElement.dataset.theme=t}",'light'); pg.screenshot(path='/downloads/app/shots/th_light_nb.png')
    print(errs[:3])

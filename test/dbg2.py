import threading, http.server, socketserver, functools, time
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8096),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':412,'height':915}).new_page()
    pg.on('response',lambda r:print('404',r.url) if r.status==404 else None); pg.on('pageerror',lambda e:print('E',e))
    pg.goto('http://127.0.0.1:8096/index.html'); pg.wait_for_selector('.card'); pg.click('.nav a[data-v=nb]'); pg.wait_for_selector('.cell')
    for k in (1,2,3):
        pg.locator('.cell').nth(k).locator('.cplay').click(); pg.wait_for_function('!document.querySelector(".cell.running")',timeout=80000)
        print(k, pg.locator('.cell').nth(k).locator('.cout').inner_text()[:1800], pg.locator('.cell').nth(k).locator('.cout img').count())
    for i in range(1):
        pg.wait_for_timeout(2000); print(i, pg.inner_text('#py-stat'), '|', pg.locator('.cell').nth(1).locator('.cout').inner_text()[:100])
    b.close()

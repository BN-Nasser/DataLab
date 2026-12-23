import threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def guess_type(self,p): return 'application/wasm' if p.endswith('.wasm') else super().guess_type(p)
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8089),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
def ok(n,c): print(('PASS ' if c else 'FAIL ')+n)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':412,'height':915}).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://127.0.0.1:8089/index.html'); pg.wait_for_selector('.card')
    pg.click('.nav a[data-v=sql]'); pg.wait_for_selector('[data-sub=pg]'); pg.click('[data-sub=pg]'); pg.wait_for_selector('#pg-run')
    pg.click('#pg-run'); pg.wait_for_selector('#pg-out table',timeout=60000); ok('select version',  'PostgreSQL' in pg.inner_text('#pg-out'))
    pg.screenshot(path='shots/pg.png')
    ex=pg.locator('#pg-exs > div').nth(1); ta=ex.locator('textarea'); ta.fill('SELECT generate_series(1,5) AS n;'); ta.dispatch_event('input'); ex.locator('.chk').click()
    pg.wait_for_selector('#pg-exs > div:nth-child(2) .pass:visible',timeout=30000); ok('exercise 2 passes',True)
    ex=pg.locator('#pg-exs > div').nth(4); ta=ex.locator('textarea'); ta.fill('SELECT city, amount, SUM(amount) OVER (ORDER BY amount) AS running FROM sales ORDER BY amount;'); ta.dispatch_event('input'); ex.locator('.chk').click()
    pg.wait_for_selector('#pg-exs > div:nth-child(5) .pass:visible',timeout=30000); ok('exercise 5 (setup+window) passes',True); print('errs',errs)

import threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8094),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
def ok(n,c): print(('PASS ' if c else 'FAIL ')+n)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':412,'height':915}).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://127.0.0.1:8094/index.html'); pg.wait_for_selector('.card')
    pg.locator('[data-act=area][data-v=sql]').first.click(); pg.wait_for_selector('.mod'); ok('banner','hands-on' in pg.inner_text('.content'))
    pg.locator('.mod .mh').nth(1).click(); pg.wait_for_selector('.prac'); pg.locator('.prac').first.click(); pg.wait_for_selector('.ex')
    ex=pg.locator('.ex').first; ta=ex.locator('textarea')
    ta.fill('SELECT nope FROM customers'); ta.dispatch_event('input'); ex.locator('.chk').click(); pg.wait_for_timeout(1500); print(ex.locator('.msg').inner_text()[:120])
    ta.fill('SELECT product_name AS name, unit_price AS price FROM products LIMIT 5;'); ta.dispatch_event('input'); ex.locator('.chk').click()
    pg.wait_for_selector('.ex .pass:visible',timeout=15000); ok('sql exercise passes',True)
    pg.screenshot(path='shots/lesson_sql.png'); print('errs',errs)

# 2.9.24: MySQL first on Home, SQL Studio start card, army-filter empty state at 360px.
import threading, http.server, socketserver, functools, sys
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8201),functools.partial(Q,directory='/tmp/fp3')); threading.Thread(target=srv.serve_forever,daemon=True).start()
bad=[]
def ok(n,c,x=''):
    print(('PASS ' if c else 'FAIL ')+n,'' if c else x,flush=True)
    if not c: bad.append(n)
SH='/downloads/app/shots/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':360,'height':780},device_scale_factor=2,is_mobile=True,has_touch=True).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(90000)
    pg.goto('http://127.0.0.1:8201/index.html'); pg.wait_for_selector('.agrid .card')
    cards=pg.evaluate("[...document.querySelectorAll('.agrid [data-act=area]')].map(e=>e.dataset.v)")
    ok('mysql first on Home', cards[0]=='mysql', cards)
    ok('pgsql second on Home', cards[1]=='pgsql', cards)
    ok('old sql last on Home', cards[-1]=='sql', cards)
    # SQL tab start card -> opens MySQL area
    pg.locator('[data-act=tab][data-v=sql]').click(); pg.wait_for_selector('.seg')
    pg.wait_for_selector('text=Start with the MySQL course')
    ok('sql tab shows MySQL start card', True)
    pg.locator('[data-act=area][data-v=mysql]').click(); pg.wait_for_selector('.mod')
    ok('start card opens MySQL course', 'MySQL' in pg.locator('.top').inner_text(), pg.locator('.top').inner_text())
    pg.locator('.mod .mh').nth(1).click(); pg.wait_for_selector('.prac')
    ok('mysql steps visible with practice chips', pg.locator('.prac').count()>0, pg.locator('.prac').count())
    # army filter ON -> empty state on mysql
    pg.locator('.card [data-act=army]').first.click(); pg.wait_for_timeout(300)
    ok('army filter hides all mysql steps', pg.locator('.mod').count()==0, pg.locator('.mod').count())
    ok('empty state explains the filter', 'Army filter is on' in pg.locator('.content').inner_text(), '')
    pg.screenshot(path=SH+'army_empty_mysql.png')
    pg.locator('text=Turn off the army filter').click(); pg.wait_for_selector('.mod')
    pg.wait_for_selector('.prac')
    ok('turn-off button restores steps', pg.locator('.prac').count()>0, pg.locator('.prac').count())
    # pgsql same empty state
    pg.locator('[data-act=back]').click(); pg.wait_for_selector('.agrid')
    pg.locator('.agrid [data-act=area][data-v=pgsql]').click(); pg.wait_for_selector('.mod')
    pg.locator('.card [data-act=army]').first.click(); pg.wait_for_timeout(300)
    ok('empty state on pgsql too', 'Army filter is on' in pg.locator('.content').inner_text(), '')
    pg.locator('text=Turn off the army filter').click(); pg.wait_for_selector('.mod')
    # regression: old sql area still shows its army-flagged steps under the filter
    pg.locator('[data-act=back]').click(); pg.wait_for_selector('.agrid')
    pg.locator('[data-act=tab][data-v=home]').click() if False else None
    pg.locator('.agrid [data-act=area][data-v=sql]').click(); pg.wait_for_selector('.card')
    pg.locator('.card [data-act=army]').first.click(); pg.wait_for_timeout(300)
    ok('old sql keeps army steps under filter', pg.locator('.mod').count()>0 and 'Army filter is on' not in pg.locator('.content').inner_text(), pg.locator('.mod').count())
    pg.locator('.card [data-act=army]').first.click(); pg.wait_for_timeout(300)
    ok('no page errors', not errs, errs[:2]); b.close()
print('FAILED' if bad else 'ALL PASS',bad); sys.exit(1 if bad else 0)

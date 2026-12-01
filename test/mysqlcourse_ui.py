# MySQL (SIMULATED) and PostgreSQL (REAL) courses in the UI at 360px: areas on Home, lesson opens with the right badge, wrong rejected, solution accepted.
import threading, http.server, socketserver, functools, sys
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8199),functools.partial(Q,directory='/tmp/fp3')); threading.Thread(target=srv.serve_forever,daemon=True).start()
bad=[]
def ok(n,c,x=''):
    print(('PASS ' if c else 'FAIL ')+n,'' if c else x,flush=True)
    if not c: bad.append(n)
SH='/downloads/app/shots/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':360,'height':780},device_scale_factor=2,is_mobile=True,has_touch=True).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(90000)
    reqs=[]; pg.on('request',lambda r:reqs.append(r.url))
    pg.goto('http://127.0.0.1:8199/index.html'); pg.wait_for_selector('.card')
    areas=pg.evaluate("[...document.querySelectorAll('[data-act=area]')].map(e=>e.dataset.v)")
    ok('mysql listed before sql on Home', 'mysql' in areas and 'pgsql' in areas and areas.index('mysql')<areas.index('sql'), areas)
    for eng,step,wrong,badge in [('mysql','mysql.select.2.1',"SELECT 1","SIMULATED"),('pgsql','pgsql.diff.2.1',"SELECT 1","REAL")]:
        area,mod,n=step.rsplit('.',2)[0].split('.')[0],step.split('.')[1],step.split('.')[2]
        pg.goto('http://127.0.0.1:8199/index.html'); pg.wait_for_selector('.card')
        pg.locator(f'[data-act=area][data-v={area}]').first.click(); pg.wait_for_selector('.mod')
        pg.locator('.mod .mh').nth(1 if eng=='mysql' else 0).click(); pg.wait_for_timeout(300)
        sid=f'{area}.{mod}.{n}'
        pg.locator(f'.prac[data-v="{sid}"]').first.scroll_into_view_if_needed(); pg.locator(f'.prac[data-v="{sid}"]').first.click(); pg.wait_for_selector('.ex')
        ok(eng+' badge '+badge, badge in pg.locator('.top').inner_text(), pg.locator('.top').inner_text())
        ta=pg.locator('.ex textarea').first; ta.fill(wrong); pg.locator('.ex .chk').first.click()
        pg.wait_for_function("/Not yet|Error/.test(document.querySelector('.ex .msg').innerText)"); ok(eng+' wrong rejected', True)
        pg.locator('.ex .sol').first.click(); sol=pg.locator('.ex .msg pre').first.inner_text()
        ta.fill(sol); pg.locator('.ex .chk').first.click(); pg.wait_for_function("/Correct/.test(document.querySelector('.ex .msg').innerText)")
        ok(eng+' solution accepted', True)
        pg.wait_for_timeout(500); pg.screenshot(path=SH+f'{eng}_lesson.png')
    ext=[u for u in reqs if not u.startswith(('http://127.0.0.1','blob:','data:'))]
    ok('no external requests', not ext, ext[:3]); ok('no page errors', not errs, errs[:2]); b.close()
print('FAILED' if bad else 'ALL PASS',bad); sys.exit(1 if bad else 0)

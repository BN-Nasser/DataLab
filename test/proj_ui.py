# Projects tab at 360px: topics, project list, a REAL SQL stage (wrong query rejected, solution accepted), solution + why, back navigation, 7-tab nav fits.
import threading, http.server, socketserver, functools, sys, json, subprocess
from playwright.sync_api import sync_playwright
ROOT=sys.argv[1] if len(sys.argv)>1 else '/tmp/fp3'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8199),functools.partial(Q,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
bad=[]
def ok(n,c,x=''):
    print(('PASS ' if c else 'FAIL ')+n,'' if c else x,flush=True)
    if not c: bad.append(n)
SH='/downloads/app/shots/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':360,'height':780},device_scale_factor=2,is_mobile=True,has_touch=True,locale='ar-EG'); pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.set_default_timeout(60000)
    pg.goto('http://127.0.0.1:8199/index.html'); pg.wait_for_selector('.card')
    navw=pg.evaluate("[...document.querySelectorAll('.nav a')].map(a=>[a.scrollWidth<=a.clientWidth+1, a.getBoundingClientRect().right<=innerWidth+1])")
    ok('7 nav tabs fit', len(navw)==7 and all(a and r for a,r in navw), navw)
    pg.locator('.nav a[data-v=proj]').click(); pg.wait_for_selector('[data-act=ptopic]')
    ok('topics listed', pg.locator('[data-act=ptopic]').count()>=6, pg.locator('[data-act=ptopic]').count())
    ok('no Arabic UI text on Projects', not pg.evaluate("/[\\u0600-\\u06FF]/.test(document.querySelector('.content').innerText)"))
    pg.wait_for_timeout(900); pg.screenshot(path=SH+'proj_topics.png')
    pg.locator('[data-act=ptopic][data-v=sql]').click(); pg.wait_for_selector('[data-act=plesson]')
    ok('sql projects listed', pg.locator('[data-act=plesson]').count()==5)
    pg.screenshot(path=SH+'proj_sql_list.png')
    pg.locator('[data-act=plesson]').first.click(); pg.wait_for_selector('.ex')
    ok('project has 3 stages', pg.locator('.ex').count()==3)
    pg.wait_for_timeout(900); pg.screenshot(path=SH+'proj_sql_open.png')
    ta=pg.locator('.ex textarea').first
    ta.fill('SELECT 1'); pg.locator('.ex .chk').first.click(); pg.wait_for_function("!/Running/.test(document.querySelector('.ex .msg').innerText) && document.querySelector('.ex .msg').innerText.length>3")
    ok('wrong query rejected', 'Not' in pg.locator('.ex .msg').first.inner_text() or 'not' in pg.locator('.ex .msg').first.inner_text().lower(), pg.locator('.ex .msg').first.inner_text())
    sol=pg.evaluate("import('./js/learn.js').then(m=>m.projectList()[0].ex[0].solution)")
    ta.fill(sol); pg.locator('.ex .chk').first.click(); pg.wait_for_function("/Correct/.test(document.querySelector('.ex .msg').innerText)")
    ok('solution accepted', True)
    ok('progress shows 1/3', '1/3' in pg.locator('#ls-prog').inner_text(), pg.locator('#ls-prog').inner_text())
    pg.locator('.ex .sol').first.click()
    ok('solution + why shown', pg.locator('.ex .why').count()==1 and 'Solution' in pg.locator('.ex .msg').first.inner_text())
    pg.locator('.ex').first.scroll_into_view_if_needed(); pg.screenshot(path=SH+'proj_sql_solution.png')
    pg.locator('[data-act=lessonback]').click(); pg.wait_for_selector('[data-act=plesson]')
    ok('back returns to project list', pg.locator('.top h1').inner_text().startswith('SQL'))
    pg.locator('[data-act=ptopicback]').click(); pg.wait_for_selector('[data-act=ptopic]')
    ok('back returns to topics', True)
    # sim project
    pg.locator('[data-act=ptopic][data-v=linux]').click(); pg.locator('[data-act=plesson]').first.click(); pg.wait_for_selector('.ex')
    ok('linux project has SIMULATED badge', 'SIMULATED' in pg.locator('.top').inner_text(), pg.locator('.top').inner_text())
    pg.screenshot(path=SH+'proj_linux_open.png')
    ok('no page errors', not errs, errs[:2])
    b.close()
print('FAILED' if bad else 'ALL PASS', bad); sys.exit(1 if bad else 0)

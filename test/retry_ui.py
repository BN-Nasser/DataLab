# New courses on Home at 360px with REAL Pyodide: area opens, chapter expands, lesson opens, wrong code rejected, solution accepted, why shown.
import threading, http.server, socketserver, functools, sys
from playwright.sync_api import sync_playwright
ROOT=sys.argv[1] if len(sys.argv)>1 else '/tmp/fp3'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8195),functools.partial(Q,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
bad=[]
def ok(n,c,x=''):
    print(('PASS ' if c else 'FAIL ')+n,'' if c else x,flush=True)
    if not c: bad.append(n)
SH='/downloads/app/shots/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':360,'height':780},device_scale_factor=2,is_mobile=True,has_touch=True,locale='ar-EG'); pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.set_default_timeout(90000)
    reqs=[]; pg.on('request',lambda r:reqs.append(r.url))
    pg.goto('http://127.0.0.1:8195/index.html'); pg.wait_for_selector('.card')
    for a in ['langchain','langgraph','langsmith']:
        ok(a+' area on Home', pg.locator(f'[data-act=area][data-v={a}]').count()>=1)
    pg.locator('[data-act=area][data-v=langgraph]').first.click(); pg.wait_for_selector('.mod')
    pg.locator('.mod .mh').first.click(); pg.wait_for_timeout(500)
    pg.screenshot(path=SH+'lang_area.png')
    pg.locator('.prac[data-v="langgraph.basics.1"]').first.scroll_into_view_if_needed(); pg.locator('.prac[data-v="langgraph.basics.1"]').first.click(); pg.wait_for_selector('.ex')
    ok('lesson shows REAL badge', 'REAL' in pg.locator('.top').inner_text())
    ta=pg.locator('.ex textarea').first
    sol=pg.evaluate("import('./js/lessons_lang_b.js').then(m=>m.LESSONS_LANGGRAPH[0].ex[0].sol)")
    ta.fill('x = 1'); pg.locator('.ex .chk').first.click(); pg.wait_for_function("/Attempt 1/.test(document.querySelector('.ex .msg').innerText)")
    ok('wrong answer counts attempt and offers retry', 'as many times as you like' in pg.locator('.ex .msg').first.inner_text())
    ok('progress shows wrong attempt', '1 wrong attempt' in pg.locator('#ls-prog').inner_text(), pg.locator('#ls-prog').inner_text())
    ta.fill('y = 2'); pg.locator('.ex .chk').first.click(); pg.wait_for_function("/Attempt 2/.test(document.querySelector('.ex .msg').innerText)")
    ok('unlimited retries (2nd wrong)', True)
    pg.locator('.ex .sol').first.click(); ok('solution viewable after failures', pg.locator('.ex .why').count()==1)
    ta.fill(sol); pg.locator('.ex .chk').first.click(); pg.wait_for_function("/Correct/.test(document.querySelector('.ex .msg').innerText)")
    t=pg.locator('#ls-prog').inner_text(); ok('copied solution counts as with solution, not correct', '0/' in t and '1 with solution' in t, t)
    pg.wait_for_timeout(300); pg.screenshot(path=SH+'lang_lesson.png')
    pg.locator('[data-act=lessonback]').first.click(); pg.wait_for_timeout(600)
    ok('chapter shows exercise progress', 'Exercises:' in pg.locator('.mod').first.inner_text(), pg.locator('.mod').first.inner_text()[:200])
    ok('course shows exercise progress', 'Exercises:' in pg.locator('body').inner_text())
    ext=[u for u in reqs if not u.startswith(('http://127.0.0.1','blob:','data:'))]
    ok('no external requests', not ext, ext[:3]); ok('no page errors', not errs, errs[:2])
    b.close()
print('FAILED' if bad else 'ALL PASS',bad); sys.exit(1 if bad else 0)

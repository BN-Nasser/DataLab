# MiniMind + LearnHarness courses on Home at 360px with REAL Pyodide: areas open, chapters expand, lessons open, wrong code rejected, solutions accepted, why shown.
import threading, http.server, socketserver, functools, sys
from playwright.sync_api import sync_playwright
ROOT=sys.argv[1] if len(sys.argv)>1 else '/tmp/fp3'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8196),functools.partial(Q,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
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
    pg.goto('http://127.0.0.1:8196/index.html'); pg.wait_for_selector('.card')
    for a in ['minimind','learnharness']:
        ok(a+' area on Home', pg.locator(f'[data-act=area][data-v={a}]').count()>=1)
    # MiniMind: open area, first chapter, first lesson
    pg.locator('[data-act=area][data-v=minimind]').first.click(); pg.wait_for_selector('.mod')
    mods=pg.locator('.mod .mh').count(); ok('minimind 10 chapters', mods==10, str(mods))
    pg.locator('.mod .mh').first.click(); pg.wait_for_timeout(500)
    pg.screenshot(path=SH+'mm_area.png')
    pg.locator('.prac[data-v="minimind.over.1"]').first.scroll_into_view_if_needed(); pg.locator('.prac[data-v="minimind.over.1"]').first.click(); pg.wait_for_selector('.ex')
    ok('minimind lesson shows REAL badge', 'REAL' in pg.locator('.top').inner_text())
    ta=pg.locator('.ex textarea').first
    ta.fill('x = 1'); pg.locator('.ex .chk').first.click(); pg.wait_for_function("!/Running/.test(document.querySelector('.ex .msg').innerText) && document.querySelector('.ex .msg').innerText.length>3")
    ok('minimind wrong code rejected', 'Correct' not in pg.locator('.ex .msg').first.inner_text(), pg.locator('.ex .msg').first.inner_text())
    sol=pg.evaluate("import('./js/lessons_mm.js').then(m=>m.LESSONS_MINIMIND[0].ex[0].sol)")
    ta.fill(sol); pg.locator('.ex .chk').first.click(); pg.wait_for_function("/Correct/.test(document.querySelector('.ex .msg').innerText)")
    ok('minimind solution accepted', True)
    pg.locator('.ex .sol').first.click(); ok('minimind why shown', pg.locator('.ex .why').count()==1)
    pg.wait_for_timeout(400); pg.screenshot(path=SH+'mm_lesson.png')
    # LearnHarness: back Home, open area, chapter 2, lesson method.3 (practice_mix)
    pg.goto('http://127.0.0.1:8196/index.html'); pg.wait_for_selector('[data-act=area][data-v=learnharness]')
    pg.locator('[data-act=area][data-v=learnharness]').first.click(); pg.wait_for_selector('.mod')
    mods=pg.locator('.mod .mh').count(); ok('learnharness 4 chapters', mods==4, str(mods))
    pg.locator('.mod .mh').nth(1).click(); pg.wait_for_timeout(500)
    pg.screenshot(path=SH+'lh_area.png')
    pg.locator('.prac[data-v="learnharness.method.3"]').first.scroll_into_view_if_needed(); pg.locator('.prac[data-v="learnharness.method.3"]').first.click(); pg.wait_for_selector('.ex')
    ta=pg.locator('.ex textarea').first
    sol=pg.evaluate("import('./js/lessons_mm.js').then(m=>m.LESSONS_LEARNH[5].ex[0].sol)")
    ok('learnharness lesson is method.3', pg.evaluate("import('./js/lessons_mm.js').then(m=>m.LESSONS_LEARNH[5].step)")=='learnharness.method.3')
    ta.fill(sol); pg.locator('.ex .chk').first.click(); pg.wait_for_function("/Correct/.test(document.querySelector('.ex .msg').innerText)")
    ok('learnharness solution accepted', True)
    pg.wait_for_timeout(400); pg.screenshot(path=SH+'lh_lesson.png')
    ext=[u for u in reqs if not u.startswith(('http://127.0.0.1','blob:','data:'))]
    ok('no external requests', not ext, ext[:3]); ok('no page errors', not errs, errs[:2])
    b.close()
print('FAILED' if bad else 'ALL PASS',bad); sys.exit(1 if bad else 0)

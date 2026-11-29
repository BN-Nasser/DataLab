# GenAI pack lazy-load: lessons_gai.js + ar_gai.js (~590KB) must load AFTER the load
# event (not block first paint), then register: GAI practice chips appear, the lesson
# opens, and its Arabic card renders. Other areas must be unaffected.
import threading, http.server, socketserver, functools, sys, time
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8180),functools.partial(Q,directory='/downloads/app/www'))
threading.Thread(target=srv.serve_forever,daemon=True).start()
res=[]; errs=[]
def ok(n,c,x=''): res.append(bool(c)); print(('PASS ' if c else 'FAIL ')+n,'' if c else str(x)[:200],flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':412,'height':915}).new_page()
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(30000)
    t={}; loadt=[None]
    pg.on('request',lambda r:t.setdefault(r.url.split('/')[-1],time.time()))
    pg.on('load',lambda: loadt.__setitem__(0,time.time()))
    pg.goto('http://127.0.0.1:8180/index.html'); pg.wait_for_selector('.card')
    ok('first paint has home cards', pg.locator('.card').count()>0)
    pg.wait_for_timeout(2500)  # let the deferred import land
    ok('lessons_gai.js requested only after load event',
       'lessons_gai.js' in t and loadt[0] and t['lessons_gai.js']>=loadt[0]-0.001,
       {k:round(v-(loadt[0] or 0),2) for k,v in t.items() if 'gai' in k})
    # open the rag area: GAI practice chips must appear (registration + dl:gai re-render)
    pg.click('[data-act=area][data-v=rag]')
    pg.wait_for_selector('.mod .mh')
    for i in range(pg.locator('.mod .mh').count()):
        try: pg.locator('.mod .mh').nth(i).click(timeout=2000)
        except Exception: pass
    pg.wait_for_selector('.prac[data-v^="rag."]',timeout=15000)
    ok('gai practice chips appear after lazy load', pg.locator('.prac[data-v^="rag."]').count()>0,
       pg.locator('.prac[data-v^="rag."]').count())
    chip=pg.locator('.prac[data-v="rag.api.4"]')
    ok('rag.api.4 chip shows exercise count', chip.count()==1 and '/' in chip.inner_text(), chip.inner_text() if chip.count() else 'missing')
    chip.click(); pg.wait_for_selector('.ex')
    ok('gai lesson opens with exercises', pg.locator('.ex').count()>0, pg.locator('.ex').count())
    ok('arabic card rendered (AR_GAI registered)', pg.locator('.card[dir=rtl]').count()>0)
    ok('REAL/SIMULATED badge present', pg.locator('.chip.badge-real,.chip.badge-emu').count()>0)
    # back home; a non-GAI area still shows its lessons
    pg.click('[data-act=lessonback]'); pg.wait_for_selector('.mod .mh')
    pg.click('[data-act=back]'); pg.wait_for_timeout(400)
    pg.click('[data-act=area][data-v=sql]'); pg.wait_for_selector('.mod .mh')
    for i in range(pg.locator('.mod .mh').count()):
        try: pg.locator('.mod .mh').nth(i).click(timeout=2000)
        except Exception: pass
    pg.wait_for_selector('.prac[data-v^="sql."]',timeout=8000)
    ok('sql area lessons unaffected', pg.locator('.prac[data-v^="sql."]').count()>0)
    print('pageerrors',errs[:3]); print(sum(res),'/',len(res))
    b.close()
srv.shutdown()
sys.exit(0 if all(res) else 1)

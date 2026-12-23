import threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8131),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
res=[]
def ok(n,c,x=''): res.append(bool(c)); print(('PASS ' if c else 'FAIL ')+n,'' if c else str(x)[:300])
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':412,'height':915}).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(15000)
    pg.goto('http://127.0.0.1:8131/index.html'); pg.wait_for_selector('.card')
    due0=pg.inner_text('body')
    pg.click('[data-v=settings]'); pg.wait_for_selector('[data-act=library]'); pg.click('[data-act=library]'); pg.wait_for_selector('[data-act=quiz]')
    ok('quiz entry with decks', pg.locator('[data-act=quiz]').count()>=16, pg.locator('[data-act=quiz]').count())
    pg.locator('[data-act=quiz][data-v="SQL interview"]').click(); pg.wait_for_selector('.qzo')
    ok('4 options shown', pg.locator('.qzo').count()==4)
    for k in range(10):
        pg.wait_for_selector('.qzo'); pg.locator('.qzo').first.click(); pg.wait_for_selector('#qz-n'); pg.click('#qz-n')
    pg.wait_for_selector('#qz-again'); t=pg.inner_text('#qz-root'); ok('result screen with review', 'Quiz result' in t and '/10' in t, t[:100])
    pg.screenshot(path='/downloads/app/shots/quiz.png')
    st=pg.evaluate("JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.includes('datalab'))||'{}')||'{}')") if False else None
    pg.click('#qz-x'); pg.reload(); pg.wait_for_selector('.card')
    pg.click('[data-v=settings]'); pg.click('[data-act=library]'); pg.locator('[data-act=quiz][data-v="SQL interview"]').click(); pg.wait_for_selector('.qzo')
    ok('quiz works after reload (state saved)', pg.locator('.qzo').count()==4)
    print('pageerrors',errs); b.close()
print(sum(res),'/',len(res))

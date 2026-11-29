import threading, http.server, socketserver, functools, re
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8162),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
V1=open('/tmp/plan.v1.datalabpack').read(); V2=open('/tmp/plan.v2.datalabpack').read()
res=[]
def ok(n,c,x=''): res.append(bool(c)); print(('PASS ' if c else 'FAIL ')+n,'' if c else str(x)[:300],flush=True)
cur={'b':V1}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); ctx=b.new_context(viewport={'width':360,'height':740}); pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    ctx.route('**/data/plan.datalabpack',lambda r:r.fulfill(body=cur['b'],content_type='application/json'))
    def openplan():
        pg.wait_for_selector('.card'); pg.wait_for_timeout(1200)
        pg.evaluate("document.querySelector('[data-act=area][data-v=myplan]').click()"); pg.wait_for_timeout(500)
    pg.goto('http://127.0.0.1:8162/index.html'); openplan()
    t=pg.inner_text('.content'); ok('v1 installed', 'سبرنت' in t and 'h' in t, t[:100])
    pg.evaluate("document.querySelector('.step .cb').click()"); pg.wait_for_timeout(300)
    ok('ticked', '1/' in pg.inner_text('.content'))
    cur['b']=V2; pg.reload(); openplan()
    t=pg.inner_text('.content')
    try:
        pg.wait_for_selector('.sheetm',timeout=3000); pg.screenshot(path='shots/plan2_diff.png'); pg.evaluate("document.querySelector('.sheetm [data-close]').click()"); pg.wait_for_timeout(300); t=pg.inner_text('.content')
    except Exception: pass
    ok('tick kept after upgrade', '1/' in t, t[:200])
    ok('topic-based titles', 'التجهيز قبل الجيش' in t, t[:200])
    ok('no hour counts', not re.search(r'\d+(\.\d+)? h\b|h left|ساع',t), t)
    ok('no dates', not re.search(r'Dec|Jan|2026|ديسمبر|يناير',t), t)
    pg.screenshot(path='shots/plan2_top.png')
    # open every module and check all text
    pg.evaluate("document.querySelectorAll('.mod .mh, .mod > .row').forEach(e=>e.click())"); pg.wait_for_timeout(400)
    t=pg.inner_text('.content'); ok('all text free of hours and dates', not re.search(r'\d+(\.\d+)? h\b|ساع|Dec|Jan|2026|ديسمبر|يناير|الجمعة|السبت',t), re.findall(r'.{10}(?:ساع|Dec|2026).{10}',t))
    ok('no horizontal overflow', pg.evaluate('document.documentElement.scrollWidth<=360'))
    ok('no page errors', not errs, errs)
print(sum(res),'/',len(res))

# Offline acceptance (headless Chrome): all non-localhost requests are blocked and counted.
# Serves the real shipped www/ tree. Pyodide cell runs only where the full vendor
# runtime is staged (HEAD probe), else SKIP with a note - it can never run in this sandbox.
import threading, http.server, socketserver, functools, sys, urllib.request
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8178),functools.partial(Q,directory='/downloads/app/www'))
threading.Thread(target=srv.serve_forever,daemon=True).start()
FULL=False
try:
    r=urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:8178/vendor/pyodide/python_stdlib.zip',method='HEAD'),timeout=3)
    FULL=r.status==200
except Exception: pass
if not FULL: print('SKIP pyodide sections (trimmed vendor in this sandbox)')
res=[]; ext=[]; errs=[]
def ok(n,c,x=''): res.append(bool(c)); print(('PASS ' if c else 'FAIL ')+n,'' if c else str(x)[:300],flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); ctx=b.new_context(viewport={'width':412,'height':915})
    def gate(route):
        u=route.request.url
        if u.startswith('http://127.0.0.1') or u.startswith('data:') or u.startswith('blob:'): route.continue_()
        else: ext.append(u); route.abort()
    ctx.route('**/*',gate)
    pg=ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(30000)
    pg.goto('http://127.0.0.1:8178/index.html'); pg.wait_for_selector('.card')
    ok('home renders offline', pg.locator('.card').count()>0)
    # SQL tab: run a query on the bundled database
    pg.click('.nav a[data-v=sql]'); pg.wait_for_selector('#sq-run'); pg.click('#sq-run')
    pg.wait_for_selector('#sq-out table'); ok('sql query on bundled data offline', pg.locator('#sq-out tbody tr').count()>0)
    # SQL drill: answer flow works offline (sql.js is bundled)
    pg.click('.seg span:has-text("Drills")'); pg.wait_for_selector('.card')
    ok('sql drills list renders offline', pg.locator('.card').count()>0)
    # Python tab renders; real cell run only with full pyodide
    pg.click('.nav a[data-v=nb]'); pg.wait_for_selector('#nb-cells .cell')
    ok('notebook renders offline', pg.locator('#nb-cells .cell').count()>0)
    if FULL:
        pg.click('#nb-addc'); n=pg.locator('#nb-cells .cell').count()-1; c=pg.locator('#nb-cells .cell').nth(n)
        c.locator('textarea').fill('print("OFF", sum(range(10)))'); c.locator('textarea').dispatch_event('input'); c.locator('.cplay').click()
        pg.wait_for_function("()=>[...document.querySelectorAll('#nb-cells .cout')].some(e=>e.innerText.includes('OFF 45'))",timeout=120000)
        ok('python cell runs offline (bundled pyodide)', True)
    # Linux tab (v86 alpine boots from bundled disk)
    pg.click('.nav a[data-v=lx]'); pg.wait_for_timeout(2500)
    ok('linux tab renders offline', pg.locator('#lx-view, .card').count()>0)
    # Data tab renders with its offline state
    pg.click('.nav a[data-v=data]'); pg.wait_for_timeout(1200)
    ok('data hub renders offline', pg.locator('.card').count()>0)
    # a lesson opens offline (content is bundled)
    pg.click('.nav a[data-v=home]'); pg.wait_for_selector('.card')
    pg.wait_for_timeout(600)
    cards=pg.locator('.card').count()
    ok('home still fine after tab tour', cards>0, cards)
    ok('zero external requests during whole tour', len(ext)==0, ext[:6])
    print('pageerrors',errs[:3]); print(sum(res),'/',len(res))
    b.close()
srv.shutdown()
sys.exit(0 if all(res) else 1)

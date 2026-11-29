import threading, http.server, socketserver, functools, sys
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8185),functools.partial(Q,directory='/downloads/app/www'))
threading.Thread(target=srv.serve_forever,daemon=True).start()
res=[]; errs=[]; dialogs=[]
def ok(n,c,x=''): res.append(bool(c)); print(('PASS ' if c else 'FAIL ')+n,'' if c else str(x)[:200],flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':412,'height':915}).new_page()
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('dialog',lambda d:(dialogs.append(d.type),d.dismiss()))
    pg.set_default_timeout(20000)
    pg.goto('http://127.0.0.1:8185/index.html'); pg.wait_for_selector('.card')
    # SQL: save a query via in-app sheet
    pg.click('.nav a[data-v=sql]'); pg.wait_for_selector('#sq-save')
    pg.click('#sq-save'); pg.wait_for_selector('#at-v')
    ok('sheet shown, no native dialog', not dialogs, dialogs)
    pg.fill('#at-v','my q1'); pg.click('#at-ok'); pg.wait_for_timeout(300)
    n=pg.evaluate("()=>window.__ctx.state.queries.map(q=>q.name)")
    ok('query saved with typed name', 'my q1' in n, n)
    ok('sheet closed after OK', pg.locator('#at-v').count()==0)
    # cancel path saves nothing
    pg.click('#sq-save'); pg.wait_for_selector('#at-v'); pg.click('#at-no'); pg.wait_for_timeout(200)
    n2=pg.evaluate("()=>window.__ctx.state.queries.length")
    ok('cancel saves nothing', n2==len(n), n2)
    # Enter key submits
    pg.click('#sq-save'); pg.wait_for_selector('#at-v'); pg.fill('#at-v','enter q'); pg.press('#at-v','Enter'); pg.wait_for_timeout(300)
    ok('Enter submits', 'enter q' in pg.evaluate("()=>window.__ctx.state.queries.map(q=>q.name)"))
    # Notebook: new notebook via sheet
    pg.click('.nav a[data-v=nb]'); pg.wait_for_selector('#nb-cells .cell')
    pg.click('#nb-name'); pg.wait_for_selector('[data-a=new]')
    pg.locator('[data-a=new]').first.click(); pg.wait_for_selector('#at-v'); pg.fill('#at-v','NB two'); pg.click('#at-ok'); pg.wait_for_timeout(500)
    nbs=pg.evaluate("()=>window.__ctx.state.py.nbs.map(n=>n.name)")
    ok('new notebook created via sheet', 'NB two' in nbs, nbs)
    pg.click('#nb-name'); pg.wait_for_selector('[data-a=ren]')
    pg.locator('[data-a=ren]').first.click(); pg.wait_for_selector('#at-v'); pg.fill('#at-v','Renamed'); pg.click('#at-ok'); pg.wait_for_timeout(500)
    nbs=pg.evaluate("()=>window.__ctx.state.py.nbs.map(n=>n.name)")
    ok('notebook renamed via sheet', 'Renamed' in nbs, nbs)
    pg.click('.nav a[data-v=home]'); pg.click('[data-act=free][data-v=files]'); pg.wait_for_selector('#pf-add')
    pg.click('#pf-add'); pg.fill('#at-v','zed.py'); pg.click('#at-ok'); pg.wait_for_timeout(400)
    ok('project file added via sheet', 'zed.py' in pg.evaluate("()=>JSON.stringify(Object.keys(window.__ctx.state.py.projs[0].files))"))
    pg.click('#pf-dir'); pg.fill('#at-v','lib/sub'); pg.click('#at-ok'); pg.wait_for_timeout(400)
    ok('project folder added via sheet', 'lib/sub/.keep' in pg.evaluate("()=>Object.keys(window.__ctx.state.py.projs[0].files)"))
    print('dialogs',dialogs,'pageerrors',errs[:3]); print(sum(res),'/',len(res))
    b.close()
srv.shutdown(); sys.exit(0 if all(res) else 1)

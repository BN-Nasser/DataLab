import threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8119),functools.partial(Q,directory='/tmp/fullpy/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
res=[]
def ok(n,c,x=''): res.append(bool(c)); print(('PASS ' if c else 'FAIL ')+n,'' if c else x)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':360,'height':740},locale='ar-EG'); pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://127.0.0.1:8119/index.html'); pg.wait_for_selector('.card'); pg.click('.nav a[data-v=jup]'); pg.wait_for_selector('#j-nn')
    pg.click('#j-nn'); pg.fill('#at-v','Run test'); pg.click('#at-ok'); pg.wait_for_selector('#nb-cells .cell')
    ta=pg.locator('#nb-cells .cell textarea').first; ta.click(); pg.keyboard.type("import pandas as pd\nprint(6*7)\npd.DataFrame({'a':[1,2]})")
    pg.click('#nb-cells .cell .cplay'); pg.wait_for_function("()=>/42/.test(document.querySelector('#nb-cells .cout').innerText)",timeout=100000)
    ok('real python runs in Jupyter tab (ar-EG)','42' in pg.inner_text('#nb-cells .cout'),pg.inner_text('#nb-cells .cout'))
    pg.click('#j-back'); pg.wait_for_selector('[data-nb]'); pg.click('[data-nb]:has-text("Run test")'); pg.wait_for_selector('#nb-cells .cell')
    ok('code kept after reopening','print(6*7)' in pg.inner_text('#nb-cells'))
    ok('output kept after reopening','42' in pg.inner_text('#nb-cells .cout'))
    ok('status ready',pg.locator('#py-stat.ready, #py-stat.idle, #py-stat').count()==1)
    pg.screenshot(path='/downloads/app/shots/jup_run.png'); print(errs); b.close()
print(sum(res),'/',len(res))

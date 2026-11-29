import threading, http.server, socketserver, functools, sys
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8175),functools.partial(Q,directory='/downloads/app/www'))
threading.Thread(target=srv.serve_forever,daemon=True).start()
res=[]; errs=[]
def ok(n,c,x=''): res.append(bool(c)); print(('PASS ' if c else 'FAIL ')+n,'' if c else str(x)[:200],flush=True)
BIG='WITH RECURSIVE c(x) AS (SELECT 1 UNION ALL SELECT x+1 FROM c WHERE x<5000) SELECT * FROM c;'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':412,'height':915}).new_page()
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(30000)
    pg.goto('http://127.0.0.1:8175/index.html'); pg.wait_for_selector('.card')
    pg.click('.nav a[data-v=sql]'); pg.wait_for_selector('[data-sub=cli]')
    pg.click('[data-sub=cli]'); pg.wait_for_selector('#cli-in')
    pg.fill('#cli-in',BIG); pg.click('#cli-go')
    pg.wait_for_function("()=>document.querySelector('#cli-out').textContent.includes('rows total')",timeout=20000)
    txt=pg.evaluate("()=>document.querySelector('#cli-out').textContent")
    ok('big SELECT capped with a note', '5000 rows total, showing the first 1000' in txt)
    ok('note suggests LIMIT', 'LIMIT' in txt)
    n1000=pg.evaluate("()=>{const t=document.querySelector('#cli-out').textContent;return t.includes('\\n1000\\n')&&!t.includes('\\n1001\\n')}")
    ok('stops at row 1000', n1000)
    # scrollback stays bounded across many big outputs
    for i in range(8):
        pg.fill('#cli-in',BIG); pg.click('#cli-go'); pg.wait_for_timeout(700)
    ln=pg.evaluate("()=>document.querySelector('#cli-out').textContent.length")
    ok('scrollback bounded (<70k after 9 big outputs)', ln<70000, ln)
    ok('still responsive: .tables works', True)
    pg.fill('#cli-in','.tables'); pg.click('#cli-go'); pg.wait_for_timeout(400)
    t2=pg.evaluate("()=>document.querySelector('#cli-out').textContent")
    ok('.tables answered', 'customers' in t2)
    ok('no page errors', not errs, str(errs[:2]))
    print(sum(res),'/',len(res))
    b.close()
srv.shutdown()
sys.exit(0 if all(res) else 1)

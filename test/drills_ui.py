import threading, http.server, socketserver, functools, sys, json
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8133),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
import re
src=open('/downloads/app/www/js/drills.js').read(); D=json.loads(src[src.index('['):src.rindex(']')+1])
import urllib.request
FULL=False
try:
    r=urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:8133/vendor/pyodide/python_stdlib.zip',method='HEAD'),timeout=3)
    FULL=r.status==200
except Exception: pass
if not FULL:
    print('SKIP drills_ui: drills run in real Pyodide; trimmed vendor in this sandbox (auto-runs where full Pyodide is staged)')
    srv.shutdown(); sys.exit(0)
lo,hi=(int(sys.argv[1]),int(sys.argv[2])) if len(sys.argv)>2 else (0,len(D)); bad=[]; errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':412,'height':915}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(90000)
    pg.goto('http://127.0.0.1:8133/index.html'); pg.wait_for_selector('.card')
    pg.click('.nav a[data-v=nb]'); pg.wait_for_selector('#py-seg'); pg.click('#py-seg [data-v=dr]'); pg.wait_for_selector('[data-dr]')
    for x in D[lo:hi]:
        pg.click(f'[data-dr="{x["id"]}"]'); pg.wait_for_selector('#dr-ex .ex')
        ta=pg.locator('#dr-ex .ex textarea'); 
        # starter must fail the check
        pg.click('#dr-ex .chk'); pg.wait_for_function("()=>/Not yet|Error|error|went wrong|stopped/i.test(document.querySelector('#dr-ex .msg').innerText)||document.querySelector('#dr-ex .errbox')",timeout=90000)
        if pg.locator('#dr-ex .pass:visible').count(): bad.append((x['title'],'starter passes'))
        ta.fill(x['sol']); ta.dispatch_event('input'); pg.click('#dr-ex .chk')
        try: pg.wait_for_selector('#dr-ex .pass:visible',timeout=60000)
        except Exception: bad.append((x['title'],pg.inner_text('#dr-ex .msg')[:150]))
        pg.click('#dr-close')
    print('checked',len(D[lo:hi]),'bad',bad,'pageerrors',errs[:3]); 
    if lo==0: print(pg.inner_text('.card')[:80])
    pg.screenshot(path='/downloads/app/shots/drills.png'); b.close()

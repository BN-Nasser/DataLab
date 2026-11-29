import threading, http.server, socketserver, functools, sys, json
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8134),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
import re
src=open('/downloads/app/www/js/sqldrills.js').read(); D=json.loads(src[src.index('= [')+2:src.rindex(']')+1])
lo,hi=int(sys.argv[1]),int(sys.argv[2]); bad=[]; errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':412,'height':915}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(90000)
    pg.goto('http://127.0.0.1:8134/index.html'); pg.wait_for_selector('.card')
    pg.click('.nav a[data-v=sql]'); pg.wait_for_selector('[data-sub=dr]'); pg.click('[data-sub=dr]'); pg.wait_for_selector('[data-dr]')
    for x in D[lo:hi]:
        pg.click(f'[data-dr="{x["id"]}"]'); pg.wait_for_selector('#dr-ex .ex')
        ta=pg.locator('#dr-ex .ex textarea'); 
        # starter must fail the check
        ta.fill('SELECT 1'); ta.dispatch_event('input'); pg.click('#dr-ex .chk'); pg.wait_for_function("()=>/Not yet/i.test(document.querySelector('#dr-ex .msg').innerText)"); 
        if pg.locator('#dr-ex .pass:visible').count(): bad.append((x['title'],'wrong passes'))
        ta.fill(x['solution']); ta.dispatch_event('input'); pg.click('#dr-ex .chk')
        try: pg.wait_for_selector('#dr-ex .pass:visible',timeout=60000)
        except Exception: bad.append((x['title'],pg.inner_text('#dr-ex .msg')[:150]))
        pg.click('#dr-close')
    print('checked',len(D[lo:hi]),'bad',bad,'pageerrors',errs[:3]); 
    if lo==0: print(pg.inner_text('.card')[:80])
    pg.screenshot(path='/downloads/app/shots/drills.png'); b.close()

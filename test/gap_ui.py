import os, sys
if not os.path.exists('/tmp/gap_sols.json'):
    print('SKIP gap_ui: fixture /tmp/gap_sols.json (solutions for the gap lessons) is not staged; they run in Pyodide-bound lessons anyway'); sys.exit(0)
import threading, http.server, socketserver, functools, json, sys
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8102),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
S=json.load(open('/tmp/gap_sols.json')); lo,hi=int(sys.argv[1]),int(sys.argv[2]); steps=sorted(S)[lo:hi]
bad=0
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':412,'height':915}).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    for step in steps:
        area=step.split('.')[0]
        pg.goto('http://127.0.0.1:8102/index.html'); pg.wait_for_selector('.card')
        pg.locator(f'[data-act=area][data-v={area}]').first.click(); pg.wait_for_selector('.mod')
        for i in range(pg.locator('.mod .mh').count()):
            try: pg.locator('.mod .mh').nth(i).click(timeout=1000)
            except Exception: pass
        loc=pg.locator(f'.prac[data-v="{step}"]')
        if not loc.count(): print('NOPRAC',step); bad+=1; continue
        loc.first.click(); pg.wait_for_selector('.ex')
        for i,sol in enumerate(S[step]):
            ex=pg.locator('.ex').nth(i); ta=ex.locator('textarea'); ta.fill(sol); ta.dispatch_event('input'); ex.locator('.chk').click()
            try: ex.locator('.pass').wait_for(state='visible',timeout=15000)
            except Exception: bad+=1; print('FAIL',step,i+1,ex.locator('.msg').inner_text()[:150].replace('\n',' '))
    print('checked',len(steps),'steps bad',bad,'errs',errs[:2])

import threading, http.server, socketserver, functools, sys, time
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8137),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
import os
if not any(os.path.getsize(os.path.join(r,x))>30e6 for r,_,fs in os.walk('/downloads/app/www/vendor') for x in fs):
    print('SKIP alpine_ui: needs the ~51 MB Alpine disk image, not staged in this sandbox (alpine_ui2 covers the console UI with a fake)'); srv.shutdown(); sys.exit(0)
errs=[]; res=[]
def ok(n,c,x=''): res.append(bool(c)); print('PASS' if c else 'FAIL',n,x,flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); pg=b.new_context(viewport={'width':412,'height':915}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(30000)
    pg.goto('http://127.0.0.1:8137/index.html'); pg.wait_for_selector('.card')
    pg.click('.nav a[data-v=lx]'); pg.wait_for_selector('#lx-seg'); pg.click('#lx-seg [data-v=al]'); pg.wait_for_selector('#al-boot')
    ok('start button shown (image present)', True)
    t0=time.time(); pg.click('#al-boot')
    pg.wait_for_function("()=>/Ready in/.test(document.querySelector('#al-msg').innerText)",timeout=600000)
    ok('boots to a shell', True, '%ds'%(time.time()-t0))
    pg.fill('#al-in','cat /etc/os-release | head -2; uname -sr; echo $((6*7))'); pg.click('#al-go')
    pg.wait_for_function("()=>/\\n42/.test(document.querySelector('#al-out').innerText)",timeout=60000)
    o=pg.inner_text('#al-out'); ok('real Alpine answers', 'Alpine Linux' in o and 'Linux 6.' in o)
    print(o[-300:])
    pg.screenshot(path='/downloads/app/shots/alpine.png')
    pg.click('#al-save'); pg.wait_for_function("()=>/Saved \\(/.test(document.querySelector('#al-msg').innerText)",timeout=120000); ok('state saved', True, pg.inner_text('#al-msg'))
    pg.click('#al-stop'); pg.wait_for_selector('#al-fast'); t1=time.time(); pg.click('#al-fast')
    pg.wait_for_function("()=>/Ready in/.test(document.querySelector('#al-msg').innerText)",timeout=300000); ok('resume works', True, '%ds'%(time.time()-t1))
    pg.fill('#al-in','echo resumed-$((5+5))'); pg.click('#al-go'); pg.wait_for_function("()=>/resumed-10/.test(document.querySelector('#al-out').innerText)",timeout=60000); ok('shell works after resume', True)
    print('pageerrors',errs[:3]); print(sum(res),'/',len(res))

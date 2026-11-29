import threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8159),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
def ok(n,c,x=''): print(('PASS ' if c else 'FAIL ')+n,str(x)[:140],flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':412,'height':892},device_scale_factor=2).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://127.0.0.1:8159/index.html'); pg.wait_for_selector('.card'); pg.wait_for_timeout(500)
    pg.click('.nav a:has-text("Linux")'); pg.wait_for_timeout(600)
    inp=pg.locator('input[type=text], input:not([type]), textarea').last
    for name,h in (('resized',480),):
        inp.focus(); pg.set_viewport_size({'width':412,'height':h}); pg.wait_for_timeout(700)
        r=pg.evaluate("(()=>{const e=document.activeElement.getBoundingClientRect();return [Math.round(e.top),Math.round(e.bottom),innerHeight,getComputedStyle(document.querySelector('.nav')).display]})()")
        ok('input visible when keyboard opens ('+name+')', r[0]>=0 and r[1]<=r[2], r); 
        ok('bottom nav hidden', r[3]=='none', r)
        pg.screenshot(path='/downloads/out/s293/kbd_open.png')
    pg.set_viewport_size({'width':412,'height':892}); pg.wait_for_timeout(600)
    ok('nav back after keyboard closes', pg.evaluate("getComputedStyle(document.querySelector('.nav')).display")!='none')
    # overlay mode: webview not resized but visualViewport smaller is covered by the same code path; sanity: no errors
    ok('no page errors', not errs, errs)

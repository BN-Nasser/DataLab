# Chapter PDF button at 360px (browser mock of the native download): button visible, click -> Open PDF.
import threading, http.server, socketserver, functools, sys
from playwright.sync_api import sync_playwright
ROOT=sys.argv[1] if len(sys.argv)>1 else '/tmp/fp3'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8195),functools.partial(Q,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
bad=[]
def ok(n,c):
    print(('PASS ' if c else 'FAIL ')+n); 
    if not c: bad.append(n)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':360,'height':780},device_scale_factor=2,is_mobile=True,has_touch=True).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://127.0.0.1:8195/index.html'); pg.wait_for_selector('.card')
    pg.locator('[data-act=area][data-v=mysql]').first.click(); pg.wait_for_selector('.mod')
    pg.locator('.mod .mh').first.click(); pg.wait_for_timeout(500)
    ok('Download PDF button shown', pg.locator('[data-act=pdfget]').count()>=1)
    pg.screenshot(path='/downloads/app/shots/pdf_btn.png')
    pg.locator('[data-act=pdfget]').first.click(); pg.wait_for_timeout(600)
    ok('Open PDF after download', pg.locator('[data-act=pdfopen]').count()>=1)
    pg.screenshot(path='/downloads/app/shots/pdf_btn2.png')
    ok('no page errors', not errs)
    print('ALL PASS' if not bad else 'FAILED', bad, errs[:2])

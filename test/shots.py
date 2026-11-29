import threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8097),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for n,vp in (('phone',{'width':412,'height':915}),('tablet',{'width':1000,'height':720})):
        pg=b.new_context(viewport=vp,device_scale_factor=1.5).new_page()
        pg.goto('http://127.0.0.1:8097/index.html'); pg.wait_for_selector('.card'); pg.wait_for_timeout(700)
        pg.screenshot(path=f'shots/p_home_{n}.png')
        pg.locator('[data-act=area][data-v=git]').first.click(); pg.wait_for_selector('.mod'); pg.wait_for_timeout(500); pg.screenshot(path=f'shots/p_road_{n}.png')

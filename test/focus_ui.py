import threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8153),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
def ok(n,c,x=''): print(('PASS ' if c else 'FAIL ')+n,str(x)[:150],flush=True)
O='/downloads/out/s285/'
import os; os.makedirs(O,exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for w,h in [(412,892),(360,740),(320,640)]:
        pg=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto('http://127.0.0.1:8153/index.html'); pg.wait_for_selector('.card'); pg.wait_for_timeout(800)
        ok(f'{w}: top bar fits', pg.evaluate("(()=>{const t=document.querySelector('.top');return t.scrollWidth<=t.clientWidth+1 && [...t.children].every(c=>c.getBoundingClientRect().right<=innerWidth)})()"))
        ok(f'{w}: 3 distinct icons', pg.locator('.top [data-act=themetog]').count()==1 and pg.locator('.top [data-act=updico]').count()==1 and pg.locator('.top [data-v=settings]').count()==1)
        pg.screenshot(path=O+f'home_{w}.png',clip={'x':0,'y':0,'width':w,'height':min(h,520)})
        if w==412:
            n0=pg.locator('.agrid>.card').count()
            pg.click('[data-act=focus]'); pg.wait_for_selector('#fz-list'); pg.wait_for_timeout(400); pg.screenshot(path=O+'focus_sheet.png')
            rows=pg.locator('[data-fz]'); ok('rows = areas', rows.count()==n0, n0)
            for i in range(1,rows.count()-2): rows.nth(i).click()
            pg.wait_for_timeout(200); pg.click('#fz-ok'); pg.wait_for_timeout(700)
            n1=pg.locator('.agrid>.card').count(); ok('hidden areas gone from Home', n1==3 and pg.locator('.hidc .fchip').count()==n0-3, (n0,n1))
            pg.screenshot(path=O+'home_focus.png')
            pg.reload(); pg.wait_for_selector('.card'); pg.wait_for_timeout(500); ok('remembered after reload', pg.locator('.agrid>.card').count()==3)
            pg.click('[data-act=army]'); pg.wait_for_timeout(300); ok('works with army filter', pg.locator('.agrid>.card').count()==3)
            pg.click('[data-act=army]'); pg.wait_for_timeout(200)
            pg.click('.hidc .fchip >> nth=0'); pg.wait_for_timeout(500); ok('unhide one', pg.locator('.agrid>.card').count()==4)
            pg.click('[data-act=showall]'); pg.wait_for_timeout(500); ok('show all', pg.locator('.agrid>.card').count()==n0 and pg.locator('.hidc').count()==0)
            th0=pg.evaluate("document.documentElement.dataset.theme"); pg.click('[data-act=themetog]'); pg.wait_for_timeout(400); th1=pg.evaluate("document.documentElement.dataset.theme")
            pg.screenshot(path=O+'home_light.png',clip={'x':0,'y':0,'width':w,'height':520}); pg.click('[data-act=themetog]'); pg.wait_for_timeout(300)
            ok('theme toggle dark->light->dark', th0=='midnight' and th1=='light' and pg.evaluate("document.documentElement.dataset.theme")=='midnight',(th0,th1))
            pg.click('.top [data-v=settings]'); pg.wait_for_selector('#dl-card'); ok('gear opens settings', True)
        print('errs',errs)

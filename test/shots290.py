import threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8159),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
O='/downloads/out/s290/'
FAKE="""window.Android=new Proxy({}, {get:(t,k)=>{ if(k==='pyList') return ()=>'[]'; if(k==='freeBytes') return ()=>8e8; if(k==='listBackups') return ()=>'[]'; if(k==='info') return ()=>JSON.stringify({versionCode:20,versionName:'2.9.0',hasFolder:true}); return ()=>''; }});"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); pg=b.new_context(viewport={'width':412,'height':892},device_scale_factor=2).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.add_init_script(FAKE); pg.goto('http://127.0.0.1:8159/index.html'); pg.wait_for_selector('.card'); pg.wait_for_timeout(800)
    js=lambda s: pg.evaluate(s)
    pg.screenshot(path=O+'home_reminder.png')
    js("document.querySelector('[data-act=search]').click()"); pg.wait_for_selector('#sr-q'); pg.fill('#sr-q','group by'); pg.wait_for_timeout(400); pg.screenshot(path=O+'search.png'); js("document.querySelector('.sheetm').remove()")
    js("document.querySelector('[data-act=offline]').click()"); pg.wait_for_timeout(500); pg.screenshot(path=O+'offline_sheet.png'); js("document.querySelector('.sheetm').remove()")
    js("document.querySelector('[data-act=restoretest]')?.click()"); 
    # settings
    pg.evaluate("document.querySelector('.iconbtn[data-v=settings]').click()"); pg.wait_for_timeout(500); pg.screenshot(path=O+'settings.png')
    pg.evaluate("document.querySelector('[data-act=restoretest]')?.click()"); pg.wait_for_timeout(500); pg.screenshot(path=O+'restoretest.png'); js("document.querySelector('.sheetm')?.remove()")
    pg.evaluate("document.querySelector('[data-act=starthere]')?.click()"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('[data-act=back]').click()"); pg.wait_for_timeout(500); pg.screenshot(path=O+'start_here.png')
    pg.click('.nav a[data-v=sql]'); pg.wait_for_timeout(500); pg.click('[data-sub=my]'); pg.wait_for_selector('#my-help'); pg.click('#my-ex'); pg.click('#my-run'); pg.wait_for_selector('#my-out table',timeout=20000); pg.screenshot(path=O+'mysql_result.png')
    pg.click('#my-help'); pg.wait_for_timeout(400); pg.screenshot(path=O+'mysql_whatworks.png'); print('errs',errs)

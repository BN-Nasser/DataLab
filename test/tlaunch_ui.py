import threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8163),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
FAKE="""window.__o=[];window.Android=new Proxy({}, {get:(t,k)=>{ if(k==='openTerminalIn') return (d,c)=>{window.__o.push(d); return true;}; if(k==='pyList') return ()=>'[]'; if(k==='freeBytes') return ()=>5e10; return ()=>''; }});"""
def ok(n,c,x=''): print(('PASS ' if c else 'FAIL ')+n,str(x)[:140],flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':412,'height':892}).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.add_init_script(FAKE); pg.goto('http://127.0.0.1:8163/index.html'); pg.wait_for_selector('.card'); pg.click('.nav a:has-text("Linux")'); pg.wait_for_timeout(500)
    pg.click('text=Alpine (real)'); pg.wait_for_selector('#al-tub',timeout=5000)
    pg.click('#al-tub'); pg.click('#al-tal'); pg.wait_for_timeout(200)
    ok('buttons call terminal with distro', pg.evaluate('window.__o')==['ubuntu','alpine'], pg.evaluate('window.__o'))
    pg.screenshot(path='/downloads/out/s293/alpine_tab.png')
    ok('no page errors', not errs, errs)

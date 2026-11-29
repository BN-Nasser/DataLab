import threading, http.server, socketserver, functools, json
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8096),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
FAKE="""window.Android={_f:[],info:()=>'{}',pyList:function(){return JSON.stringify(this._f)},pyDelete(){},listBackups:()=>'[]',secretHas:()=>false,
pyDownload:function(j){const a=JSON.parse(j);let t=a.reduce((s,x)=>s+x.size,0);let n=0;const me=this;const iv=setInterval(()=>{n+=t/4;if(n>=t){clearInterval(iv);me._f=a.map(x=>x.name+':'+x.size);window.__native('pydl',JSON.stringify({done:true,bytes:t,total:t}));}else window.__native('pydl',JSON.stringify({bytes:n,total:t}))},150)}};"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':412,'height':915},is_mobile=True).new_page(); errs=[]
    pg.add_init_script(FAKE); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://127.0.0.1:8096/index.html'); pg.wait_for_selector('.card')
    pg.evaluate("localStorage.setItem('nopyworker','0')")
    pg.click('.nav a[data-v=nb]'); pg.wait_for_selector('#nb-cells .cell')
    pg.locator('.cell').nth(1).locator('.cplay').click()
    pg.wait_for_selector('.pk',timeout=10000); print('PASS gate shown')
    pg.screenshot(path='shots/pack_gate.png')
    pg.click('#pkgo'); pg.wait_for_selector('.pk',state='detached',timeout=15000); print('PASS download completes, sheet closes')
    print('errs',errs)

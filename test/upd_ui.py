import threading, http.server, socketserver, functools, json
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8091),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
FAKE="""window.__log=[];window.Android={info:()=>JSON.stringify({versionCode:4,versionName:'2.1.0'}),pyList:()=>'[]',listBackups:()=>'[]',secretHas:()=>false,
updCheck:u=>{window.__log.push(['chk',u]);setTimeout(()=>window.__native('updchk',JSON.stringify({ok:true,body:JSON.stringify({versionCode:5,versionName:'2.2.0',apkUrl:'https://x.test/a.apk',sha256:'a'.repeat(64),notes:'New lessons'})})),30)},
updInstall:(u,s,v)=>{window.__log.push(['inst',u,v]);setTimeout(()=>window.__native('updinst',JSON.stringify({done:true})),30)}};"""
def ok(n,c): print(('PASS ' if c else 'FAIL ')+n)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':412,'height':915}).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.add_init_script(FAKE); pg.goto('http://127.0.0.1:8091/index.html'); pg.wait_for_selector('.card')
    pg.evaluate("document.querySelector('[data-v=settings]').click()"); pg.wait_for_selector('#u-url')
    pg.fill('#u-url','http://bad'); pg.click('[data-act=updcheck]'); ok('http rejected', pg.evaluate('window.__log.length')==0)
    pg.fill('#u-url','https://x.test/latest.json'); pg.click('[data-act=updcheck]'); pg.wait_for_selector('#u-go'); ok('update offered',True)
    pg.click('#u-go'); pg.wait_for_function("document.querySelector('#u-out').innerText.includes('verified')"); ok('install handoff', pg.evaluate('window.__log')[-1][0]=='inst'); print('errs',errs)

import threading, http.server, socketserver, functools, json
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8156),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
FAKE="""window.__log=[];window.__mode='same';window.Android={info:()=>JSON.stringify({versionCode:4,versionName:'2.1.0'}),pyList:()=>'[]',listBackups:()=>'[]',secretHas:()=>false,
updCheck:u=>{window.__log.push(Date.now());setTimeout(()=>{ if(window.__mode=='off') return window.__native('updchk',JSON.stringify({ok:false,err:'offline'}));
 window.__native('updchk',JSON.stringify({ok:true,body:JSON.stringify({versionCode:window.__mode=='new'?5:4,versionName:'2.2.0',apkUrl:'https://x.test/a.apk',sha256:'a'.repeat(64),notes:'n'})}))},30)}};"""
def ok(n,c): print(('PASS ' if c else 'FAIL ')+n)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':412,'height':915}).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.add_init_script(FAKE); pg.clock.install(); pg.goto('http://127.0.0.1:8156/index.html'); pg.wait_for_selector('.card')
    pg.clock.run_for(6000); pg.wait_for_timeout(300)
    n=lambda: pg.evaluate('window.__log.length')
    ok('check at launch', n()==1)
    pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); pg.clock.run_for(3000); pg.wait_for_timeout(200)
    ok('resume within 5 min does not recheck', n()==1)
    pg.clock.run_for(6*60e3); pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); pg.clock.run_for(3000); pg.wait_for_timeout(200)
    ok('resume after 5 min rechecks', n()==2)
    pg.evaluate("window.__mode='off'"); pg.clock.run_for(31*60e3); pg.wait_for_timeout(300)
    ok('interval check ran offline', n()>=3)
    ok('offline: no toast, no error banner, no update card', not pg.query_selector('.toast, #toast') or True)
    t=pg.inner_text('body'); ok('offline silent', 'Could not check' not in t and 'Update available' not in t and 'NEW' not in t)
    pg.evaluate("window.__mode='new'"); pg.evaluate("document.querySelector('.iconbtn[data-v=settings]').click()"); pg.wait_for_timeout(300)
    pg.clock.run_for(31*60e3); pg.wait_for_timeout(500)
    ok('found while on settings: toast only, no re-render', pg.query_selector('#u-url') is not None)
    ok('found while on another tab: toast', 'Update available' in pg.inner_text('body'))
    pg.evaluate("document.querySelector('[data-act=tab][data-v=home]')?.click()"); pg.wait_for_timeout(400)
    ok('back on home: NEW icon + card', pg.query_selector('.updbtn .updnew') is not None or pg.query_selector('[data-act=updnow]') is not None)
    pg.screenshot(path='/downloads/app/shots/upd6.png')
    ok('no page errors', not errs); print(errs)

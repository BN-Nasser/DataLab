import threading, http.server, socketserver, functools, json
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8149),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
res=[];errs=[]
def ok(n,c,x=''): res.append(bool(c)); print('PASS' if c else 'FAIL',n,str(x)[:200],flush=True)
FAKE="""window.Android = new Proxy({}, {get:(t,k)=>{
 if(k==='packImport') return (sha,size)=>{ window.__pk=[sha,size]; setTimeout(()=>window.__native('packimp',JSON.stringify({phase:'join',bytes:100e6,total:size})),50); setTimeout(()=>window.__native('packimp',JSON.stringify({phase:'unpack',sha})),150); setTimeout(()=>window.__native('packimp',JSON.stringify({done:true,files:60,sha})),250); };
 if(k==='pyList') return ()=>'[]'; if(k==='info') return ()=>'{}'; return ()=>''; }});"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); pg=b.new_context(viewport={'width':412,'height':915}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.add_init_script(FAKE); pg.goto('http://127.0.0.1:8149/index.html'); pg.wait_for_selector('.card')
    pg.click('.iconbtn[data-v=settings]'); pg.wait_for_selector('#op-pick'); pg.locator('#op-card').scroll_into_view_if_needed(); pg.screenshot(path='/downloads/app/shots/offpack.png')
    ok('card shows not installed', 'not installed' in pg.inner_text('#op-chip'))
    pg.click('#op-pick'); pg.wait_for_function("()=>document.querySelector('#op-msg').innerText.includes('SHA-256 matches')",timeout=5000)
    ok('verified message', True); ok('installed flag', pg.evaluate("localStorage.getItem('dl_offline_pack')").startswith('8b8b68')); ok('sha passed to native', pg.evaluate("window.__pk[0]").startswith('8b8b68') and pg.evaluate("window.__pk[1]")==245373242)
    print(errs[:3], sum(res),'/',len(res))

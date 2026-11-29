import threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8150),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
res=[];errs=[]
def ok(n,c,x=''): res.append(bool(c)); print('PASS' if c else 'FAIL',n,str(x)[:200],flush=True)
FAKE="""window.__have=['pyodide.asm.js:1']; window.__dl=[];
window.Android = new Proxy({}, {get:(t,k)=>{
 if(k==='pyList') return ()=>JSON.stringify(window.__have);
 if(k==='pyDownload') return (j)=>{ const f=JSON.parse(j); window.__dl.push(f.length); setTimeout(()=>window.__native('pydl',JSON.stringify({name:f[0].name,bytes:5e6,total:9e6})),50); setTimeout(()=>{ f.forEach(x=>window.__have.push(x.name+':'+x.size)); window.__native('pydl',JSON.stringify({done:true,bytes:9e6,total:9e6}))},150); };
 if(k==='freeBytes') return ()=>5e10; if(k==='info') return ()=>'{}'; return ()=>''; }});"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); pg=b.new_context(viewport={'width':412,'height':915}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.add_init_script(FAKE); pg.goto('http://127.0.0.1:8150/index.html'); pg.wait_for_selector('.card')
    pg.click('.iconbtn[data-v=settings]'); pg.wait_for_selector('#dl-all'); pg.click('[data-fold=core]'); pg.locator('#dl-card').scroll_into_view_if_needed(); pg.screenshot(path='/downloads/app/shots/dl.png')
    ok('5 folders + datasets row', pg.locator('#dl-list [data-fold]').count()==5 and 'built into the app' in pg.inner_text('#dl-list'))
    ok('items hidden until opened', pg.locator('[data-dli^="ds/"]').count()==0)
    pg.click('[data-fold=ds]'); ok('open ds shows 14 items', pg.locator('[data-dli^="ds/"]').count()==14)
    pg.locator('[data-sel="ds/polars"]').check(); pg.locator('[data-sel="ds/sympy"]').check()
    ok('selected button shows count', '(2 ' in pg.inner_text('[data-dls=ds]'))
    pg.click('[data-dls=ds]'); pg.wait_for_function("()=>document.querySelector('#dl-msg').innerText.includes('Done')",timeout=5000)
    ok('selected downloaded only missing, deduped', 0<pg.evaluate("window.__dl[0]")<30, pg.evaluate("window.__dl"))
    ok('polars installed chip', 'Installed' in pg.locator('[data-fold=ds]').locator('xpath=..').inner_text())
    pg.screenshot(path='/downloads/app/shots/dl2.png')
    pg.click('[data-fold=ds]'); pg.click('[data-dlf=linux]'); pg.wait_for_timeout(2500); print('MSG0',pg.inner_text('#dl-msg'))
    print('MSG',pg.inner_text('#dl-msg'))
    ok('linux folder single ISO', pg.evaluate("window.__dl[1]")==1)
    pg.click('#dl-all'); pg.wait_for_function("()=>document.querySelector('#dl-chip').innerText.includes('All installed')",timeout=5000); ok('download everything installs all', pg.evaluate("window.__dl[2]")>=60, pg.evaluate("window.__dl"))
    ok('no all button when done', not pg.locator('#dl-all').is_visible())
    print(errs[:3], sum(res),'/',len(res))

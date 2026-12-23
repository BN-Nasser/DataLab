import threading, http.server, socketserver, functools, os
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8155),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
FAKE="""window.__have=[];window.__dl=[];window.__free=5e10;window.__files={'datalab-manual.json':null};
window.Android=new Proxy({}, {get:(t,k)=>{
 if(k==='pyList') return ()=>JSON.stringify(window.__have);
 if(k==='freeBytes') return ()=>window.__free;
 if(k==='pyDownload') return j=>{const f=JSON.parse(j);window.__dl.push(f.length);setTimeout(()=>window.__native('pydl',JSON.stringify({name:f[0].name,bytes:5e6,total:9e6})),50);setTimeout(()=>{f.forEach(x=>window.__have.push(x.name+':'+x.size));window.__native('pydl',JSON.stringify({done:true}))},150)};
 if(k==='info') return ()=>JSON.stringify({versionCode:20,versionName:'2.9.0',hasFolder:true});
 return ()=>''; }});"""
def ok(n,c,x=''): print(('PASS ' if c else 'FAIL ')+n,str(x)[:120],flush=True)
O='/downloads/out/s290/'; os.makedirs(O,exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':412,'height':892},device_scale_factor=2).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.add_init_script(FAKE); pg.goto('http://127.0.0.1:8155/index.html'); pg.wait_for_selector('.card'); pg.wait_for_timeout(600)
    ok('backup reminder shown (no backup yet)', 'No backup yet' in pg.inner_text('.content'))
    pg.evaluate("document.querySelector('[data-act=search]').click()"); pg.wait_for_selector('#sr-q'); pg.fill('#sr-q','join'); pg.wait_for_timeout(300)
    n=pg.locator('#sr-out [data-h]').count(); ok('search finds results',n>0,n); pg.screenshot(path=O+'search.png'); pg.evaluate("document.querySelector('.sheetm')?.remove()")
    pg.evaluate("document.querySelector('[data-act=offline]').click()"); pg.wait_for_selector('#of-dl'); pg.wait_for_timeout(300); pg.screenshot(path=O+'offline_missing.png')
    pg.click('#of-dl'); pg.wait_for_function("document.querySelector('#of-dl')===null||document.body.innerText.includes('Downloads finished')",timeout=6000); pg.wait_for_timeout(800)
    ok('one-tap download of core+alpine', pg.evaluate('window.__dl')[0]>=20, pg.evaluate('window.__dl'))
    pg.add_init_script("window.__free=1e6"); pg.reload(); pg.wait_for_selector('.card'); pg.wait_for_timeout(500)
    pg.evaluate("window.__free=1e6"); pg.evaluate("document.querySelector('[data-act=offline]').click()"); pg.wait_for_selector('#of-dl'); pg.click('#of-dl'); pg.wait_for_timeout(500)
    print('LS',pg.evaluate("document.querySelector('#of-msg')?.textContent"), pg.evaluate('window.__free'))
    ok('low space blocks download', 'Not enough free space' in pg.inner_text('#of-msg'))
    pg.screenshot(path=O+'lowspace.png'); pg.evaluate("document.querySelector('.sheetm')?.remove()"); pg.evaluate("document.querySelector('[data-act=drill]')?.click()||document.querySelector('[data-act=offline]').click()")
    pg.evaluate("document.querySelector('#of-dr')?.click()"); pg.wait_for_selector('[data-dr]'); 
    for i in range(6): pg.click(f'[data-dr="{i}"]')
    pg.wait_for_timeout(300); ok('drill all ticked', 'Drill done' not in '' and pg.locator('.frow:not(.off)').count()==6); pg.screenshot(path=O+'drill.png')
    print('errs',errs)

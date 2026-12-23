import threading, http.server, socketserver, functools, os, json
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8158),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
FAKE="""window.__ti=[];window.__ai=[];window.__tv=3;
window.Android=new Proxy({}, {get:(t,k)=>{
 if(k==='termVersion') return ()=>window.__tv;
 if(k==='fetchText') return async (id,u)=>{ if(id==='uamain'){ setTimeout(()=>window.__native('fetchtxt',JSON.stringify({id:id,ok:true,body:JSON.stringify({versionCode:22,versionName:'2.9.3',notes:'n',apkUrl:'https://github.com/BN-Nasser/DataLab/releases/latest/download/DataLab.apk',sha256:'b'.repeat(64),terminal:{versionCode:4,versionName:'0.3.0-beta',apkUrl:'https://github.com/BN-Nasser/DataLab/releases/download/terminal/DataLabTerminal.apk',sha256:'a'.repeat(64)}})})),20);} else if(id==='uaplan'){ const r=await fetch('data/plan.datalabpack'); const tx=await r.text(); window.__native('fetchtxt',JSON.stringify({id:id,ok:true,body:tx})); } };
 if(k==='termInstall') return (u,h)=>{window.__ti.push([u,h]); setTimeout(()=>window.__native('terminst',JSON.stringify({done:true,launched:true})),30);};
 if(k==='updInstall') return (u,h,v)=>{window.__ai.push([u,h,v]); setTimeout(()=>window.__native('updinst',JSON.stringify({done:true,launched:false})),30);};
 if(k==='pyList') return ()=>'[]'; if(k==='freeBytes') return ()=>5e10;
 if(k==='info') return ()=>JSON.stringify({versionCode:21,versionName:'2.9.2',hasFolder:true});
 if(k==='updInfo') return ()=>JSON.stringify({});
 return ()=>''; }});"""
def ok(n,c,x=''): print(('PASS ' if c else 'FAIL ')+n,str(x)[:140],flush=True)
O='/downloads/out/s293/'; os.makedirs(O,exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':412,'height':892},device_scale_factor=2).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.add_init_script(FAKE); pg.goto('http://127.0.0.1:8158/index.html'); pg.wait_for_selector('.card'); pg.wait_for_timeout(500)
    pg.evaluate("document.querySelector('.iconbtn[data-v=settings]').click()"); pg.wait_for_selector('.uacard .uar',timeout=5000)
    pg.wait_for_function("document.querySelector('.uacard').innerText.includes('updates available')",timeout=8000)
    t=pg.inner_text('.uacard'); ok('three rows', all(x in t for x in ['DataLab app','My Plan','Terminal']))
    ok('summary names two updates','DataLab app, Terminal' in t, t[:160].replace('\n',' '))
    ok('update all button', 'Update all (2)' in t)
    first=pg.evaluate("document.querySelector('.content').firstElementChild.className"); ok('rows are first section','uacard' in first, first)
    ok('no language toggle', pg.locator('#s-lang').count()==0 and 'العربية' not in pg.inner_text('.content'))
    ok('plan up to date', 'Up to date' in pg.inner_text('.uar[data-k=plan]'), pg.inner_text('.uar[data-k=plan]')[:80].replace('\n',' '))
    pg.screenshot(path=O+'settings_updates.png')
    pg.click('[data-ua=all]'); pg.wait_for_function("window.__ai.length>0",timeout=6000)
    ok('terminal installed first then app', len(pg.evaluate('window.__ti'))==1 and len(pg.evaluate('window.__ai'))==1, pg.evaluate('[window.__ti.length,window.__ai.length]'))
    pg.wait_for_timeout(300); t=pg.inner_text('.uacard'); ok('both ready', t.count('Ready to install')==2, t.count('Ready to install'))
    pg.screenshot(path=O+'settings_updates_done.png')
    pg.click('[data-act=back]'); pg.wait_for_selector('.updbtn'); pg.click('.updbtn'); pg.wait_for_selector('#ua-sheet .uar')
    ok('update icon opens sheet with 3 rows', pg.locator('#ua-sheet .uar').count()==3)
    pg.screenshot(path=O+'update_sheet.png'); pg.click('[data-ua=close]'); ok('sheet closes', pg.locator('#ua-sheet').count()==0)
    ok('no page errors', not errs, errs)

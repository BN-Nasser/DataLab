import threading, http.server, socketserver, functools, os, json
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8157),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
FAKE="""window.__open=[];window.__inst=[];window.__tv=0;
window.Android=new Proxy({}, {get:(t,k)=>{
 if(k==='termVersion') return ()=>window.__tv;
 if(k==='openTerminal') return c=>{window.__open.push(c); return window.__tv>0;};
 if(k==='fetchText') return (id,u)=>{window.__fu=u; setTimeout(()=>window.__native('fetchtxt',JSON.stringify({id:id,ok:true,body:JSON.stringify({terminal:{versionCode:3,versionName:'0.2.1-beta',apkUrl:'https://github.com/BN-Nasser/DataLab/releases/download/terminal/DataLabTerminal.apk',sha256:'a'.repeat(64)}})})),30);};
 if(k==='termInstall') return (u,h)=>{window.__inst.push([u,h]); setTimeout(()=>window.__native('terminst',JSON.stringify({done:true})),30);};
 if(k==='pyList') return ()=>'[]'; if(k==='freeBytes') return ()=>5e10;
 if(k==='info') return ()=>JSON.stringify({versionCode:21,versionName:'2.9.1',hasFolder:true});
 return ()=>''; }});"""
def ok(n,c,x=''): print(('PASS ' if c else 'FAIL ')+n,str(x)[:140],flush=True)
O='/downloads/out/s291/'; os.makedirs(O,exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':412,'height':892},device_scale_factor=2).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.add_init_script(FAKE); pg.goto('http://127.0.0.1:8157/index.html'); pg.wait_for_selector('.card'); pg.wait_for_timeout(500)
    pg.evaluate("document.querySelector('.iconbtn[data-v=settings]').click()"); pg.wait_for_selector('#tm-card',timeout=5000)
    ok('terminal card in settings','linux terminal' in pg.inner_text('#tm-card').lower())
    ok('shows not installed','Not installed' in pg.inner_text('#tm-st'))
    pg.click('#tm-open'); ok('open when missing says install','not installed' in pg.inner_text('#tm-out'))
    pg.click('#tm-inst'); pg.wait_for_function("document.querySelector('#tm-out').innerText.includes('verified')",timeout=4000)
    ok('install uses manifest url+sha', pg.evaluate('window.__inst')[0][1]=='a'*64, pg.evaluate('window.__inst'))
    ok('one manifest (latest.json) is used', 'releases/latest/download/latest.json' in pg.evaluate('window.__fu'))
    pg.evaluate("window.__tv=1"); pg.click('#tm-open'); ok('open sends empty cmd', pg.evaluate('window.__open')[-1]=='', pg.evaluate('window.__open'))
    pg.screenshot(path=O+'terminal_card.png')
    pg.evaluate("document.querySelector('[data-act=home],[data-tab=home]')?.click()")
    pg.goto('http://127.0.0.1:8157/index.html'); pg.wait_for_selector('.card'); pg.wait_for_timeout(400)
    pg.locator('[data-act=area][data-v=linux]').first.click(); pg.wait_for_selector('.mod')
    found=False
    for m in range(min(6,pg.locator('.mod .mh').count())):
        pg.locator('.mod .mh').nth(m).click(); pg.wait_for_timeout(150)
        for k in range(pg.locator('.prac').count()):
            pg.locator('.prac').nth(k).click(); pg.wait_for_selector('.ex')
            if pg.locator('.ex .rt').count(): found=True; break
            pg.click('[data-act=lessonback]'); pg.wait_for_selector('.mod'); pg.locator('.mod .mh').nth(m).click() if not pg.locator('.prac').count() else None
        if found: break
    print('EXN',pg.locator('.ex').count(), pg.evaluate("document.querySelector('.ex')?.innerHTML.slice(-400)"))
    ok('Try in real Linux button exists', pg.locator('.ex .rt').count()>0, pg.locator('.ex .rt').count())
    pg.evaluate("window.__tv=1"); pg.locator(".ex .rt").first.click(timeout=3000); pg.wait_for_timeout(200)
    c=pg.evaluate('window.__open')[-1]; ok('lesson button types solution, not run (no newline)', len(c)>0 and '\n' not in c, c)
    pg.screenshot(path=O+'lesson_real_linux.png')
    ok('no page errors', not errs, errs)
    b.close()

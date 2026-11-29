import threading, http.server, socketserver, functools, os, json
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8158),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
FAKE="""window.__c=[];window.__info={have:false};
window.Android=new Proxy({}, {get:(t,k)=>{
 if(k==='updInfo') return ()=>JSON.stringify(window.__info);
 if(k==='updOpenInstaller') return ()=>{window.__c.push('open'); return window.__info.have;};
 if(k==='updPickFolder') return ()=>{window.__c.push('pick'); window.__info.folder='Download/DataLab'; setTimeout(()=>window.__native('updfolder',JSON.stringify({name:'DataLab'})),20);};
 if(k==='updOpenFolder') return ()=>{window.__c.push('openfolder'); return true;};
 if(k==='updDeleteOld') return ()=>{window.__c.push('del'); return JSON.stringify({deleted:2,keptVc:21});};
 if(k==='updInstall') return (u,s,v)=>{window.__c.push('inst'+v); setTimeout(()=>{window.__info={have:true,vc:v,name:'DataLab-'+v+'.apk',folder:window.__info.folder}; window.__native('updinst',JSON.stringify({done:true,launched:false,reused:window.__reuse||false,hasFolder:!!window.__info.folder,saved:window.__info.folder?'DataLab-'+v+'.apk':undefined}));},40);};
 if(k==='updCheck') return u=>setTimeout(()=>window.__native('updchk',JSON.stringify({ok:true,body:JSON.stringify({versionCode:22,versionName:'2.9.2',notes:'n',apkUrl:'https://github.com/BN-Nasser/DataLab/releases/latest/download/DataLab.apk',sha256:'b'.repeat(64)})})),20);
 if(k==='pyList') return ()=>'[]'; if(k==='freeBytes') return ()=>5e10; if(k==='writeBackup') return async()=>true;
 if(k==='info') return ()=>JSON.stringify({versionCode:21,versionName:'2.9.1',hasFolder:true});
 return ()=>''; }});"""
def ok(n,c,x=''): print(('PASS ' if c else 'FAIL ')+n,str(x)[:140],flush=True)
O='/downloads/out/s291/'; os.makedirs(O,exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':412,'height':892},device_scale_factor=2).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.add_init_script(FAKE); pg.goto('http://127.0.0.1:8158/index.html'); pg.wait_for_selector('.card'); pg.wait_for_timeout(5500)
    ok('banner update ready', pg.locator('[data-act=updnow]').count()>0)
    pg.click('[data-act=updnow]'); pg.wait_for_selector('#ub.ok',timeout=8000)
    t=pg.inner_text('#ub'); ok('done shows Open installer + folder choice', 'Open installer' in t and 'Save APK to folder' in t, t[:160])
    ok('not launched message honest', 'opens when you are back' in t)
    pg.screenshot(path=O+'update_done.png')
    pg.click('[data-act=updopen]'); ok('Open installer button calls native', 'open' in pg.evaluate('window.__c'))
    pg.click('[data-act=updfolder]'); ok('Save APK to folder calls picker','pick' in pg.evaluate('window.__c'))
    pg.evaluate("document.querySelector('.iconbtn[data-v=settings]').click()"); pg.wait_for_selector('#u-fold')
    pg.wait_for_timeout(200); ok('settings shows folder', 'DataLab' in pg.inner_text('#u-fold'), pg.inner_text('#u-fold'))
    pg.screenshot(path=O+'update_settings.png')
    pg.once('dialog',lambda d:d.accept()); pg.click('#u-del'); pg.wait_for_timeout(200); ok('delete old with confirm', 'Deleted 2' in pg.inner_text('#u-out'), pg.inner_text('#u-out'))
    pg.click('#u-openf'); ok('open folder', 'openfolder' in pg.evaluate('window.__c'))
    pg.click('#u-inst'); ok('settings open installer', pg.evaluate('window.__c').count('open')>=2)
    ok('no page errors', not errs, errs); b.close()

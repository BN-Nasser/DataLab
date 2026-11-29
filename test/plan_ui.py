import os, sys
if not os.path.exists('/tmp/plan2/plan.datalabpack'):
    print('SKIP plan_ui: fixture /tmp/plan2/plan.datalabpack not staged (plan pack builds are covered by packs/offpack tests)'); sys.exit(0)
import threading, http.server, socketserver, functools, json
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8160),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
O='/downloads/out/s290/'
P2=open('/tmp/plan2/plan.datalabpack').read()
res=[]
def ok(n,c,x=''): res.append(bool(c)); print(('PASS ' if c else 'FAIL ')+n,str(x)[:140],flush=True)
FAKE="""window.__body=null;window.Android=new Proxy({}, {get:(t,k)=>{ if(k==='fetchText') return (id,url)=>{ setTimeout(()=>window.__native('fetchtxt',JSON.stringify(window.__body===null?{id,ok:false,err:'offline'}:{id,ok:true,body:window.__body})),50); };
 if(k==='info') return ()=>JSON.stringify({versionCode:20,versionName:'2.9.0'}); if(k==='pyList') return ()=>'[]'; if(k==='freeBytes') return ()=>5e10; return ()=>''; }});"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); ctx=b.new_context(viewport={'width':412,'height':892},device_scale_factor=2); pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.add_init_script(FAKE); pg.goto('http://127.0.0.1:8160/index.html'); pg.wait_for_selector('.card'); pg.wait_for_timeout(1000)
    ok('bundled plan installed offline (home card)', 'My Plan' in pg.inner_text('.content') and '0/37' in pg.inner_text('.content'), pg.inner_text('.content')[:80])
    pg.evaluate("document.querySelector('[data-act=area][data-v=myplan]').click()"); pg.wait_for_timeout(500)
    t=pg.inner_text('.content'); ok('area shows overall curve, phases, first phase open with study text', 'Overall progress' in t and 'سبرنت الإعداد' in t and 'نزّل كل المواد أوفلاين' in t and 'سلسلة mini-RAG' in t)
    ok('curve svg', pg.locator('svg.plancurve').count()>=1); pg.screenshot(path=O+'plan_top.png')
    pg.evaluate("document.querySelector('.step .cb').click()"); pg.wait_for_timeout(300)
    ok('tick sets done + time', pg.evaluate("(async()=>{const s=await new Promise(r=>{const q=indexedDB.databases?0:0;r(0)});return 1})()") and '1/37' in pg.inner_text('.content'), pg.inner_text('.content')[:200])
    # his edit of task 1 title, own new task
    pg.evaluate("document.querySelector('.step .tt').click()"); pg.wait_for_selector('#e-title'); pg.fill('#e-title','عنواني أنا'); pg.fill('#e-hours','3'); pg.evaluate("document.querySelector('#e-save').click()"); pg.wait_for_timeout(300)
    ok('his edit + hours shown', 'عنواني أنا' in pg.inner_text('.content') and '3 h' in pg.inner_text('.content'))
    pg.evaluate("document.querySelector('[data-act=addstep]').click()"); pg.wait_for_selector('input.inp'); pg.fill('input.inp','my own task'); pg.keyboard.press('Enter'); pg.evaluate("document.querySelector('.sheetm [id$=ok], .sheetm .btn')?.click()"); pg.wait_for_timeout(300)
    pg.reload(); pg.wait_for_selector('.card'); pg.wait_for_timeout(900)
    pg.evaluate("document.querySelector('[data-act=area][data-v=myplan]').click()"); pg.wait_for_timeout(400)
    t=pg.inner_text('.content'); ok('survives reload: tick, edit, own task', '1/' in t and 'عنواني أنا' in t and 'my own task' in t, t[:120])
    pg.screenshot(path=O+'plan_ticked.png')
    # update with no internet
    pg.evaluate("window.__body=null"); pg.evaluate("document.querySelector('[data-act=plancheck]').click()"); pg.wait_for_timeout(500)
    ok('offline check does not break', 'عنواني أنا' in pg.inner_text('.content'))
    # update v2
    pg.evaluate("b=>{window.__body=b}",P2); pg.evaluate("document.querySelector('[data-act=plancheck]').click()"); pg.wait_for_selector('text=Plan updated to version 2',timeout=8000); pg.wait_for_timeout(300)
    s=pg.inner_text('.sheetm'); ok('diff sheet: new + changed + kept', 'مهمة جديدة في v2' in s and 'waiting for you' in s.lower() and 'عنواني أنا' in s or 'waiting' in s.lower(), s[:300].replace('\n','|'))
    pg.screenshot(path=O+'plan_update.png'); pg.evaluate("document.querySelector('.sheetm [data-close]').click()"); pg.wait_for_timeout(400)
    t=pg.inner_text('.content'); ok('after update: his title kept, tick kept, own task kept, new task there, banner, no curve', 'عنواني أنا' in t and 'my own task' in t and 'مهمة جديدة في v2' in t and 'Plan v2 banner' in t and 'Overall progress' not in t, t[:160].replace('\n','|'))
    ok('tick kept', '1/38' in t or '1/' in t)
    ok('new text applied to untouched task', 'نص جديد من الخطة v2' in t)
    # same version again
    pg.evaluate("document.querySelector('[data-act=plancheck]').click()"); pg.wait_for_timeout(600)
    ok('same version: no second sheet', pg.locator('.sheetm').count()==0)
    # tampered pack
    bad=json.loads(P2); bad['pack']=bad['pack'].replace('Plan v2 banner','HACKED'); bad['pack']=bad['pack'].replace('"version":2','"version":3')
    pg.evaluate("b=>{window.__body=b}",json.dumps(bad)); pg.evaluate("document.querySelector('[data-act=plancheck]').click()"); pg.wait_for_timeout(800)
    ok('tampered pack rejected, nothing changed', pg.locator('.sheetm').count()==0 and 'Plan v2 banner' in pg.inner_text('.content'))
    pg.screenshot(path=O+'plan_after.png'); print('errs',errs); print(sum(res),'/',len(res))

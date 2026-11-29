import threading, http.server, socketserver, functools, sys, json
from playwright.sync_api import sync_playwright
ROOT=sys.argv[1] if len(sys.argv)>1 else '/downloads/app/www'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8118),functools.partial(Q,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
res=[]
def ok(n,c,x=''): res.append(bool(c)); print(('PASS ' if c else 'FAIL ')+n,'' if c else x)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':360,'height':740},accept_downloads=True); pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.on('dialog',lambda d:d.accept())
    pg.goto('http://127.0.0.1:8118/index.html'); pg.wait_for_selector('.card')
    ok('six tabs fit',pg.evaluate("(()=>{const n=document.querySelector('.nav');return n.scrollWidth<=n.clientWidth+1&&n.querySelectorAll('a').length===6})()"))
    pg.click('.nav a[data-v=jup]'); pg.wait_for_selector('#j-nf')
    ok('title Jupyter','Jupyter' in pg.inner_text('.top'))
    ok('old notebooks migrated into Python tab folder','Python tab' in pg.inner_text('#j-list'),pg.inner_text('#j-list'))
    def ask(v): pg.wait_for_selector('#at-v'); pg.fill('#at-v',v); pg.click('#at-ok')
    pg.click('#j-nf'); ask('Work'); pg.wait_for_selector('[data-fd]')
    pg.click('[data-fd]:has-text("Work")'); pg.wait_for_selector('.jc.on:has-text("Work")')
    pg.click('#j-nf'); ask('Sub'); pg.wait_for_selector('[data-fd]:has-text("Sub")')
    pg.click('#j-nf'); ask('sub'); pg.wait_for_timeout(300)
    ok('duplicate folder name refused',pg.locator('[data-fd]').count()==1)
    pg.click('[data-fd]:has-text("Sub")'); pg.wait_for_selector('.jc.on:has-text("Sub")')
    ok('breadcrumb nested','Work' in pg.inner_text('.jcr') and 'Sub' in pg.inner_text('.jcr'))
    pg.click('#j-nn'); ask('Alpha'); pg.wait_for_selector('#nb-cells .cell')
    ok('editor opens with engine',pg.locator('#nb-all').count()==1 and 'Alpha' in pg.inner_text('.top'))
    ok('status strip shown',pg.locator('#py-stat').count()==1)
    ta=pg.locator('#nb-cells .cell textarea').first; ta.click(); pg.keyboard.type('x = 5'); pg.wait_for_timeout(400)
    pg.screenshot(path='/downloads/app/shots/jup_editor.png')
    pg.click('#j-back'); pg.wait_for_selector('[data-nb]')
    ok('back lands in the folder','Alpha' in pg.inner_text('#j-list') and pg.locator('.jc.on:has-text("Sub")').count()==1)
    ok('shows relative time','just now' in pg.inner_text('#j-list'),pg.inner_text('#j-list'))
    ok('no calendar date in list',not __import__('re').search(r'\d{4}|\d+/\d+/\d+|\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b',pg.inner_text('#j-list')),pg.inner_text('#j-list'))
    # upload
    with pg.expect_file_chooser() as fc: pg.click('#j-up')
    fc.value.set_files(['/tmp/jt/a.ipynb','/tmp/jt/bad.json','/tmp/jt/junk.ipynb'])
    pg.wait_for_timeout(800)
    toast=pg.evaluate("[...document.querySelectorAll('.toast,#toast,[class*=toast]')].map(e=>e.innerText).join('|')")
    ok('upload toast mentions 1 uploaded and failures','1 notebook' in toast and 'bad.json' in toast and 'junk.ipynb' in toast,toast)
    pg.wait_for_selector('#nb-cells .cell')
    t=pg.inner_text('#nb-cells'); ok('single upload opens it, cells + outputs kept','Hello' in t and 'hi' in t and '2' in t,t[:300])
    pg.click('#j-back'); pg.wait_for_selector('[data-nm]')
    # actions: duplicate, rename, export, move, delete
    def act(name,a):
        pg.locator('[data-nb]:has-text("%s")'%name).first.locator('[data-nm]').click(); pg.wait_for_selector('[data-a=%s]'%a); pg.click('[data-a=%s]'%a)
    act('a','dup'); pg.wait_for_timeout(300); ok('duplicate','a copy' in pg.inner_text('#j-list'),pg.inner_text('#j-list'))
    act('a copy','ren'); ask('Renamed'); pg.wait_for_selector('[data-nb]:has-text("Renamed")')
    with pg.expect_download() as dl: act('Renamed','exp')
    nm=dl.value.suggested_filename; ok('export file name',nm=='Renamed.ipynb',nm)
    path=dl.value.path(); j=json.load(open(path)); ok('export is valid ipynb',j['nbformat']==4 and len(j['cells'])==2 and any(o['output_type']=='stream' for o in j['cells'][1]['outputs']))
    act('Renamed','mv'); pg.wait_for_selector('.jmr'); pg.click('.jmr:has-text("Top level")'); pg.wait_for_timeout(300)
    ok('moved out of folder','Renamed' not in pg.inner_text('#j-list'))
    pg.click('.jc[data-c=""]'); pg.wait_for_selector('#j-list'); ok('top level shows moved nb','Renamed' in pg.inner_text('#j-list'),pg.inner_text('#j-list'))
    pg.wait_for_timeout(900); pg.screenshot(path='/downloads/app/shots/jup_list.png')
    # search
    pg.fill('#j-q','alph'); pg.wait_for_timeout(200); ok('search finds nested nb with path','Alpha' in pg.inner_text('#j-list') and 'Work / Sub' in pg.inner_text('#j-list'),pg.inner_text('#j-list'))
    pg.fill('#j-q','zzz'); pg.wait_for_timeout(200); ok('search empty state','No match' in pg.inner_text('#j-list')); pg.click('#j-clr')
    # delete notebook with confirm sheet cancel then ok
    act('Renamed','del'); pg.wait_for_selector('#cf-no'); pg.click('#cf-no'); pg.wait_for_timeout(200); ok('cancel keeps nb','Renamed' in pg.inner_text('#j-list'))
    act('Renamed','del'); pg.wait_for_selector('#cf-ok'); pg.click('#cf-ok'); pg.wait_for_timeout(300); ok('delete removes nb','Renamed' not in pg.inner_text('#j-list'))
    # folder delete with count message
    pg.locator('[data-fd]:has-text("Work")').locator('[data-fm]').click(); pg.wait_for_selector('[data-a=del]'); pg.click('[data-a=del]'); pg.wait_for_selector('#cf-ok')
    msg=pg.inner_text('.sheetm'); ok('folder delete says what goes',' notebook' in msg and 'cannot be undone' in msg,msg)
    pg.click('#cf-ok'); pg.wait_for_timeout(300); ok('folder gone','Work' not in pg.inner_text('#j-list'))
    # rename folder
    pg.locator('[data-fd]:has-text("Python tab")').locator('[data-fm]').click(); pg.wait_for_selector('[data-a=ren]'); pg.click('[data-a=ren]'); ask('Old stuff'); pg.wait_for_selector('[data-fd]:has-text("Old stuff")')
    # persistence
    pg.wait_for_timeout(1500); pg.reload(); pg.wait_for_selector('.card'); pg.click('.nav a[data-v=jup]'); pg.wait_for_selector('#j-nf')
    ok('persists after reload','Old stuff' in pg.inner_text('#j-list'),pg.inner_text('#j-list'))
    # python tab still works and sees notebooks
    pg.click('.nav a[data-v=nb]'); pg.wait_for_selector('#nb-menu'); ok('python tab notebook intact',pg.locator('#nb-all').count()==1)
    # offline
    ctx.set_offline(True); pg.click('.nav a[data-v=jup]'); pg.wait_for_selector('#j-nf'); ok('works offline','Old stuff' in pg.inner_text('#j-list')); ctx.set_offline(False)
    ok('no arabic',not any(0x600<=ord(c)<=0x6ff for c in pg.inner_text('#app')))
    ok('no horizontal overflow',pg.evaluate("document.documentElement.scrollWidth<=360"))
    print('pageerrors',errs); b.close()
print(sum(res),'/',len(res))

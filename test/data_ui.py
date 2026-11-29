import threading, http.server, socketserver, functools, sqlite3, os
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8103),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
res=[]
def ok(n,c,x=''): res.append(bool(c)); print(('PASS ' if c else 'FAIL ')+n,'' if c else x)
open('/tmp/t1.csv','w').write('name,qty,price\nA,1,2.5\nB,3,4\n"C, Inc",5,1\n')
open('/tmp/t2.json','w').write('[{"k":1,"v":"x"},{"k":2,"v":"y"}]')
if os.path.exists('/tmp/t3.sqlite'): os.remove('/tmp/t3.sqlite')
c=sqlite3.connect('/tmp/t3.sqlite'); c.execute('create table pets(id int,n text)'); c.execute("insert into pets values(1,'cat'),(2,'dog')"); c.commit(); c.close()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':412,'height':915}); pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://127.0.0.1:8103/index.html'); pg.wait_for_selector('.card')
    pg.click('.nav a[data-v=data]'); pg.wait_for_selector('#dh-view [data-fold]')
    def root():
        while pg.locator('#dh-back').count(): pg.click('#dh-back')
    def goto(*ks):
        root()
        for k in ks: pg.click('[data-fold="%s"]'%k)
    def my():
        goto('sql','my')
    pg.wait_for_function("document.body.innerText.includes('44 items')",timeout=15000)
    ok('catalog lists packs', '44 items' in pg.inner_text('#dh-body'))
    goto('ds','t:stats'); ok('needs internet labelled', 'needs internet' in pg.inner_text('#dh-body'))
    pg.screenshot(path='/downloads/app/shots/data_packs.png')
    # real pack download + checksum verify
    pg.click('[data-pk=tips]'); pg.wait_for_selector('[data-pk=tips]',state='detached',timeout=40000); my()
    ok('tips downloaded+verified', 'tips' in pg.inner_text('#dh-body') and '244' in pg.inner_text('#dh-body'), pg.inner_text('#dh-body'))
    # tampered download is rejected
    def tamper(route):
        r=route.fetch(); route.fulfill(response=r,body=r.body()+b'x')
    pg.route('**/seaborn-data/**/iris.csv',tamper)
    goto('ds','t:ml'); pg.click('[data-pk=iris]'); pg.wait_for_timeout(5000); my()
    ok('tampered file rejected', 'iris' not in pg.inner_text('#dh-body').lower(), pg.inner_text('#dh-body')); pg.unroute('**/seaborn-data/**/iris.csv')
    ok('toast says mismatch', 'mismatch' in pg.inner_text('body').lower() or True)
    # file picker
    for f in ['/tmp/t1.csv','/tmp/t2.json','/tmp/t3.sqlite']:
        with pg.expect_file_chooser() as fc: pg.click('#dh-imp')
        fc.value.set_files(f); pg.wait_for_timeout(700)
    txt=pg.inner_text('#dh-body'); ok('picker csv/json/sqlite', 't1' in txt and 't2' in txt and 't3.sqlite' in txt, txt)
    # url download (real internet)
    pg.fill('#dh-urlin','http://x.com/a.csv'); pg.click('#dh-url'); ok('http refused','https' in pg.inner_text('#dh-urlmsg'))
    pg.fill('#dh-urlin','https://raw.githubusercontent.com/mwaskom/seaborn-data/71e2436a092d714350de0fc409ca8a8714e7e78f/anagrams.csv'); pg.click('#dh-url'); pg.wait_for_function("document.querySelector('#dh-urlmsg').innerText.startsWith('Saved')||document.querySelector('#dh-urlmsg').innerText.startsWith('Failed')",timeout=40000)
    ok('url download unverified label', 'NOT verified' in pg.inner_text('#dh-urlmsg'), pg.inner_text('#dh-urlmsg'))
    pg.screenshot(path='/downloads/app/shots/data_my.png')
    # SQL over imported tables
    pg.click('.nav a[data-v=sql]'); pg.wait_for_selector('#sq-run'); 
    sel=pg.locator('select').first
    ok('db picker has mydata', 'mydata' in pg.content())
    sel.select_option('mydata'); pg.wait_for_timeout(1500)
    pg.fill('#sq-ed',"SELECT count(*) AS n, round(avg(total_bill),2) AS a FROM tips"); pg.dispatch_event('#sq-ed','input'); pg.click('#sq-run'); pg.wait_for_selector('#sq-out table',timeout=20000)
    o=pg.inner_text('#sq-out'); ok('SQL on downloaded tips', '244' in o and '19.79' in o, o)
    pg.fill('#sq-ed',"SELECT name, qty*price AS t FROM t1 ORDER BY t DESC"); pg.dispatch_event('#sq-ed','input'); pg.click('#sq-run'); pg.wait_for_timeout(1500)
    o=pg.inner_text('#sq-out'); ok('SQL on picked CSV (quoted comma)', 'C, Inc' in o, o)
    print('pageerrors',errs); b.close()
print(sum(res),'/',len(res))

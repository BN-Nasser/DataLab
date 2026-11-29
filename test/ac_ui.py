import threading, http.server, socketserver, functools, json, sys, time
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8158),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
def ok(n,c): print(('PASS ' if c else 'FAIL ')+n)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':360,'height':780}).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://127.0.0.1:8158/index.html'); pg.wait_for_selector('.card')
    pg.click('.nav a[data-v=nb]'); pg.wait_for_selector('#nb-cells .cell')
    cells=lambda: pg.locator('#nb-cells .cell')
    pg.click('#nb-addc'); pg.wait_for_timeout(300)
    n=cells().count()-1
    ta=cells().nth(n).locator('textarea')
    def typ(t):
        ta.focus(); ta.fill(''); ta.press_sequentially(t, delay=15); pg.wait_for_timeout(350)
        return pg.evaluate("[...document.querySelectorAll('.pysug [data-w]')].map(e=>e.dataset.w)")
    r=typ('import pandas as pd\nmy_total_sales = 5\ndf = pd.read_csv("a.csv")\ndf.gr'); ok('df.gr -> groupby '+str(r[:3]), 'groupby' in r)
    r=typ('pd.read_c'); ok('pd.read_c -> read_csv '+str(r[:3]), 'read_csv' in r)
    r=typ('import nu'); ok('import nu -> numpy', 'numpy' in r)
    r=typ('from sklearn.model_selection import tr'); ok('from import member', 'train_test_split' in r)
    r=typ('my_total_sales = 1\nprint(my_tot'); ok('same-cell variable', 'my_total_sales' in r)
    r=typ('x = "abc"\nx.up'); ok('str method', 'upper' in r)
    r=typ('df["a"].va'); ok('Series from df[col]', 'value_counts' in r or 'values' in r)
    r=typ('df.a.str.con'); ok('str accessor', 'contains' in r)
    r=typ('# df.gr'); ok('no suggestions in comment', r==[])
    r=typ('s = "df.gr'); ok('no suggestions in string', r==[])
    # other-cell variable
    ta.focus(); ta.fill('revenue_by_city = {}'); ta.dispatch_event('input')
    pg.click('#nb-addc'); pg.wait_for_timeout(300)
    ta2=cells().nth(cells().count()-1).locator('textarea'); ta2.focus(); ta2.press_sequentially('revenue_by_c', delay=15); pg.wait_for_timeout(350)
    r=pg.evaluate("[...document.querySelectorAll('.pysug [data-w]')].map(e=>e.dataset.w)"); ok('variable from earlier cell '+str(r), 'revenue_by_city' in r)
    # tap inserts
    pg.click('.pysug [data-w=revenue_by_city]'); pg.wait_for_timeout(200)
    ok('tap inserts word, focus kept', ta2.input_value()=='revenue_by_city' and pg.evaluate("document.activeElement===document.querySelector('#nb-cells .cell:last-child textarea') || document.activeElement.tagName=='TEXTAREA'"))
    # bar height constant (no layout jump)
    h1=pg.evaluate("document.querySelector('.pysug').getBoundingClientRect().height"); ta2.press_sequentially('x',delay=10); pg.wait_for_timeout(300); h2=pg.evaluate("document.querySelector('.pysug').getBoundingClientRect().height"); ok('bar height stable %s %s'%(h1,h2), abs(h1-h2)<1)
    pg.screenshot(path='/downloads/app/shots/ac1.png')
    # typing latency in a big cell
    ta2.fill('x=1\n'*4000); t0=time.time(); ta2.press_sequentially('pri',delay=0); el=time.time()-t0; ok('typing in 4000-line cell ok %.2fs'%el, el<3)
    # toggle off in settings
    pg.click('.nav a[data-v=home]'); pg.wait_for_timeout(300); pg.evaluate("document.querySelector('.iconbtn[data-v=settings]').click()"); pg.wait_for_selector('#s-ac'); ok('toggle on by default', 'on' in pg.get_attribute('#s-ac','class'))
    pg.click('#s-ac'); ok('toggle off', 'on' not in pg.get_attribute('#s-ac','class'))
    pg.click('.nav a[data-v=nb]'); pg.wait_for_selector('#nb-cells .cell')
    ta3=cells().nth(cells().count()-1).locator('textarea'); ta3.focus(); ta3.press_sequentially('import nu',delay=15); pg.wait_for_timeout(350)
    ok('off: no suggestions', pg.evaluate("document.querySelectorAll('.pysug [data-w]').length")==0)
    st=pg.evaluate("JSON.stringify(window.__st||null)"); 
    ok('no page errors', not errs); print(errs)

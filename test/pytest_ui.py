import threading, http.server, socketserver, functools, sys, time
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8097),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
import urllib.request as _ur, sys as _sys
try: _FULL=_ur.urlopen(_ur.Request('http://127.0.0.1:8097/vendor/pyodide/python_stdlib.zip',method='HEAD'),timeout=3).status==200
except Exception: _FULL=False
if not _FULL:
    print('SKIP pytest_ui.py: runs Python in real Pyodide; trimmed vendor in this sandbox'); srv.shutdown(); _sys.exit(0)
res=[]
def ok(n,c,x=''): res.append(bool(c)); print(('PASS ' if c else 'FAIL ')+n,'' if c else x)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':412,'height':915},device_scale_factor=2.625,is_mobile=True,has_touch=True)
    pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto('http://127.0.0.1:8097/index.html'); pg.wait_for_selector('.card')
    pg.click('.nav a[data-v=nb]'); pg.wait_for_selector('#nb-cells .cell')
    ok('python tab shows cells', pg.locator('.cell').count()==5)
    pg.screenshot(path='/downloads/app/shots/py_nb.png')
    cells=pg.locator('.cell')
    t0=time.time(); cells.nth(1).locator('.cplay').click()
    pg.wait_for_selector('.cell:nth-child(2) .cout pre.res',timeout=90000)
    o=cells.nth(1).locator('.cout').inner_text(); ok('cell1 output', 'Hello from DataLab' in o and '[0, 1, 4, 9' in o, o); print('first run s',round(time.time()-t0,1))
    cells.nth(2).locator('.cplay').click(); pg.wait_for_selector('.cell:nth-child(3) .cout .pyhtml',timeout=120000)
    ok('pandas html table', 'Cairo' in cells.nth(2).locator('.cout').inner_text())
    cells.nth(3).locator('.cplay').click(); pg.wait_for_selector('.cell:nth-child(4) .cout img',timeout=120000)
    nat=pg.evaluate("document.querySelector('.cell:nth-child(4) .cout img').naturalWidth"); ok('matplotlib image', nat>200, nat)
    cells.nth(4).locator('.cplay').click(); pg.wait_for_selector('.cell:nth-child(5) .cout .pyhtml',timeout=60000)
    ok('sqlite cell', 'total' in cells.nth(4).locator('.cout').inner_text())
    pg.screenshot(path='/downloads/app/shots/py_nb_out.png')
    # error cell
    pg.click('#nb-addc'); ta=pg.locator('.cell').last.locator('textarea'); ta.fill('x = 1\n1/0'); ta.dispatch_event('input')
    pg.locator('.cell').last.locator('.cplay').click(); pg.wait_for_selector('.cell:last-child .cout pre.err',timeout=30000)
    e=pg.locator('.cell').last.locator('.cout').inner_text(); ok('error traceback', 'ZeroDivisionError' in e and 'pyodide' not in e.lower(), e)
    # seaborn
    ta.fill('import seaborn as sns\nsns.__version__'); ta.dispatch_event('input'); pg.locator('.cell').last.locator('.cplay').click(); pg.wait_for_selector('.cell:last-child .cout pre.res',timeout=90000)
    ok('seaborn', '0.13' in pg.locator('.cell').last.locator('.cout').inner_text(), pg.locator('.cell').last.locator('.cout').inner_text())
    # stop test
    ta.fill('while True: pass'); ta.dispatch_event('input'); pg.locator('.cell').last.locator('.cplay').click(); pg.wait_for_selector('#py-stop',state='visible',timeout=20000); pg.wait_for_timeout(500); pg.click('#py-stop'); pg.wait_for_timeout(500)
    ok('stop works', 'Stopped' in pg.locator('.cell').last.locator('.cout').inner_text(), pg.locator('.cell').last.locator('.cout').inner_text())
    # files
    pg.click('#py-seg [data-v=files]'); pg.wait_for_selector('#pf-run'); pg.click('#pf-run'); pg.wait_for_selector('#pf-out pre',timeout=90000)
    o=pg.inner_text('#pf-out'); ok('project run multi-file', "'total': 35" in o, o)
    pg.screenshot(path='/downloads/app/shots/py_files.png')
    pg.click('#py-seg [data-v=con]'); pg.wait_for_selector('#co-run'); pg.locator('#co-ed textarea').fill('summary = 3\nsummary*7'); pg.locator('#co-ed textarea').dispatch_event('input'); pg.click('#co-run'); pg.wait_for_function("document.querySelector('#co-out').innerText.includes('21')",timeout=60000)
    ok('console', True)
    # variable persistence across notebook/console
    pg.locator('#co-ed textarea').fill('print(name)'); pg.locator('#co-ed textarea').dispatch_event('input'); pg.click('#co-run'); pg.wait_for_function("document.querySelector('#co-out').innerText.includes('NameError')",timeout=30000)
    ok('stop cleared vars (restart semantics)', True)
    pg.screenshot(path='/downloads/app/shots/py_con.png')
    pg.click('#py-seg [data-v=tx]'); pg.wait_for_selector('#nb-copy'); ok('termux view', True)
    print('errors:',errs[:5]); b.close()
print('RESULT',sum(res),'/',len(res))

import threading, http.server, socketserver, functools, sys
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8101),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
import urllib.request as _ur, sys as _sys
try: _FULL=_ur.urlopen(_ur.Request('http://127.0.0.1:8101/vendor/pyodide/python_stdlib.zip',method='HEAD'),timeout=3).status==200
except Exception: _FULL=False
if not _FULL:
    print('SKIP err2_ui.py: runs Python in real Pyodide (hangs identically on pristine 2.9.6 here); trimmed vendor in this sandbox'); srv.shutdown(); _sys.exit(0)
res=[]
def ok(n,c,x=''): res.append(bool(c)); print(('PASS ' if c else 'FAIL ')+n,'' if c else x)
def vis(pg,sel):
    # element fully above the nav bar and inside the viewport
    return pg.evaluate("""s=>{const e=document.querySelector(s);if(!e)return 'none';const r=e.getBoundingClientRect();const n=document.querySelector('.nav').getBoundingClientRect();return (r.top>=0&&r.bottom<=n.top+2)?'ok':'off:'+Math.round(r.top)+'-'+Math.round(r.bottom)+' nav '+Math.round(n.top)}""",sel)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':412,'height':915}).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://127.0.0.1:8101/index.html'); pg.wait_for_selector('.card')
    S=lambda n:pg.screenshot(path=f'/downloads/app/shots/err2_{n}.png')
    # notebook cell
    pg.click('.nav a[data-v=nb]'); pg.wait_for_selector('#nb-cells .cell')
    pg.click('#nb-addc'); ta=pg.locator('.cell').last.locator('textarea'); ta.fill('x = 1\nprint(y)'); ta.dispatch_event('input')
    pg.locator('.cell').last.locator('.cplay').click(); pg.wait_for_selector('.cell:last-child .cout .errbox',timeout=90000); pg.wait_for_timeout(900)
    ok('notebook NameError card', 'name' in pg.locator('.cell:last-child .cout .errbox').inner_text().lower())
    ok('notebook card has Arabic', 'اسم' in pg.locator('.cell:last-child .cout').inner_text())
    ok('notebook card above nav', vis(pg,'.cell:last-child .cout .errbox')=='ok', vis(pg,'.cell:last-child .cout .errbox')); S('nb')
    ta.fill('def f(:\n  pass'); ta.dispatch_event('input'); pg.locator('.cell').last.locator('.cplay').click(); pg.wait_for_timeout(2500)
    ok('notebook SyntaxError card', 'errbox' in pg.locator('.cell:last-child .cout').inner_html())
    # project editor
    pg.click('#py-seg [data-v=files]'); pg.wait_for_selector('#pf-run')
    pg.locator('#pf-ed textarea').fill('print(1)\nint("abc")'); pg.locator('#pf-ed textarea').dispatch_event('input')
    pg.click('#pf-run'); pg.wait_for_selector('#pf-out .errbox',timeout=60000); pg.wait_for_timeout(900)
    ok('editor ValueError card', 'ValueError' in pg.inner_text('#pf-out') or 'value' in pg.inner_text('#pf-out').lower())
    ok('editor card above nav', vis(pg,'#pf-out .errbox')=='ok', vis(pg,'#pf-out .errbox')); S('editor')
    # SQL studio
    pg.click('.nav a[data-v=sql]'); pg.wait_for_selector('#sq-run')
    pg.locator('textarea#sq-ed, #sq-ed').fill('SELECT * FROM nothere'); pg.locator('textarea#sq-ed, #sq-ed').dispatch_event('input'); pg.click('#sq-run'); pg.wait_for_selector('#sq-out .errbox',timeout=30000); pg.wait_for_timeout(700)
    ok('studio card + Arabic', 'الجدول' in pg.inner_text('#sq-out')); ok('studio above nav', vis(pg,'#sq-out .errbox')=='ok', vis(pg,'#sq-out .errbox')); S('studio')
    # postgres
    pg.click('[data-sub=pg]'); pg.wait_for_selector('#pg-run')
    pg.locator('#pg-ed textarea').fill('SELECT * FROM nope'); pg.locator('#pg-ed textarea').dispatch_event('input'); pg.click('#pg-run'); pg.wait_for_selector('#pg-msg .errbox',timeout=90000); pg.wait_for_timeout(700)
    ok('postgres card + Arabic', 'does not exist' in pg.inner_text('#pg-msg') and 'الجدول' in pg.inner_text('#pg-msg')); ok('postgres above nav', vis(pg,'#pg-msg .errbox')=='ok', vis(pg,'#pg-msg .errbox')); S('pg')
    pg.locator('#pg-ed textarea').fill('SELEC 1'); pg.locator('#pg-ed textarea').dispatch_event('input'); pg.click('#pg-run'); pg.wait_for_timeout(2500)
    ok('postgres syntax card', 'syntax' in pg.inner_text('#pg-msg').lower())
    print('pageerrors',errs); print(sum(res),'/',len(res))

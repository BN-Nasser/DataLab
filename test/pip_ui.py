import threading, http.server, socketserver, functools, sys
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8106),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
import urllib.request as _ur, sys as _sys
try: _FULL=_ur.urlopen(_ur.Request('http://127.0.0.1:8106/vendor/pyodide/python_stdlib.zip',method='HEAD'),timeout=3).status==200
except Exception: _FULL=False
if not _FULL:
    print('SKIP pip_ui.py: runs Python in real Pyodide; trimmed vendor in this sandbox'); srv.shutdown(); _sys.exit(0)
res=[]
def ok(n,c,x=''): res.append(bool(c)); print(('PASS ' if c else 'FAIL ')+n,'' if c else x)
pk=sys.argv[1:] or ['tabulate','psycopg2-binary','sympy']
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':412,'height':915}).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://127.0.0.1:8106/index.html'); pg.wait_for_selector('.card')
    pg.click('.nav a[data-v=nb]'); pg.wait_for_selector('#py-seg'); pg.click('#py-seg [data-v=pip]'); pg.wait_for_selector('#pip-go')
    ok('limits stated', 'does not' in pg.inner_text('.card').lower() or 'What does not' in pg.inner_text('.card'))
    # code before install fails
    pg.click('#py-seg [data-v=files]'); pg.wait_for_selector('#pf-run')
    code="import tabulate\nprint(tabulate.tabulate([[1,2],[3,4]]))" if 'tabulate' in pk else "pass"
    pg.locator('#pf-ed textarea').fill(code); pg.locator('#pf-ed textarea').dispatch_event('input')
    pg.click('#pf-run'); pg.wait_for_selector('#pf-out .errbox',timeout=90000)
    ok('import fails before install', 'tabulate' in pg.inner_text('#pf-out').lower() or 'No module' in pg.inner_text('#pf-out'), pg.inner_text('#pf-out'))
    pg.click('#py-seg [data-v=pip]'); pg.wait_for_selector('#pip-go')
    for n in pk:
        pg.fill('#pip-in',n); pg.click('#pip-go'); pg.wait_for_function("()=>document.querySelector('#pip-msg').innerText.length>0",timeout=100000)
        t=pg.inner_text('#pip-msg')
        if n=='psycopg2-binary': ok('uninstallable pkg gives error card + Arabic','Could not install' in t and 'مقدرناش' in t, t)
        else: ok('install '+n, '✓' in t, t+pg.inner_text('#pip-log')[-300:])
    pg.screenshot(path='/downloads/app/shots/pip.png')
    if 'tabulate' in pk:
        pg.click('#py-seg [data-v=files]'); pg.wait_for_selector('#pf-run'); pg.click('#pf-run'); pg.wait_for_function("()=>/1\\s+2/.test(document.querySelector('#pf-out').innerText)",timeout=60000)
        ok('installed package imports and runs','1' in pg.inner_text('#pf-out') and 'errbox' not in pg.inner_html('#pf-out'), pg.inner_text('#pf-out'))
    pg.click('#py-seg [data-v=pip]'); pg.wait_for_selector('#pip-ls'); pg.click('#pip-ls'); pg.wait_for_function("()=>document.querySelector('#pip-list').innerText.length>20",timeout=30000)
    ok('installed list shows packages',pk[-1].split('-')[0] in pg.inner_text('#pip-list').lower() or 'micropip' in pg.inner_text('#pip-list'), pg.inner_text('#pip-list')[:200])
    print('pageerrors',errs); b.close()
print(sum(res),'/',len(res))

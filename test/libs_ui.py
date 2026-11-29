import threading, http.server, socketserver, functools, sys
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8143),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
import urllib.request as _ur, sys as _sys
try: _FULL=_ur.urlopen(_ur.Request('http://127.0.0.1:8143/vendor/pyodide/python_stdlib.zip',method='HEAD'),timeout=3).status==200
except Exception: _FULL=False
if not _FULL:
    print('SKIP libs_ui: imports libraries in real Pyodide; trimmed vendor in this sandbox'); srv.shutdown(); _sys.exit(0)
res=[]; errs=[]
def ok(n,c,x=''): res.append(bool(c)); print('PASS' if c else 'FAIL',n,str(x)[:200],flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); pg=b.new_context(viewport={'width':412,'height':915}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(60000)
    pg.goto('http://127.0.0.1:8143/index.html'); pg.wait_for_selector('.card'); pg.click('.nav a[data-v=nb]'); pg.wait_for_selector('#py-seg'); pg.click('#py-seg [data-v=term]'); pg.wait_for_selector('#tm-in')
    def cmd(c, wait=None, t=60000):
        pg.fill('#tm-in',c); pg.click('#tm-go')
        if wait: pg.wait_for_function("(w)=>document.querySelector('#tm-out').innerText.includes(w)", arg=wait, timeout=t)
        else: pg.wait_for_timeout(250)
        return pg.inner_text('#tm-out')
    cmd("python -c \"import numpy as np, pandas as pd, scipy, sklearn, matplotlib, seaborn; print('LIBS', np.__version__, pd.__version__, scipy.__version__, sklearn.__version__, matplotlib.__version__, seaborn.__version__)\"", 'LIBS 2.', 240000)
    o=pg.inner_text('#tm-out'); ok('libs import', 'LIBS 2.' in o, o[-300:])
    o=cmd("python -c \"from sklearn.linear_model import LinearRegression as L; import numpy as np; m=L().fit(np.arange(10).reshape(-1,1), 2*np.arange(10)+1); print('SK', round(float(m.coef_[0]),2), round(float(m.intercept_),2))\"", 'SK 2.0 1.0', 120000); ok('sklearn fit', 'SK 2.0 1.0' in o, o[-200:])
    o=cmd("pip list", 'numpy', 60000); ok('pip list', 'pandas' in o)
    print(errs[:3]); print(sum(res),'/',len(res))

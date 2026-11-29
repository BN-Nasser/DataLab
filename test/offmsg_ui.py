import threading, http.server, socketserver, functools, sys
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8174),functools.partial(Q,directory='/downloads/app/www'))
threading.Thread(target=srv.serve_forever,daemon=True).start()
res=[]; errs=[]
def ok(n,c,x=''): res.append(bool(c)); print(('PASS ' if c else 'FAIL ')+n,'' if c else str(x)[:200],flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(15000)
    pg.goto('http://127.0.0.1:8174/index.html'); pg.wait_for_selector('.card')
    pg.evaluate("""()=>{window.__pyShim={onmessage:null,postMessage(){}};
      const s=document.createElement('script');s.src='/js/pyworker.js';document.head.appendChild(s);}""")
    pg.wait_for_function("()=>!!(self.__pywTest)", timeout=10000)
    r=pg.evaluate("""()=>{const n=self.__pywTest.netErr;
      return {fetch:n(new TypeError('Failed to fetch')), net:n(new Error('NetworkError when attempting to fetch resource.')),
        load:n(new Error('Load failed')), other:n(new Error('NameError: name x is not defined')), plain:n(new Error('syntax error'))};}""")
    ok('network errors detected', r['fetch'] and r['net'] and r['load'], r)
    ok('real python errors untouched', not r['other'] and not r['plain'], r)
    unexpected=[e for e in errs if 'python_stdlib.zip' not in e]
    ok('no unexpected page errors (stdlib.zip = sandbox trimmed vendor)', not unexpected, str(unexpected[:2]))
    print(sum(res),'/',len(res))
    b.close()
srv.shutdown()
sys.exit(0 if all(res) else 1)

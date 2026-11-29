# REAL Pyodide in desktop Chrome. Needs a copy of www with the full vendor/pyodide (arg 1, default /tmp/fullpy/www).
# Locale ar-EG/ar is the regression for the Arabic-phone start failure (time zone name decoded wrongly -> exit(1)).
import threading, http.server, socketserver, functools, sys
from playwright.sync_api import sync_playwright
ROOT=sys.argv[1] if len(sys.argv)>1 else '/tmp/fullpy/www'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8196),functools.partial(Q,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
def ok(n,c,x=''): print(('PASS ' if c else 'FAIL ')+n,'' if c else x,flush=True)
JS="""async()=>{const m=await import('./js/pyrun.js');let out='';const r=await Promise.race([m.pyRun({code:'import sys,time\\nprint(sys.version.split()[0])\\nprint(sum(range(10)))\\nprint(len(time.tzname))'},{onOut:s=>out+=s}),new Promise(o=>setTimeout(()=>o({timeout:1}),40000))]);return {out,r:JSON.stringify(r).slice(0,150),st:m.pyState(),diag:m.pyDiag().slice(-600)}}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for LOC in ('en-US','ar-EG','ar'):
        pg=b.new_context(locale=LOC,timezone_id='Africa/Cairo').new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto('http://127.0.0.1:8196/index.html'); pg.wait_for_selector('.card')
        res=pg.evaluate(JS)
        ok('REAL Pyodide starts in worker and runs code, locale '+LOC, '45' in res['out'] and res['st']['mode']=='worker' and res['st']['st'] in ('ready','busy'), res)
        ok('no page errors '+LOC, not errs, errs)

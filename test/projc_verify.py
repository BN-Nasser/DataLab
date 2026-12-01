# REAL Pyodide: every projects_c stage: starter+test must FAIL, solution+test must PASS.
import threading, http.server, socketserver, functools, sys, json
from playwright.sync_api import sync_playwright
ROOT=sys.argv[1] if len(sys.argv)>1 else '/tmp/fp3'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8197),functools.partial(Q,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
bad=[]
JS="""async()=>{const {PROJ_C}=await import('./js/projects_c.js');const m=await import('./js/pyrun.js');const res=[];
for(const p of PROJ_C)for(const e of p.ex){for(const [kind,code] of [['starter',(e.starter||'')+'\\n'+e.test],['sol',e.sol+'\\n'+e.test]]){let o='';const r=await m.pyRun({code},{onOut:s=>{o+=s}});res.push({id:e.id,kind,err:r.err?String(r.err).slice(-160):null});}}
return res}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context().new_page(); pg.on('pageerror',lambda e:print('PAGEERR',e))
    pg.goto('http://127.0.0.1:8197/index.html'); pg.wait_for_selector('.card')
    for r in pg.evaluate(JS):
        good=(r['err'] is None) if r['kind']=='sol' else (r['err'] is not None)
        print(('PASS ' if good else 'FAIL '),r['id'],r['kind'],'' if good else r['err'])
        if not good: bad.append(r['id'])
    print('ALL PASS' if not bad else 'FAILED',bad)

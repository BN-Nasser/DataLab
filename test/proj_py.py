# REAL Pyodide in the app's worker: every py project stage: solution passes its test, starter fails it. Arg1 = full-vendor www copy, then module names.
import threading, http.server, socketserver, functools, sys, json, subprocess
from playwright.sync_api import sync_playwright
ROOT=sys.argv[1]; mods=sys.argv[2:]
js="Promise.all(%s.map(m=>import('/downloads/app/www/js/'+m+'.js'))).then(a=>{const o=[];for(const m of a)for(const v of Object.values(m))if(Array.isArray(v))for(const p of v)if(p.engine==='py')for(const e of p.ex)o.push({id:e.id,sol:e.sol,starter:e.starter||'',test:e.test,out:e.out||null});console.log(JSON.stringify(o))})"%json.dumps(mods)
items=json.loads(subprocess.check_output(['node','-e',js],cwd='/downloads/app'))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8198),functools.partial(Q,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
RUN="""async([code,reset])=>{const m=await import('./js/pyrun.js');let o='';const r=await m.pyRun({mode:'cell',code,files:{},bins:{},reset,sync:false,stdin:''},{onOut:(s,e)=>{o+=s}});return {err:r.err||null,out:o}}"""
bad=0
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':360,'height':780}).new_page(); pg.set_default_timeout(120000); pg.goto('http://127.0.0.1:8198/index.html'); pg.wait_for_selector('.card')
    for it in items:
        def attempt(code):
            r=pg.evaluate(RUN,[code,True])
            if r['err']: return 'run error: '+r['err'].strip().split('\n')[-1], r['out']
            if it['test']:
                t=pg.evaluate(RUN,[it['test'],False])
                if t['err']: return 'test: '+t['err'].strip().split('\n')[-1], r['out']
            return None, r['out']
        e,o=attempt(it['sol'])
        if e is None and it['out'] and not __import__('re').search(it['out'],o,__import__('re').M): e='output mismatch'
        if e: bad+=1; print('FAIL solution',it['id'],e)
        if it['starter']:
            e2,_=attempt(it['starter'])
            if e2 is None: bad+=1; print('FAIL starter already passes',it['id'])
        print('ok' if not e else 'bad',it['id'],flush=True)
    b.close()
print(len(items),'stages',bad,'problems'); sys.exit(1 if bad else 0)

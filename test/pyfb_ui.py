import threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8199),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
def ok(n,c,x=''): print(('PASS ' if c else 'FAIL ')+n,'' if c else x,flush=True)
# SIMULATED worker: fails to start in a Worker, starts fine on the main thread (real Pyodide cannot run here)
FAKE="""(function(){const IS_W=typeof importScripts==='function';const HOST=IS_W?self:window.__pyShim;
if(IS_W){HOST.postMessage({t:'diag',s:'fake worker log'});HOST.postMessage({t:'fatal',s:'Program terminated with exit(1)'});}
else{HOST.postMessage({t:'ready',version:'0.27.7',python:'3.12.7'});HOST.onmessage=ev=>{const m=ev.data;if(m.t==='run'){HOST.postMessage({t:'out',id:m.id,s:'hi\\n'});HOST.postMessage({t:'done',id:m.id,ok:true});}};}
})();"""
ALWAYSFAIL="""(function(){const IS_W=typeof importScripts==='function';const HOST=IS_W?self:window.__pyShim;HOST.postMessage({t:'diag',s:IS_W?'wlog':'mlog'});HOST.postMessage({t:'fatal',s:'Program terminated with exit(1)'});})();"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for name,src in (('fallback works',FAKE),('both fail',ALWAYSFAIL)):
        ctx=b.new_context(); pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.route('**/js/pyworker.js',(lambda S:(lambda r,q=None:r.fulfill(status=200,content_type='text/javascript',body=S)))(src))
        pg.goto('http://127.0.0.1:8199/index.html'); pg.wait_for_selector('.card')
        res=pg.evaluate("""async()=>{const m=await import('./js/pyrun.js');const r=await Promise.race([m.pyRun({code:'print(1)'},{}),new Promise(o=>setTimeout(()=>o({timeout:1}),6000))]);return {r:JSON.stringify(r).slice(0,200),st:m.pyState(),diag:m.pyDiag(),ls:localStorage.getItem('nopyworker')}}""")
        if name=='fallback works':
            ok('worker failed -> main thread started and ran', res['st']['mode']=='main' and res['st']['st'] in('ready','busy') and 'exit(1)' not in res['r'], res)
            ok('main-thread mode remembered', res['ls']=='1', res)
        else:
            ok('both fail -> clean error with both logs, no hang', 'timeout' not in res['r'] and 'failed to start' in res['r'] and 'wlog' in res['diag'] and 'mlog' in res['diag'] and 'main thread' in res['diag'], res)
            ok('failure does not set main-thread flag', res['ls'] is None, res)
        ok(name+' no page errors', not errs, errs); ctx.close()

import threading, http.server, socketserver, functools, sys
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8171),functools.partial(Q,directory='/downloads/app/www'))
threading.Thread(target=srv.serve_forever,daemon=True).start()
res=[]; errs=[]
def ok(n,c,x=''): res.append(bool(c)); print(('PASS ' if c else 'FAIL ')+n,'' if c else str(x)[:200],flush=True)
ADD="""<script type="module">
import * as P from './js/pyrun.js';
const realWorker = window.Worker;
window.__mkWorker = () => {
  const listeners = {};
  const w = { onmessage:null, onerror:null,
    postMessage(m){
      if (m.t === 'run') { window.__runSeen = (window.__runSeen||0)+1; return; }  // never replies: simulates a run in flight
    },
    terminate(){ window.__terminated = (window.__terminated||0)+1; },
    crash(){ w.onerror && w.onerror({ message: 'simulated OOM kill' }); } };
  setTimeout(() => { w.onmessage && w.onmessage({ data: { t:'ready', version:'0.27', python:'3.12' } }); }, 0);  // real pyworker posts ready on load
  window.__lastWorker = w; return w;
};
window.Worker = function(){ return window.__mkWorker(); };
window.__P = P;
window.__crashRun2 = async () => {
  const p = P.pyRun({ mode:'cell', code:'1', files:{}, bins:{} }, {});
  await new Promise(r => { const iv = setInterval(() => { if (window.__runSeen >= 2) { clearInterval(iv); r(); } }, 10); });
  window.__lastWorker.crash();
  return p;
};
window.__crashRun = async () => {
  const p = P.pyRun({ mode:'cell', code:'while True: pass', files:{}, bins:{} }, {});
  await new Promise(r => { const iv = setInterval(() => { if (window.__lastWorker && window.__runSeen) { clearInterval(iv); r(); } }, 10); });
  window.__lastWorker.crash();
  return p;
};
</script>"""
class I(Q):
    def do_GET(self):
        if self.path == '/crash.html':
            body = ('<!doctype html><meta charset=utf-8>' + ADD).encode()
            self.send_response(200); self.send_header('content-type','text/html')
            self.send_header('content-length',str(len(body))); self.end_headers(); self.wfile.write(body); return
        return super().do_GET()
srv2=socketserver.ThreadingTCPServer(('127.0.0.1',8172),functools.partial(I,directory='/downloads/app/www'))
threading.Thread(target=srv2.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(15000)
    pg.goto('http://127.0.0.1:8172/crash.html')
    pg.wait_for_function("()=>!!window.__P")
    r=pg.evaluate("""async ()=>{
      const t0=Date.now();
      const res=await Promise.race([window.__crashRun().then(v=>({v}),e=>({e:String(e)})),new Promise((_,rj)=>setTimeout(()=>rj(new Error('run promise never settled')),4000))]);
      const st=window.__P.pyState();
      let recovered=false;
      try { const p2=window.__crashRun2(); await p2; recovered=true; } catch(e) { recovered=true; }
      return {res, st, ms:Date.now()-t0, runSeen:window.__runSeen, terminated:window.__terminated, recovered};
    }""")
    ok('in-flight run settles on worker crash', 'err' in r['res'].get('v',{}), r['res'])
    ok('error mentions retry', 'Retry' in r['res'].get('v',{}).get('err',''), r['res'].get('v'))
    ok('state resets (st off, fatal set)', r['st']['st']=='off' and bool(r['st']['fatal']), r['st'])
    ok('dead worker terminated', (r['terminated'] or 0)>=1, r['terminated'])
    ok('a later run reaches a fresh worker', r['recovered'] and (r['runSeen'] or 0)>=2, r['runSeen'])
    ok('no page errors', not errs, str(errs[:2]))
    print(sum(res),'/',len(res))
    b.close()
srv.shutdown(); srv2.shutdown()
sys.exit(0 if all(res) else 1)

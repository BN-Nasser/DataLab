import threading, http.server, socketserver, functools, sys
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8166),functools.partial(Q,directory='/downloads/app/www'))
threading.Thread(target=srv.serve_forever,daemon=True).start()
errs=[]; res=[]
def ok(n,c,x=''): res.append(bool(c)); print('PASS' if c else 'FAIL',n,x,flush=True)
def nav(pg):
    pg.goto('http://127.0.0.1:8166/index.html'); pg.wait_for_selector('.card')
    pg.click('.nav a[data-v=lx]'); pg.wait_for_selector('#lx-seg'); pg.click('#lx-seg [data-v=al]')
    pg.wait_for_selector('#al-ctl .btn')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':412,'height':915}).new_page()
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(30000)
    nav(pg)
    # typed history persists (drive the keydown handler directly; terminal box hidden without ISO)
    pg.evaluate("""()=>{const i=document.querySelector('#al-in');
      const send=v=>{i.value=v;i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));};
      send('ls /etc'); send('uname -r');}""")
    h=pg.evaluate("()=>JSON.parse(localStorage.getItem('dl_alhist')||'[]')")
    ok('typed history persisted', h[-2:]==['ls /etc','uname -r'], str(h[-2:]))
    # ArrowUp recalls last command into the input
    v=pg.evaluate("""()=>{const i=document.querySelector('#al-in');
      i.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp',bubbles:true})); const a=i.value;
      i.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp',bubbles:true})); return [a,i.value];}""")
    ok('ArrowUp recalls history', v==['uname -r','ls /etc'], str(v))
    # chip commands share the same history path (stub ready emulator)
    pg.evaluate("""()=>{window.__alpine.emu={serial0_send(){}};window.__alpine.st='ready';
      document.querySelector('[data-q="pwd"]').click();}""")
    h=pg.evaluate("()=>JSON.parse(localStorage.getItem('dl_alhist')||'[]')")
    ok('chip command added to history', h[-1]=='pwd', str(h[-1]))
    # serial console draw coalescing: 200 subscriber pings -> one DOM rebuild per frame
    n=pg.evaluate("""async ()=>{const A=window.__alpine;const o=document.querySelector('#al-out');
      A.lines=['boot log line one','boot log line two'];A.cl=[];o.innerHTML='SEED';
      let rebuilds=0;const mo=new MutationObserver(()=>rebuilds++);mo.observe(o,{childList:true,subtree:true,characterData:true});
      for(let i=0;i<200;i++)A.subs.forEach(f=>f());
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      mo.disconnect();return rebuilds;}""")
    ok('serial draw coalesced to <=1 rebuild per frame', n<=1, str(n))
    # font size persists
    pg.evaluate("()=>{document.querySelector('#al-fp').click();}")
    fs=pg.evaluate("()=>localStorage.getItem('dl_alfs')")
    ok('font size saved to localStorage', fs=='13', str(fs))
    pg.reload(); nav(pg)
    fs=pg.evaluate("()=>window.__alpine.fs")
    ok('font size survives reload', fs==13, str(fs))
    h=pg.evaluate("()=>window.__alpine.hist.slice(-3)")
    ok('history survives reload', h==['ls /etc','uname -r','pwd'], str(h))
    print('pageerrors',errs[:3]); print(sum(res),'/',len(res))
    b.close()
srv.shutdown()
sys.exit(0 if all(res) else 1)

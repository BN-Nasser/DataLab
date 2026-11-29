import threading, http.server, socketserver, functools, sys
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8169),functools.partial(Q,directory='/downloads/app/www'))
threading.Thread(target=srv.serve_forever,daemon=True).start()
res=[]; errs=[]
def ok(n,c,x=''): res.append(bool(c)); print(('PASS ' if c else 'FAIL ')+n,'' if c else str(x)[:200],flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':412,'height':915}).new_page()
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(15000)
    pg.goto('http://127.0.0.1:8169/index.html'); pg.wait_for_selector('.card')
    pg.click('.nav a[data-v=nb]'); pg.wait_for_selector('#py-seg'); pg.click('#py-seg [data-v=term]'); pg.wait_for_selector('#tm-in')
    for cmd in ['pwd','ls']:
        pg.fill('#tm-in',cmd); pg.press('#tm-in','Enter'); pg.wait_for_timeout(250)
    # ArrowUp then ArrowDown navigation
    pg.press('#tm-in','ArrowUp'); pg.wait_for_timeout(120)
    v1=pg.input_value('#tm-in')
    pg.press('#tm-in','ArrowUp'); pg.wait_for_timeout(120)
    v2=pg.input_value('#tm-in')
    pg.press('#tm-in','ArrowDown'); pg.wait_for_timeout(120)
    v3=pg.input_value('#tm-in')
    pg.press('#tm-in','ArrowDown'); pg.wait_for_timeout(120)
    v4=pg.input_value('#tm-in')
    ok('ArrowUp walks back', [v1,v2]==['ls','pwd'], [v1,v2])
    ok('ArrowDown walks forward and clears', [v3,v4]==['ls',''], [v3,v4])
    # paint coalescing: 5 rapid commands -> far fewer DOM rebuilds than one per chunk
    n=pg.evaluate("""async ()=>{const o=document.querySelector('#tm-out');let muts=0;
      const mo=new MutationObserver(()=>muts++);mo.observe(o,{childList:true,characterData:true,subtree:true});
      const inp=document.querySelector('#tm-in');
      for(let i=0;i<5;i++){inp.value='tree';inp.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));await new Promise(r=>setTimeout(r,30));}
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      mo.disconnect();return {muts, trees:(o.textContent.match(/^\\.$/gm)||[]).length};}""")
    ok('terminal paint coalesced (<=8 rebuilds for 5 cmds)', n['muts']<=8, n)
    ok('no output lost', n['trees']>=5, n)
    ok('no page errors', not errs, str(errs[:2]))
    print(sum(res),'/',len(res))
    b.close()
srv.shutdown()
sys.exit(0 if any(not r for r in res) else 0)

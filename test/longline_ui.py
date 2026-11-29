import threading, http.server, socketserver, functools, sys, time
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8177),functools.partial(Q,directory='/downloads/app/www'))
threading.Thread(target=srv.serve_forever,daemon=True).start()
res=[]; errs=[]
def ok(n,c,x=''): res.append(bool(c)); print(('PASS ' if c else 'FAIL ')+n,'' if c else str(x)[:200],flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':412,'height':915}).new_page()
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(30000)
    pg.goto('http://127.0.0.1:8177/index.html'); pg.wait_for_selector('.card')
    pg.click('.nav a[data-v=nb]'); pg.wait_for_selector('#nb-cells .cell')
    # one single line of 12000 chars (no newline): worst case for wrapping + highlight
    line='data = [' + ', '.join(str(i) for i in range(2000)) + ']'
    pg.evaluate("""v=>{const ta=document.querySelector('#nb-cells .cell textarea');ta.value=v;ta.dispatchEvent(new Event('input'));}""",line)
    pg.wait_for_timeout(400)
    st=pg.evaluate("""()=>{const ed=document.querySelector('#nb-cells .cell .ed');const cs=getComputedStyle(ed);
      const ta=ed.querySelector('textarea'),pre=ed.querySelector('pre');
      return {len:ta.value.length,edsw:ed.scrollWidth,edcw:ed.clientWidth,max:cs.maxHeight,ov:cs.overflowY,
              docw:document.documentElement.scrollWidth,innerw:window.innerWidth,
              wrap:getComputedStyle(ta).whiteSpace};}""")
    ok('long single line kept in full', st['len']==len(line), st['len'])
    ok('editor wraps (pre-wrap)', st['wrap']=='pre-wrap', st['wrap'])
    ok('no horizontal scroll inside editor', st['edsw']<=st['edcw']+2, st)
    ok('no page horizontal overflow', st['docw']<=st['innerw']+1, st)
    ok('box clamped with internal scroll', st['max']=='520px' and st['ov']=='auto', st)
    # typing latency at the end of the long line (desktop proxy; A23 is slower)
    t0=time.time()
    pg.evaluate("""()=>{const ta=document.querySelector('#nb-cells .cell textarea');ta.selectionStart=ta.selectionEnd=ta.value.length;
      ta.setRangeText('\\nprint(len(data))',ta.selectionStart,ta.selectionEnd,'end');ta.dispatchEvent(new Event('input'));}""")
    pg.wait_for_timeout(400)
    v=pg.evaluate("()=>document.querySelector('#nb-cells .cell textarea').value")
    ok('edit applies after long line', v.endswith('print(len(data))'), v[-30:])
    # rapid typing coalesced: 30 input events then one frame -> content correct
    pg.evaluate("""()=>{const ta=document.querySelector('#nb-cells .cell textarea');
      for(let i=0;i<30;i++){ta.setRangeText('#',ta.selectionStart,ta.selectionEnd,'end');ta.dispatchEvent(new Event('input'));}}""")
    pg.wait_for_timeout(400)
    v2=pg.evaluate("()=>document.querySelector('#nb-cells .cell textarea').value")
    ok('30 rapid inputs all applied', v2.endswith('#'*30), v2[-35:])
    print('pageerrors',errs[:3]); print(sum(res),'/',len(res))
    b.close()
srv.shutdown()
sys.exit(0 if all(res) else 1)

import threading, http.server, socketserver, functools, sys
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8167),functools.partial(Q,directory='/downloads/app/www'))
threading.Thread(target=srv.serve_forever,daemon=True).start()
res=[]; errs=[]
def ok(n,c,x=''): res.append(bool(c)); print(('PASS ' if c else 'FAIL ')+n,'' if c else str(x)[:200],flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':412,'height':915}).new_page()
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(30000)
    pg.goto('http://127.0.0.1:8167/index.html'); pg.wait_for_selector('.card')
    pg.click('.nav a[data-v=nb]'); pg.wait_for_selector('#nb-cells .cell')
    big='x = 1  # row\n'*4300  # ~60k chars, past the 24k highlight cap
    pg.evaluate("""v=>{const ta=document.querySelector('#nb-cells .cell textarea');ta.value=v;ta.dispatchEvent(new Event('input'));}""",big)
    pg.wait_for_timeout(300)
    st=pg.evaluate("""()=>{const ed=document.querySelector('#nb-cells .cell .ed');const cs=getComputedStyle(ed);
      const ta=ed.querySelector('textarea'),pre=ed.querySelector('pre');
      return {max:cs.maxHeight,ov:cs.overflowY,tah:ta.style.height,preh:pre.style.height,spans:pre.querySelectorAll('span').length,len:ta.value.length};}""")
    ok('big paste kept in full', st['len']==len(big), st['len'])
    ok('big cell box clamped + scrolls inside', st['max']=='520px' and st['ov']=='auto', st)
    ok('big cell uses plain text (no highlight spans)', st['spans']==0, st['spans'])
    ok('pre tracks textarea height', st['tah']==st['preh'] and st['tah']!='', st)
    # small cell still highlighted
    pg.click('#nb-addc')
    pg.evaluate("""()=>{const tas=document.querySelectorAll('#nb-cells .cell textarea');const ta=tas[tas.length-1];ta.value='def f():\\n    return 1';ta.dispatchEvent(new Event('input'));}""")
    pg.wait_for_timeout(300)
    st2=pg.evaluate("""()=>{const eds=document.querySelectorAll('#nb-cells .cell .ed');const ed=eds[eds.length-1];const cs=getComputedStyle(ed);
      return {k:ed.querySelectorAll('pre span.k').length,max:cs.maxHeight};}""")
    ok('small cell still syntax highlighted', st2['k']>0, st2)
    ok('small cell not clamped', st2['max']=='none', st2)
    # content survives reload
    pg.reload(); pg.wait_for_selector('.card'); pg.click('.nav a[data-v=nb]'); pg.wait_for_selector('#nb-cells .cell')
    pg.wait_for_timeout(300)
    ln=pg.evaluate("()=>document.querySelector('#nb-cells .cell textarea').value.length")
    ok('big cell content survives reload', ln==len(big), ln)
    print('pageerrors',errs[:3]); print(sum(res),'/',len(res))
    b.close()
srv.shutdown()
sys.exit(0 if all(res) else 1)

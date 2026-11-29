import threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8158),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
bad=[]; errs=[]
def ok(name,cond,extra=''):
    print(('PASS ' if cond else 'FAIL ')+name,extra)
    if not cond: bad.append(name)
STUB = """window.__pylist='[]';
window.Android=new Proxy({},{get:(t,k)=>{const s={pyList:()=>window.__pylist,info:()=>'{}',listBackups:()=>'[]'};return s[k]||(()=> '');}});"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    # case 1: browser (no native bridge) -> packs INCOMPLETE
    pg=b.new_context(viewport={'width':412,'height':915}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(15000)
    pg.goto('http://127.0.0.1:8158/index.html'); pg.wait_for_selector('.card')
    pg.click('.fchip[data-act=offline]'); pg.wait_for_selector('#of-dr'); pg.click('#of-dr'); pg.wait_for_timeout(400)
    t=pg.locator('.sheet, .sheetm').last.inner_text()
    ok('drill header present', 'Checked by the app itself' in t)
    ok('incomplete packs flagged', 'INCOMPLETE' in t and 'never made' in t, t[:80])
    ok('fix hint shown', 'Fix these first' in t)
    ok('manual steps intact', 'Turn on airplane mode' in t and 'Run one SQL query' in t)
    pg.keyboard.press('Escape'); pg.context.close()
    # case 2: native stub with a full pack list -> complete
    ctx2=b.new_context(viewport={'width':412,'height':915}); ctx2.add_init_script(STUB)
    pg2=ctx2.new_page(); pg2.on('pageerror',lambda e:errs.append('c2:'+str(e))); pg2.set_default_timeout(15000)
    pg2.goto('http://127.0.0.1:8158/index.html'); pg2.wait_for_selector('.card')
    pg2.evaluate("""async () => { const m = await import('./js/pymanifest.js'); const a = await import('./js/alpine.js');
      window.__pylist = JSON.stringify([...m.PY_FILES, ...a.ALPINE_FILES].map(f => f.name + ':' + f.size)); }""")
    pg2.click('.fchip[data-act=offline]'); pg2.wait_for_selector('#of-dr'); pg2.click('#of-dr'); pg2.wait_for_timeout(400)
    t2=pg2.locator('.sheet, .sheetm').last.inner_text()
    ok('complete packs shown', 'Python pack complete' in t2 and 'Alpine Linux complete' in t2, t2[:120])
    ok('backup still flagged', 'never made' in t2)
    ok('no page errors', not errs, str(errs[:2]))
    b.close()
print('bad',bad,'pageerrors',errs[:3])

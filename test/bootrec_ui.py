import threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8161),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
bad=[]; errs=[]
def ok(name,cond,extra=''):
    print(('PASS ' if cond else 'FAIL ')+name,extra)
    if not cond: bad.append(name)
SEED = """async (val) => { await new Promise((res, rej) => { const rq = indexedDB.open('datalab', 1);
    rq.onupgradeneeded = () => rq.result.createObjectStore('kv');
    rq.onerror = () => rej(rq.error);
    rq.onsuccess = () => { const db = rq.result; const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(val, 'state'); t.oncomplete = () => { db.close(); res(); }; t.onerror = () => rej(t.error); }; }); }"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    # case 1: corrupt saved state (migration function missing) -> app boots fresh, broken copy kept
    ctx1=b.new_context(viewport={'width':412,'height':915}); pg=ctx1.new_page(); pg.on('pageerror',lambda e:errs.append('c1:'+str(e))); pg.set_default_timeout(15000)
    pg.goto('http://127.0.0.1:8161/index.html'); pg.wait_for_selector('body')
    pg.evaluate(SEED, {'schemaVersion': -5})
    pg.goto('http://127.0.0.1:8161/index.html'); pg.wait_for_selector('.card')
    ok('corrupt state: app boots', pg.locator('.nav').count()==1)
    pg.wait_for_timeout(1600)
    broken=pg.evaluate("""async () => await new Promise((res) => { const rq = indexedDB.open('datalab', 1);
      rq.onsuccess = () => { const t = rq.result.transaction('kv', 'readonly'); const g = t.objectStore('kv').get('state_broken'); g.onsuccess = () => res(g.result || null); g.onerror = () => res(null); }; rq.onerror = () => res(null); })""")
    ok('corrupt state: broken copy kept', bool(broken) and broken.get('state',{}).get('schemaVersion')==-5, str(broken)[:80])
    toast_seen = pg.locator('.toast, [class*=toast]').count()
    ctx1.close()
    # case 2: state from a newer app version -> blocking message, NOT a fresh start
    ctx2=b.new_context(viewport={'width':412,'height':915}); pg2=ctx2.new_page(); pg2.on('pageerror',lambda e:errs.append('c2:'+str(e))); pg2.set_default_timeout(15000)
    pg2.goto('http://127.0.0.1:8161/index.html'); pg2.wait_for_selector('body')
    pg2.evaluate(SEED, {'schemaVersion': 9999})
    pg2.goto('http://127.0.0.1:8161/index.html'); pg2.wait_for_timeout(1500)
    body_txt=pg2.locator('body').inner_text()
    ok('newer state: blocking message', 'older than your saved progress' in body_txt, body_txt[:80])
    ok('newer state: app did not boot fresh', pg2.locator('.nav').count()==0)
    ok('no unexpected page errors', not errs, str(errs[:2]))
    b.close()
print('bad',bad,'pageerrors',errs[:3])

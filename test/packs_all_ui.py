import threading, http.server, socketserver, functools, sys, json
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8132),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
ids=[i['id'] for i in json.load(open('/downloads/app/www/data/dspacks.json'))]
lo,hi=int(sys.argv[1]),int(sys.argv[2]); bad=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':412,'height':915}).new_page(); pg.set_default_timeout(60000)
    pg.goto('http://127.0.0.1:8132/index.html'); pg.wait_for_selector('.card'); pg.click('.nav a[data-v=data]'); pg.wait_for_selector('#dh-packs [data-pk]')
    for i in ids[lo:hi]:
        pg.click(f'[data-pk={i}]'); 
        try: pg.wait_for_function("(i)=>!document.querySelector('[data-pk=\"'+i+'\"]')",arg=i,timeout=60000)
        except Exception as e: bad.append((i,'timeout')); continue
    txt=pg.inner_text('#dh-my')
    for i in ids[lo:hi]:
        pass
    rows=pg.evaluate("window.__ds||null")
    print(txt[:1500].replace('\n',' | '))
    print('missing',bad); b.close()
